-- ============================================================================
-- Care Phase 2 Migration: Auth Profiles, Roles, Email Sync & RLS
-- Target: Fresh standalone Supabase database (non-destructive if rerun on
-- matching schema; does not alter drifted/partially-migrated table columns).
-- ============================================================================

-- 1. Role enum
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'app_role'
  ) then
    create type public.app_role as enum ('patient', 'doctor', 'admin');
  end if;
end
$$;

-- 2. Tables (ordered by foreign key dependencies)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now()
);

create table if not exists public.patient_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  patient_uid text not null unique check (patient_uid ~ '^PT-[A-Z0-9]{6}$'),
  age integer check (age is null or (age >= 1 and age <= 120)),
  gender text,
  blood_group text,
  address text,
  emergency_contact text
);

create table if not exists public.doctor_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  specialization text not null,
  registration_number text not null unique,
  clinic_name text not null,
  city text not null,
  verified boolean not null default false
);

-- 3. Timestamp trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 4. Security-definer role check (queries user_roles, never the protected table)
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and role = _role
  );
$$;

-- 5. Immutability triggers (prevents RLS recursion and client tampering)
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and new.email is distinct from old.email then
    raise exception 'Email must be changed through Supabase authentication';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_fields_trg on public.profiles;
create trigger protect_profile_fields_trg
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

create or replace function public.protect_patient_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and new.patient_uid is distinct from old.patient_uid then
    raise exception 'patient_uid cannot be modified';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_patient_profile_fields_trg on public.patient_profiles;
create trigger protect_patient_profile_fields_trg
  before update on public.patient_profiles
  for each row execute function public.protect_patient_profile_fields();

create or replace function public.protect_doctor_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null
     and not public.has_role(auth.uid(), 'admin')
     and new.verified is distinct from old.verified then
    raise exception 'Only admins can modify doctor verification status';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_doctor_profile_fields_trg on public.doctor_profiles;
create trigger protect_doctor_profile_fields_trg
  before update on public.doctor_profiles
  for each row execute function public.protect_doctor_profile_fields();

-- 6. Collision-safe Patient UID generator
create or replace function public.generate_patient_uid()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
  i integer;
begin
  loop
    candidate := 'PT-';
    for i in 1..6 loop
      candidate := candidate || substr(chars, 1 + floor(random() * length(chars))::int, 1);
    end loop;
    exit when not exists (
      select 1 from public.patient_profiles where patient_uid = candidate
    );
  end loop;
  return candidate;
end;
$$;

-- 7. Signup trigger: restricts self-signup to 'patient' or 'doctor' (never 'admin')
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text := coalesce(new.raw_user_meta_data ->> 'role', 'patient');
  assigned_role public.app_role;
begin
  if requested_role = 'doctor' then
    assigned_role := 'doctor';
  else
    assigned_role := 'patient';
  end if;

  insert into public.profiles (id, full_name, email, phone)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.email, ''),
    nullif(trim(new.raw_user_meta_data ->> 'phone'), '')
  );

  insert into public.user_roles (user_id, role)
  values (new.id, assigned_role);

  if assigned_role = 'patient' then
    insert into public.patient_profiles (user_id, patient_uid, age, gender)
    values (
      new.id,
      public.generate_patient_uid(),
      case
        when (new.raw_user_meta_data ->> 'age') ~ '^\d{1,3}$'
        then (new.raw_user_meta_data ->> 'age')::int
        else null
      end,
      nullif(trim(new.raw_user_meta_data ->> 'gender'), '')
    );
  else
    insert into public.doctor_profiles (user_id, specialization, registration_number, clinic_name, city, verified)
    values (
      new.id,
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'specialization'), ''), 'General Physician'),
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'registration_number'), ''), 'PENDING-' || left(new.id::text, 8)),
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'clinic'), ''), 'Clinic'),
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'city'), ''), 'City'),
      false
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 8. Sync verified email changes from auth.users -> public.profiles
create or replace function public.handle_user_email_updated()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
    set email = coalesce(new.email, '')
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function public.handle_user_email_updated();

-- 9. Function & table privileges
revoke all on function public.has_role(uuid, public.app_role) from public;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

revoke all on function public.set_updated_at() from public;
revoke all on function public.protect_profile_fields() from public;
revoke all on function public.protect_patient_profile_fields() from public;
revoke all on function public.protect_doctor_profile_fields() from public;
revoke all on function public.generate_patient_uid() from public;
revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_user_email_updated() from public;

revoke all on public.profiles, public.user_roles, public.patient_profiles, public.doctor_profiles from anon;
grant select, update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select, update on public.patient_profiles to authenticated;
grant select, update on public.doctor_profiles to authenticated;

-- 10. Row Level Security
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.patient_profiles enable row level security;
alter table public.doctor_profiles enable row level security;

-- profiles
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id or public.has_role(auth.uid(), 'admin'));

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- user_roles (SELECT only; no client INSERT/UPDATE/DELETE)
drop policy if exists "Users can view own role" on public.user_roles;
create policy "Users can view own role"
  on public.user_roles for select to authenticated
  using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));

-- patient_profiles (owner + admin only; no doctor access without Phase 3/4 consent)
drop policy if exists "Patients can view own patient profile" on public.patient_profiles;
create policy "Patients can view own patient profile"
  on public.patient_profiles for select to authenticated
  using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));

drop policy if exists "Patients can update own patient profile" on public.patient_profiles;
create policy "Patients can update own patient profile"
  on public.patient_profiles for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- doctor_profiles (verified doctors visible to authenticated users; self-verification blocked by trigger)
drop policy if exists "Authenticated users can view verified doctors or own doctor profile" on public.doctor_profiles;
create policy "Authenticated users can view verified doctors or own doctor profile"
  on public.doctor_profiles for select to authenticated
  using (verified = true or auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));

drop policy if exists "Doctors can update own profile" on public.doctor_profiles;
create policy "Doctors can update own profile"
  on public.doctor_profiles for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Admins can update any doctor profile" on public.doctor_profiles;
create policy "Admins can update any doctor profile"
  on public.doctor_profiles for update to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));
