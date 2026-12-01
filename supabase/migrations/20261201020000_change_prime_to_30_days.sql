alter table public.prime_entitlements
  drop constraint if exists prime_entitlements_plan_code_check;
alter table public.prime_entitlements
  add constraint prime_entitlements_plan_code_check
  check (plan_code in ('prime_unlimited_49_30d', 'prime_privacy_99_30d'));

alter table public.prime_entitlements
  drop constraint if exists prime_entitlements_amount_paise_check;
alter table public.prime_entitlements
  add constraint prime_entitlements_amount_paise_check
  check (
    (plan_code = 'prime_unlimited_49_30d' and amount_paise = 4900) or
    (plan_code = 'prime_privacy_99_30d' and amount_paise = 9900)
  );

-- New verified purchases must set ends_at = starts_at + interval '30 days'.
-- Existing entitlements are not silently extended.
