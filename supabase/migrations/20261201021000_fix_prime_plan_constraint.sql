alter table public.prime_entitlements
  drop constraint if exists prime_entitlements_check;
alter table public.prime_entitlements
  add constraint prime_entitlements_amount_matches_plan
  check (
    (plan_code = 'prime_unlimited_49_30d' and amount_paise = 4900) or
    (plan_code = 'prime_privacy_99_30d' and amount_paise = 9900)
  );