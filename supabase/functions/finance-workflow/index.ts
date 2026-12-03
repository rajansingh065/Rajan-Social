import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function isUuid(v: unknown): v is string {
  return typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
}

function cleanText(v: unknown, max: number, min = 1): string {
  if (typeof v !== "string") throw new Error("Expected text");
  const s = v.trim();
  if (s.length < min || s.length > max) throw new Error("Text length is invalid");
  return s;
}

function decimal(v: unknown, positive = false): string {
  const s = v;
  if (typeof s !== "string" || !/^(0|[1-9]\d{0,11})(\.\d{1,12})?$/.test(s)) {
    throw new Error("Amount must be a decimal string with up to 12 decimal places");
  }
  if (positive && /^0+(\.0+)?$/.test(s)) throw new Error("Amount must be greater than zero");
  return s;
}

function safeInt(v: unknown, label: string, fallback = 0): number {
  if (v === undefined || v === null) return fallback;
  if (!Number.isSafeInteger(v) || (v as number) < 0) throw new Error(label + " must be a non-negative whole number");
  return v as number;
}

function decodeJwtPayload(token: string): Record<string, unknown> {
  const part = token.split(".")[1];
  if (!part) throw new Error("Invalid session token");
  const normalized = part.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return JSON.parse(atob(padded));
}

async function adminRequest(path: string, method: string, body?: unknown) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const raw = await response.text();
  let parsed: unknown = raw;
  try { parsed = raw ? JSON.parse(raw) : null; } catch { /* keep raw text */ }
  if (!response.ok) {
    const message = typeof parsed === "object" && parsed && "message" in parsed
      ? String((parsed as { message: unknown }).message)
      : "Database request failed";
    throw new Error(message);
  }
  return parsed;
}

async function rpc(name: string, args: Record<string, unknown>) {
  return await adminRequest(`rpc/${name}`, "POST", args);
}

async function getOwner(userId: string): Promise<boolean> {
  const rows = await adminRequest(
    `platform_owner_registry?owner_id=eq.${encodeURIComponent(userId)}&select=owner_id`,
    "GET",
  );
  return Array.isArray(rows) && rows.length > 0;
}

