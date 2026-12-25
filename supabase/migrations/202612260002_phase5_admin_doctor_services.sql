-- ============================================================================
-- Care Phase 5.1 Migration: Account Activation Status, Admin Profile/Appointment
-- Oversight Protections & Audit Event Extensions
-- Incremental migration (preserves all Phase 2, 3, and 4 migrations & data).
-- ============================================================================

-- 1. Account activation status on profiles
alter table public.profiles
  add column if not exists is_active boolean not null default true;

create index if not exists idx_profiles_is_active
  on public.profiles (is_active);

-- 2. Harden protect_profile_fields():
--    - Nobody can change profiles.email via client/API
--    - Only admins can change is_active, and admins cannot suspend/reactivate themselves
--    - Admins cannot alter another user's full_name or phone
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if new.email is distinct from old.email then
      raise exception 'Email must be changed through Supabase authentication';
    end if;

    if new.is_active is distinct from old.is_active then
      if not public.has_role(auth.uid(), 'admin') then
        raise exception 'Only admins can modify account activation status';
      end if;
      if auth.uid() = old.id then
        raise exception 'Admins cannot modify their own account activation status';
      end if;
    end if;

    if auth.uid() <> old.id
       and public.has_role(auth.uid(), 'admin')
       and (new.full_name is distinct from old.full_name or new.phone is distinct from old.phone) then
      raise exception 'Admins can only modify account activation status on other profiles';
    end if;
  end if;
  return new;
end;
$$;

-- Allow admins to update profiles (restricted by protect_profile_fields_trg to is_active on other users)
drop policy if exists "Admins can update account activation status" on public.profiles;
create policy "Admins can update account activation status"
  on public.profiles for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- 3. Admin appointment oversight (cancel upcoming appointments without altering slot/ownership/reason)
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

    if public.has_role(auth.uid(), 'admin')
       and auth.uid() <> old.patient_id
       and auth.uid() <> old.doctor_id then
      if new.reason is distinct from old.reason then
        raise exception 'Admins cannot modify appointment reason';
      end if;
      if new.status <> 'cancelled' then
        raise exception 'Admins can only cancel upcoming appointments';
      end if;
    elsif auth.uid() = old.patient_id and new.status <> 'cancelled' then
      raise exception 'Patients can only cancel upcoming appointments';
    end if;

    if old.status <> 'upcoming' and new.status is distinct from old.status then
      raise exception 'Only upcoming appointments can change status';
    end if;
  end if;
  return new;
end;
$$;

drop policy if exists "Admins can cancel upcoming appointments" on public.appointments;
create policy "Admins can cancel upcoming appointments"
  on public.appointments for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin') and status = 'cancelled');

-- 4. Allow admin/doctor audit events (where patient_id is not applicable) & extend event_type
alter table public.access_audit_logs
  alter column patient_id drop not null;

alter table public.access_audit_logs
  drop constraint if exists access_audit_logs_event_type_check;

alter table public.access_audit_logs
  add constraint access_audit_logs_event_type_check check (
    event_type in (
      'otp_requested',
      'otp_delivery_failed',
      'otp_verified',
      'otp_failed',
      'session_started',
      'record_viewed',
      'session_ended_by_doctor',
      'session_revoked_by_patient',
      'consultation_created',
      'prescription_created',
      'document_uploaded',
      'document_deleted',
      'document_viewed',
      'doctor_verified',
      'doctor_unverified',
      'account_status_changed',
      'appointment_cancelled_by_admin'
    )
  );
