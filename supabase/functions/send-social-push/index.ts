import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
      ?? (Deno.env.get("SUPABASE_SECRET_KEYS")
        ? JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!)["default"]
        : undefined);
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    if (!supabaseUrl || !serviceKey) return json({ error: "Server configuration is incomplete" }, 500);

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const jwt = authorization.slice("Bearer ".length);
    const { data: authData, error: authError } = await admin.auth.getUser(jwt);
    if (authError || !authData.user) return json({ error: "Invalid session" }, 401);

    const input = await req.json();
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return json({ error: "Invalid notification details" }, 400);
    }
    const recipientId = input?.recipient_id;
    const kind = input?.kind;
    const entityId = input?.entity_id;
    const allowedKinds = ["like", "comment", "follow", "follow_request", "message"];
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidPattern.test(recipientId ?? "") || !uuidPattern.test(entityId ?? "") || !allowedKinds.includes(kind)) {
      return json({ error: "Invalid notification details" }, 400);
    }
    if (recipientId === authData.user.id) return json({ skipped: true, reason: "self notification" });

    const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data: notification, error: notificationError } = await admin.from("notifications")
      .select("id,user_id,actor_id,kind,entity_id,body,created_at,push_sent_at")
      .eq("user_id", recipientId)
      .eq("actor_id", authData.user.id)
      .eq("kind", kind)
      .eq("entity_id", entityId)
      .is("push_sent_at", null)
      .gte("created_at", cutoff)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (notificationError) return json({ error: "Could not verify notification event" }, 500);
    if (!notification) return json({ skipped: true, reason: "no matching pending notification" });

    const { data: recipientProfile, error: profileError } = await admin.from("profiles")
      .select("notifications_enabled")
      .eq("id", recipientId)
      .maybeSingle();
    if (profileError) return json({ error: "Could not check notification preference" }, 500);
    if (recipientProfile?.notifications_enabled === false) return json({ skipped: true, reason: "notifications disabled" });

    const { data: tokenRows, error: tokenError } = await admin.from("push_tokens")
      .select("id,expo_push_token")
      .eq("user_id", recipientId);
    if (tokenError) return json({ error: "Could not load device tokens" }, 500);
    const tokens = (tokenRows ?? []) as Array<{ id: string; expo_push_token: string }>;
    if (!tokens.length) return json({ skipped: true, reason: "no registered devices" });

    let sent = 0;
    const invalidTokenIds: string[] = [];
    for (let start = 0; start < tokens.length; start += 100) {
      const batch = tokens.slice(start, start + 100);
      const messages = batch.map((token) => ({
        to: token.expo_push_token,
        sound: "default",
        title: "Rajan Social",
        body: notification.body || "आपके अकाउंट में नया अपडेट है।",
        data: { kind, entity_id: entityId },
        priority: "high",
      }));
      const response = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(messages),
      });
      if (!response.ok) return json({ error: "Expo Push Service request failed" }, 502);
      const result = await response.json();
      const tickets = Array.isArray(result.data) ? result.data : [result.data];
      tickets.forEach((ticket: { status?: string; details?: { error?: string } }, index: number) => {
        if (ticket?.status === "ok") sent += 1;
        else if (ticket?.details?.error === "DeviceNotRegistered") invalidTokenIds.push(batch[index].id);
      });
    }

    if (invalidTokenIds.length) {
      await admin.from("push_tokens").delete().in("id", invalidTokenIds);
    }
    if (sent > 0) {
      await admin.from("notifications").update({ push_sent_at: new Date().toISOString() })
        .eq("id", notification.id).is("push_sent_at", null);
    }
    return json({ sent, invalid_tokens_removed: invalidTokenIds.length });
  } catch {
    // Do not expose internal exception details or server configuration to the mobile client.
    return json({ error: "Unexpected server error" }, 500);
  }
});
