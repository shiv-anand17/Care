-- ============================================================================
-- Care Phase 2 Migration 2: Consent, OTP Requests, 20-Min Sessions & Audit Logs
-- Non-destructive incremental migration (do not modify 202612240001).
-- ============================================================================

-- 1. OTP access requests (doctor requests access to a patient UID)
create table if not exists public.patient_access_requests (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patient_profiles(user_id) on delete cascade,
  doctor_id uuid not null references public.doctor_profiles(user_id) on delete cascade,
  patient_uid text not null check (patient_uid ~ '^PT-[A-Z0-9]{6}$'),
  otp_hash text not null,
  delivery_channel text not null default 'email' check (delivery_channel in ('email', 'sms')),
  delivery_status text not null default 'pending' check (delivery_status in ('pending', 'sent', 'failed')),
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 5),
  max_attempts integer not null default 5 check (max_attempts > 0),
  expires_at timestamptz not null,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_patient_access_requests_doctor
  on public.patient_access_requests (doctor_id, created_at desc);

create index if not exists idx_patient_access_requests_patient
  on public.patient_access_requests (patient_id, created_at desc);

-- 2. Time-limited 20-minute access sessions
create table if not exists public.patient_access_sessions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.patient_access_requests(id) on delete cascade,
  patient_id uuid not null references public.patient_profiles(user_id) on delete cascade,
  doctor_id uuid not null references public.doctor_profiles(user_id) on delete cascade,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  ended_at timestamptz,
  check (expires_at > started_at)
);

create index if not exists idx_patient_access_sessions_active
  on public.patient_access_sessions (doctor_id, patient_id, expires_at desc)
  where revoked_at is null and ended_at is null;

-- 3. Immutable access & session audit logs
create table if not exists public.access_audit_logs (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patient_profiles(user_id) on delete cascade,
  doctor_id uuid references public.doctor_profiles(user_id) on delete set null,
  actor_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid references public.patient_access_sessions(id) on delete set null,
  event_type text not null check (
    event_type in (
      'otp_requested',
      'otp_delivery_failed',
      'otp_verified',
      'otp_failed',
      'session_started',
      'record_viewed',
      'session_ended_by_doctor',
      'session_revoked_by_patient'
    )
  ),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_access_audit_logs_patient
  on public.access_audit_logs (patient_id, created_at desc);

-- 4. Security-definer helper: checks if doctor currently has an active, unrevoked, unexpired session
create or replace function public.has_active_patient_access(_doctor_id uuid, _patient_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.patient_access_sessions s
    join public.doctor_profiles dp on dp.user_id = s.doctor_id
    where s.doctor_id = _doctor_id
      and s.patient_id = _patient_id
      and dp.verified = true
      and s.revoked_at is null
      and s.ended_at is null
      and s.expires_at > now()
  );
$$;

-- 5. Immutability trigger on patient_access_sessions:
--    Prevents doctors or patients from extending expires_at or tampering with ownership/timestamps.
create or replace function public.protect_access_session_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
    if new.id is distinct from old.id
       or new.request_id is distinct from old.request_id
       or new.patient_id is distinct from old.patient_id
       or new.doctor_id is distinct from old.doctor_id
       or new.started_at is distinct from old.started_at
       or new.expires_at is distinct from old.expires_at then
      raise exception 'Session timestamps and ownership cannot be modified';
    end if;

    -- Patients may only set revoked_at (when null)
    if auth.uid() = old.patient_id and new.ended_at is distinct from old.ended_at then
      raise exception 'Patients cannot modify doctor ended_at';
    end if;
    if auth.uid() = old.patient_id and old.revoked_at is not null and new.revoked_at is distinct from old.revoked_at then
      raise exception 'Session is already revoked';
    end if;

    -- Doctors may only set ended_at (when null), never revoked_at
    if auth.uid() = old.doctor_id and new.revoked_at is distinct from old.revoked_at then
      raise exception 'Doctors cannot modify patient revocation';
    end if;
    if auth.uid() = old.doctor_id and old.ended_at is not null and new.ended_at is distinct from old.ended_at then
      raise exception 'Session is already ended';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_access_session_fields_trg on public.patient_access_sessions;
create trigger protect_access_session_fields_trg
  before update on public.patient_access_sessions
  for each row execute function public.protect_access_session_fields();

-- 6. Function & table privileges
revoke all on function public.has_active_patient_access(uuid, uuid) from public;
grant execute on function public.has_active_patient_access(uuid, uuid) to authenticated, service_role;

revoke all on function public.protect_access_session_fields() from public;

revoke all on public.patient_access_requests, public.patient_access_sessions, public.access_audit_logs from anon;
revoke all on public.patient_access_requests, public.patient_access_sessions, public.access_audit_logs from authenticated;

-- Never allow authenticated clients to read otp_hash directly
grant select (
  id, patient_id, doctor_id, patient_uid, delivery_channel, delivery_status,
  attempts, max_attempts, expires_at, verified_at, created_at
) on public.patient_access_requests to authenticated;

grant select, update on public.patient_access_sessions to authenticated;
grant select on public.access_audit_logs to authenticated;

-- 7. Row Level Security
alter table public.patient_access_requests enable row level security;
alter table public.patient_access_sessions enable row level security;
alter table public.access_audit_logs enable row level security;

-- patient_access_requests (read-only for involved patient, doctor, or admin)
drop policy if exists "Involved users can view access requests" on public.patient_access_requests;
create policy "Involved users can view access requests"
  on public.patient_access_requests for select to authenticated
  using (
    auth.uid() = patient_id
    or auth.uid() = doctor_id
    or public.has_role(auth.uid(), 'admin')
  );

-- patient_access_sessions
drop policy if exists "Involved users can view access sessions" on public.patient_access_sessions;
create policy "Involved users can view access sessions"
  on public.patient_access_sessions for select to authenticated
  using (
    auth.uid() = patient_id
    or auth.uid() = doctor_id
    or public.has_role(auth.uid(), 'admin')
  );

drop policy if exists "Patients can revoke own access sessions" on public.patient_access_sessions;
create policy "Patients can revoke own access sessions"
  on public.patient_access_sessions for update to authenticated
  using (auth.uid() = patient_id)
  with check (auth.uid() = patient_id);

drop policy if exists "Doctors can end own access sessions" on public.patient_access_sessions;
create policy "Doctors can end own access sessions"
  on public.patient_access_sessions for update to authenticated
  using (auth.uid() = doctor_id)
  with check (auth.uid() = doctor_id);

-- access_audit_logs (append-only via service_role; read-only for patient, doctor, admin)
drop policy if exists "Involved users can view audit logs" on public.access_audit_logs;
create policy "Involved users can view audit logs"
  on public.access_audit_logs for select to authenticated
  using (
    auth.uid() = patient_id
    or auth.uid() = doctor_id
    or public.has_role(auth.uid(), 'admin')
  );

-- 8. Consent-gated doctor SELECT policies on profiles & patient_profiles
drop policy if exists "Doctors with active consent can view patient profile" on public.patient_profiles;
create policy "Doctors with active consent can view patient profile"
  on public.patient_profiles for select to authenticated
  using (public.has_active_patient_access(auth.uid(), user_id));

drop policy if exists "Doctors with active consent can view patient base profile" on public.profiles;
create policy "Doctors with active consent can view patient base profile"
  on public.profiles for select to authenticated
  using (public.has_active_patient_access(auth.uid(), id));
