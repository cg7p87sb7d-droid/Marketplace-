alter table public.appointments add column if not exists commission_rate numeric(5, 2) not null default 0;
alter table public.appointments add column if not exists commission_amount numeric(12, 2) not null default 0;
alter table public.appointments add column if not exists commission_status public.billing_status not null default 'pending';

alter table public.appointments drop constraint if exists appointments_commission_rate_check;
alter table public.appointments add constraint appointments_commission_rate_check check (commission_rate between 0 and 100);
alter table public.appointments drop constraint if exists appointments_commission_amount_check;
alter table public.appointments add constraint appointments_commission_amount_check check (commission_amount >= 0);

notify pgrst, 'reload schema';