async function createEvidenceSignedUrl(objectPath: string) {
  const encodedPath = objectPath.split("/").map((part) => encodeURIComponent(part)).join("/");
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/finance-evidence/${encodedPath}`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ expiresIn: 300 }),
  });
  const raw = await response.text();
  let parsed: unknown = raw;
  try { parsed = raw ? JSON.parse(raw) : null; } catch { /* keep raw */ }
  if (!response.ok) throw new Error("Evidence file could not be opened");
  const signed = typeof parsed === "object" && parsed && "signedURL" in parsed
    ? String((parsed as { signedURL: unknown }).signedURL)
    : typeof parsed === "object" && parsed && "signedUrl" in parsed
      ? String((parsed as { signedUrl: unknown }).signedUrl)
      : "";
  if (!signed) throw new Error("Evidence signing did not return a URL");
  return new URL(signed, SUPABASE_URL).toString();
}

async function requireStepUp(token: string) {
  const claims = decodeJwtPayload(token);
  if (claims.aal !== "aal2") throw new Error("OWNER_STEP_UP_REQUIRED");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply(405, { error: "POST only" });

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
    return reply(503, { error: "Finance workflow backend is not configured" });
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return reply(401, { error: "Sign in required" });

  try {
    const authResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
    });
    if (!authResponse.ok) return reply(401, { error: "Session is invalid or expired" });
    const user = await authResponse.json();
    if (!isUuid(user?.id)) return reply(401, { error: "User identity could not be verified" });

    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return reply(400, { error: "A JSON object is required" });
    }

    const actorId = user.id as string;
    const owner = await getOwner(actorId);
    const action = cleanText(body.action, 40);

    if (action === "get_evidence_url") {
      const objectPath = cleanText(body.object_path, 500);
      const pathPattern = /^[0-9a-f-]{36}\/(campaign-proof|creator-receipt|invoice|reconciliation)\/[A-Za-z0-9._/-]+$/i;
      if (!pathPattern.test(objectPath) || objectPath.includes("..") || objectPath.includes("//") || objectPath.includes(String.fromCharCode(92))) {
        throw new Error("Invalid evidence object path");
      }
      if (owner) {
        await requireStepUp(token);
      } else if (!objectPath.startsWith(actorId + "/")) {
        return reply(403, { error: "You can only open your own evidence files" });
      }
      if (owner && !objectPath.startsWith(actorId + "/")) {
        const checks = await Promise.all([
          adminRequest(`finance_ad_deliveries?proof_object_path=eq.${encodeURIComponent(objectPath)}&select=id&limit=1`, "GET"),
          adminRequest(`finance_creator_expenses?receipt_object_path=eq.${encodeURIComponent(objectPath)}&select=id&limit=1`, "GET"),
          adminRequest(`finance_invoices?invoice_file_path=eq.${encodeURIComponent(objectPath)}&select=id&limit=1`, "GET"),
          adminRequest(`finance_platform_expenses?receipt_object_path=eq.${encodeURIComponent(objectPath)}&select=id&limit=1`, "GET"),
          adminRequest(`finance_reconciliation_batches?statement_object_path=eq.${encodeURIComponent(objectPath)}&select=id&limit=1`, "GET"),
        ]);
        if (!checks.some((rows) => Array.isArray(rows) && rows.length > 0)) {
          return reply(404, { error: "Evidence file is not linked to a finance record" });
        }
      }
      const signedUrl = await createEvidenceSignedUrl(objectPath);
      return reply(200, { ok: true, signed_url: signedUrl, expires_in_seconds: 300 });
    }

    if (action === "create_advertiser") {
      const legalName = cleanText(body.legal_name, 160);
      const displayName = cleanText(body.display_name, 100);
      const businessType = body.business_type == null ? null : cleanText(body.business_type, 60);
      const gstin = body.gstin == null ? null : cleanText(body.gstin, 15);
      const contactEmail = body.contact_email == null ? null : cleanText(body.contact_email, 254);
      const result = await adminRequest("finance_advertisers", "POST", {
        owner_user_id: actorId,
        legal_name: legalName,
        display_name: displayName,
        business_type: businessType,
        gstin: gstin,
        contact_email: contactEmail,
      });
      return reply(201, { ok: true, advertiser: Array.isArray(result) ? result[0] : result });
    }

    if (action === "create_campaign") {
      if (owner) await requireStepUp(token);
      const advertiserId = body.advertiser_id;
      if (!isUuid(advertiserId)) throw new Error("Invalid advertiser_id");
      const result = await rpc("finance_create_campaign_atomic", {
        p_actor_user_id: actorId,
        p_advertiser_id: advertiserId,
        p_campaign_name: cleanText(body.campaign_name, 180, 3),
        p_campaign_type: body.campaign_type == null ? "sponsored_content" : cleanText(body.campaign_type, 60),
        p_objective: body.objective == null ? null : cleanText(body.objective, 500),
        p_agreed_budget: decimal(body.agreed_budget),
        p_platform_fee_rate: decimal(body.platform_fee_rate ?? "0"),
        p_planned_start_at: body.planned_start_at ?? null,
        p_planned_end_at: body.planned_end_at ?? null,
        p_promotion_target_type: body.promotion_target_type ?? "business",
        p_promoted_creator_user_id: body.promoted_creator_user_id ?? null,
        p_promoted_target_name: body.promoted_target_name == null ? null : cleanText(body.promoted_target_name, 160),
        p_destination_url: body.destination_url == null ? null : cleanText(body.destination_url, 2048),
        p_terms: body.terms && typeof body.terms === "object" && !Array.isArray(body.terms) ? body.terms : {},
      });
      return reply(201, { ok: true, campaign_id: result, status: "pending_review" });
    }

    if (action === "assign_creator") {
      if (owner) await requireStepUp(token);
      if (!isUuid(body.campaign_id) || !isUuid(body.creator_user_id)) throw new Error("Invalid campaign or creator ID");
      const result = await rpc("finance_assign_creator_atomic", {
        p_actor_user_id: actorId,
        p_campaign_id: body.campaign_id,
        p_creator_user_id: body.creator_user_id,
        p_agreed_fee: decimal(body.agreed_fee),
        p_deliverables: body.deliverables && typeof body.deliverables === "object" && !Array.isArray(body.deliverables) ? body.deliverables : {},
      });
      return reply(201, { ok: true, assignment_id: result });
    }

    if (action === "record_delivery") {
      if (!isUuid(body.campaign_id)) throw new Error("Invalid campaign_id");
      const creatorId = body.creator_user_id ?? actorId;
      if (!isUuid(creatorId)) throw new Error("Invalid creator_user_id");
      if (owner) await requireStepUp(token);
      const date = cleanText(body.delivery_date, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + "T00:00:00Z"))) throw new Error("Invalid delivery_date");
      const result = await rpc("finance_record_delivery_atomic", {
        p_actor_user_id: actorId,
        p_campaign_id: body.campaign_id,
        p_creator_user_id: creatorId,
        p_content_post_id: body.content_post_id == null ? null : body.content_post_id,
        p_delivery_date: date,
        p_live_started_at: body.live_started_at ?? null,
        p_live_ended_at: body.live_ended_at ?? null,
        p_active_minutes: safeInt(body.active_minutes, "active_minutes"),
        p_billable_days: decimal(body.billable_days ?? "0"),
        p_impressions: safeInt(body.impressions, "impressions"),
        p_clicks: safeInt(body.clicks, "clicks"),
        p_views: safeInt(body.views, "views"),
        p_proof_object_path: body.proof_object_path == null ? null : cleanText(body.proof_object_path, 500),
        p_external_reference: body.external_reference == null ? null : cleanText(body.external_reference, 500),
      });
      return reply(201, { ok: true, delivery_id: result });
    }

    if (action === "submit_expense") {
      if (!isUuid(body.campaign_id)) throw new Error("Invalid campaign_id");
      const result = await rpc("finance_submit_expense_atomic", {
        p_actor_user_id: actorId,
        p_campaign_id: body.campaign_id,
        p_expense_category: cleanText(body.expense_category, 80),
        p_description: cleanText(body.description, 500),
        p_amount: decimal(body.amount, true),
        p_receipt_object_path: body.receipt_object_path == null ? null : cleanText(body.receipt_object_path, 500),
      });
      return reply(201, { ok: true, expense_id: result, status: "submitted" });
    }

    if (action === "set_campaign_status") {
      if (!owner) return reply(403, { error: "Platform owner access required" });
      await requireStepUp(token);
      if (!isUuid(body.campaign_id)) throw new Error("Invalid campaign_id");
      const result = await rpc("finance_set_campaign_status_atomic", {
        p_actor_user_id: actorId,
        p_campaign_id: body.campaign_id,
        p_status: cleanText(body.status, 30),
        p_reason: body.reason == null ? null : cleanText(body.reason, 500),
      });
      return reply(201, { ok: true, status_event_id: result });
    }

    if (action === "review_expense") {
      if (!owner) return reply(403, { error: "Platform owner access required" });
      await requireStepUp(token);
      if (!isUuid(body.expense_id)) throw new Error("Invalid expense_id");
      const result = await rpc("finance_review_expense_atomic", {
        p_actor_user_id: actorId,
        p_expense_id: body.expense_id,
        p_status: cleanText(body.status, 30),
        p_reason: body.reason == null ? null : cleanText(body.reason, 500),
      });
      return reply(201, { ok: true, review_event_id: result });
    }

    if (action === "create_invoice_draft") {
      if (!owner) return reply(403, { error: "Platform owner access required" });
      await requireStepUp(token);
      if (!isUuid(body.advertiser_id)) throw new Error("Invalid advertiser_id");
      if (body.campaign_id != null && !isUuid(body.campaign_id)) throw new Error("Invalid campaign_id");
      if (!Array.isArray(body.line_items) || body.line_items.length === 0) throw new Error("Invoice line_items are required");
      const result = await rpc("finance_create_invoice_draft_atomic", {
        p_actor_user_id: actorId,
        p_advertiser_id: body.advertiser_id,
        p_campaign_id: body.campaign_id ?? null,
        p_invoice_number: cleanText(body.invoice_number, 80),
        p_subtotal: decimal(body.subtotal),
        p_tax_amount: decimal(body.tax_amount ?? "0"),
        p_total_amount: decimal(body.total_amount),
        p_bill_to_snapshot: body.bill_to_snapshot && typeof body.bill_to_snapshot === "object" && !Array.isArray(body.bill_to_snapshot) ? body.bill_to_snapshot : {},
        p_line_items: body.line_items,
        p_invoice_file_path: body.invoice_file_path == null ? null : cleanText(body.invoice_file_path, 500),
      });
      return reply(201, { ok: true, invoice_id: result, status: "draft" });
    }

    if (action === "set_invoice_status") {
      if (!owner) return reply(403, { error: "Platform owner access required" });
      await requireStepUp(token);
      if (!isUuid(body.invoice_id)) throw new Error("Invalid invoice_id");
      const result = await rpc("finance_set_invoice_status_atomic", {
        p_actor_user_id: actorId,
        p_invoice_id: body.invoice_id,
        p_status: cleanText(body.status, 30),
        p_reason: body.reason == null ? null : cleanText(body.reason, 500),
      });
      return reply(201, { ok: true, invoice_event_id: result });
    }

    if (action === "record_platform_expense") {
      if (!owner) return reply(403, { error: "Platform owner access required" });
      await requireStepUp(token);
      const incurredAt = cleanText(body.incurred_at, 40);
      if (Number.isNaN(Date.parse(incurredAt))) throw new Error("Invalid incurred_at timestamp");
      const result = await rpc("finance_record_platform_expense_atomic", {
        p_actor_user_id: actorId,
        p_vendor_name: cleanText(body.vendor_name, 160),
        p_expense_category: cleanText(body.expense_category, 80),
        p_description: cleanText(body.description, 500),
        p_amount: decimal(body.amount, true),
        p_tax_amount: decimal(body.tax_amount ?? "0"),
        p_vendor_invoice_number: body.vendor_invoice_number == null ? null : cleanText(body.vendor_invoice_number, 100),
        p_receipt_object_path: body.receipt_object_path == null ? null : cleanText(body.receipt_object_path, 500),
        p_incurred_at: incurredAt,
      });
      return reply(201, { ok: true, platform_expense_id: result });
    }

    if (action === "record_tax_entry") {
      if (!owner) return reply(403, { error: "Platform owner access required" });
      await requireStepUp(token);
      const taxPeriod = cleanText(body.tax_period, 10);
      if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(taxPeriod) || Number.isNaN(Date.parse(taxPeriod + "T00:00:00Z"))) throw new Error("Invalid tax_period");
      if (body.journal_id != null && !isUuid(body.journal_id)) throw new Error("Invalid journal_id");
      const result = await rpc("finance_record_tax_entry_atomic", {
        p_actor_user_id: actorId,
        p_source_type: cleanText(body.source_type, 60),
        p_source_id: cleanText(body.source_id, 160),
        p_tax_type: cleanText(body.tax_type, 60),
        p_direction: cleanText(body.direction, 30),
        p_taxable_amount: decimal(body.taxable_amount),
        p_tax_rate: decimal(body.tax_rate),
        p_tax_amount: decimal(body.tax_amount),
        p_tax_period: taxPeriod,
        p_journal_id: body.journal_id ?? null,
      });
      return reply(201, { ok: true, tax_entry_id: result, note: "Tax record saved; accountant review is still required" });
    }

    if (action === "create_reconciliation_batch") {
      if (!owner) return reply(403, { error: "Platform owner access required" });
      await requireStepUp(token);
      if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 500) throw new Error("Provide 1 to 500 statement items");
      const items = body.items.map((item: Record<string, unknown>) => ({
        external_reference: item.external_reference == null ? null : cleanText(item.external_reference, 180),
        transaction_date: item.transaction_date == null ? null : cleanText(item.transaction_date, 40),
        direction: cleanText(item.direction, 10),
        amount: decimal(item.amount),
        match_status: "needs_review",
        notes: item.notes == null ? null : cleanText(item.notes, 500),
      }));
      const result = await rpc("finance_create_reconciliation_batch_atomic", {
        p_actor_user_id: actorId,
        p_provider_name: cleanText(body.provider_name, 100),
        p_statement_reference: body.statement_reference == null ? null : cleanText(body.statement_reference, 160),
        p_statement_date: cleanText(body.statement_date, 10),
        p_opening_balance: decimal(body.opening_balance ?? "0"),
        p_closing_balance: decimal(body.closing_balance ?? "0"),
        p_total_credits: decimal(body.total_credits),
        p_total_debits: decimal(body.total_debits),
        p_statement_object_path: body.statement_object_path == null ? null : cleanText(body.statement_object_path, 500),
        p_idempotency_key: cleanText(body.idempotency_key, 160, 12),
        p_items: items,
      });
      return reply(201, { ok: true, reconciliation_batch_id: result, items_status: "needs_review" });
    }

    if (action === "post_journal") {
      if (!owner) return reply(403, { error: "Platform owner access required" });
      await requireStepUp(token);
      if (!Array.isArray(body.lines)) throw new Error("Journal lines must be an array");
      const lines = body.lines.map((line: Record<string, unknown>) => ({
        account_code: cleanText(line.account_code, 80),
        party_user_id: line.party_user_id == null ? null : line.party_user_id,
        debit: decimal(line.debit ?? "0"),
        credit: decimal(line.credit ?? "0"),
        line_memo: line.line_memo == null ? null : cleanText(line.line_memo, 300),
      }));
      const result = await rpc("finance_post_journal_atomic", {
        p_actor_user_id: actorId,
        p_event_type: cleanText(body.event_type, 60),
        p_source_type: cleanText(body.source_type, 60),
        p_source_id: cleanText(body.source_id, 160),
        p_idempotency_key: cleanText(body.idempotency_key, 160, 12),
        p_memo: cleanText(body.memo, 500),
        p_lines: lines,
      });
      return reply(201, { ok: true, journal_id: result, balanced: true });
    }

    return reply(400, { error: "Unsupported finance action" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    if (message === "OWNER_STEP_UP_REQUIRED") return reply(403, { error: "Owner action requires a recent two-factor verified session" });
    if (/not_authorized|platform_owner_only|creator_not_assigned|not_authorized_for|proof_path|receipt_path/i.test(message)) {
      return reply(403, { error: "You are not authorized for this finance record" });
    }
    return reply(400, { error: message.slice(0, 220) });
  }
});
