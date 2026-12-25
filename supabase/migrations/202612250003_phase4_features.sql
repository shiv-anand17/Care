-- ============================================================================
-- Care Phase 4 Migration: Doctor Directory Fields, Appointments,
-- Medicine Reminders, and Patient Privacy Settings
-- Incremental migration (preserves Phase 2 and Phase 3 migrations).
-- ============================================================================

-- 1. Extend doctor_profiles for directory & scheduling display
alter table public.doctor_profiles
  add column if not exists area text,
  add column if not exists qualifications text,
  add column if not exists experience_years integer not null default 0 check (experience_years >= 0 and experience_years <= 80),
  add column if not exists fee integer not null default 500 check (fee >= 0),
  add column if not exists available_times text[] not null default array['10:00 AM', '11:30 AM', '04:00 PM', '06:30 PM'];

-- 2. Extend patient_profiles for persisted privacy preferences
alter table public.patient_profiles
  add column if not exists allow_summary boolean not null default true,
  add column if not exists appointment_emails boolean not null default true,
  add column if not exists share_alerts boolean not null default true;

-- Allow authenticated users to view base profile name of verified doctors (for Doctor Directory)
drop policy if exists "Authenticated users can view verified doctor base profiles" on public.profiles;
create policy "Authenticated users can view verified doctor base profiles"
  on public.profiles for select to authenticated
  using (
    exists (
      select 1
      from public.doctor_profiles dp
      where dp.user_id = id
        and dp.verified = true
    )
  );

-- 3. Appointments table
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patient_profiles(user_id) on delete cascade,
  doctor_id uuid not null references public.doctor_profiles(user_id) on delete restrict,
  appointment_date date not null,
  appointment_time text not null check (char_length(trim(appointment_time)) between 1 and 32),
  reason text,
  status text not null default 'upcoming' check (status in ('upcoming', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_appointments_patient
  on public.appointments (patient_id, appointment_date desc, created_at desc);

create index if not exists idx_appointments_doctor
  on public.appointments (doctor_id, appointment_date asc, created_at desc);

-- Prevent double-booking the same verified doctor at the same date & time while upcoming
create unique index if not exists idx_appointments_unique_upcoming_slot
  on public.appointments (doctor_id, appointment_date, appointment_time)
  where status = 'upcoming';

drop trigger if exists appointments_set_updated_at on public.appointments;
create trigger appointments_set_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

-- Protect appointment ownership & valid status transitions
create or replace function public.protect_appointment_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if new.id is distinct from old.id
       or new.patient_id is distinct from old.patient_id
       or new.doctor_id is distinct from old.doctor_id
       or new.appointment_date is distinct from old.appointment_date
       or new.appointment_time is distinct from old.appointment_time then
      raise exception 'Appointment ownership and slot cannot be altered';
    end if;

    if auth.uid() = old.patient_id and new.status <> 'cancelled' then
      raise exception 'Patients can only cancel upcoming appointments';
    end if;

    if old.status <> 'upcoming' and new.status is distinct from old.status then
      raise exception 'Only upcoming appointments can change status';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_appointment_fields_trg on public.appointments;
create trigger protect_appointment_fields_trg
  before update on public.appointments
  for each row execute function public.protect_appointment_fields();

revoke all on function public.protect_appointment_fields() from public;

-- 4. Medicine reminders table
create table if not exists public.medicine_reminders (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patient_profiles(user_id) on delete cascade,
  medicine text not null check (char_length(trim(medicine)) between 1 and 120),
  dose text not null default '1 dose' check (char_length(trim(dose)) between 1 and 80),
  time_label text not null check (char_length(trim(time_label)) between 1 and 40),
  note text,
  taken boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_medicine_reminders_patient
  on public.medicine_reminders (patient_id, created_at asc);

drop trigger if exists medicine_reminders_set_updated_at on public.medicine_reminders;
create trigger medicine_reminders_set_updated_at
  before update on public.medicine_reminders
  for each row execute function public.set_updated_at();

-- 5. Privileges & RLS
revoke all on public.appointments, public.medicine_reminders from anon;
revoke all on public.appointments, public.medicine_reminders from authenticated;

grant select, insert, update on public.appointments to authenticated;
grant select, insert, update, delete on public.medicine_reminders to authenticated;

alter table public.appointments enable row level security;
alter table public.medicine_reminders enable row level security;

-- appointments RLS
drop policy if exists "Patients view own appointments" on public.appointments;
create policy "Patients view own appointments"
  on public.appointments for select to authenticated
  using (auth.uid() = patient_id or public.has_role(auth.uid(), 'admin'));

drop policy if exists "Doctors view own appointments" on public.appointments;
create policy "Doctors view own appointments"
  on public.appointments for select to authenticated
  using (auth.uid() = doctor_id);

drop policy if exists "Patients book appointments with verified doctors" on public.appointments;
create policy "Patients book appointments with verified doctors"
  on public.appointments for insert to authenticated
  with check (
    auth.uid() = patient_id
    and status = 'upcoming'
    and exists (
      select 1
      from public.doctor_profiles dp
      where dp.user_id = doctor_id
        and dp.verified = true
    )
  );

drop policy if exists "Patients cancel own appointments" on public.appointments;
create policy "Patients cancel own appointments"
  on public.appointments for update to authenticated
  using (auth.uid() = patient_id)
  with check (auth.uid() = patient_id and status = 'cancelled');

drop policy if exists "Verified doctors update own appointments" on public.appointments;
create policy "Verified doctors update own appointments"
  on public.appointments for update to authenticated
  using (
    auth.uid() = doctor_id
    and exists (
      select 1
      from public.doctor_profiles dp
      where dp.user_id = auth.uid()
        and dp.verified = true
    )
  )
  with check (auth.uid() = doctor_id);

-- medicine_reminders RLS
drop policy if exists "Patients manage own reminders" on public.medicine_reminders;
create policy "Patients manage own reminders"
  on public.medicine_reminders for all to authenticated
  using (auth.uid() = patient_id)
  with check (auth.uid() = patient_id);
