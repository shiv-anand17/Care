-- ============================================================================
-- Care Phase 3 Migration: Clinical Data (History, Consultations, Prescriptions,
-- Medical Documents, Private Storage Bucket & Consent-Gated RLS)
-- Incremental migration (preserves 202612240001 and 202612250001).
-- ============================================================================

-- 1. Patient medical history items
create table if not exists public.medical_history_items (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patient_profiles(user_id) on delete cascade,
  category text not null check (
    category in ('allergies', 'conditions', 'medications', 'surgeries', 'family')
  ),
  item_text text not null check (char_length(trim(item_text)) between 1 and 200),
  created_at timestamptz not null default now()
);

create index if not exists idx_medical_history_patient_category
  on public.medical_history_items (patient_id, category, created_at asc);

-- 2. Doctor-authored consultations / visits
create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patient_profiles(user_id) on delete cascade,
  doctor_id uuid not null references public.doctor_profiles(user_id) on delete restrict,
  session_id uuid references public.patient_access_sessions(id) on delete set null,
  visit_date date not null default current_date,
  reason text,
  diagnosis text not null check (char_length(trim(diagnosis)) between 1 and 240),
  clinical_notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_consultations_patient
  on public.consultations (patient_id, visit_date desc, created_at desc);

create index if not exists idx_consultations_doctor
  on public.consultations (doctor_id, visit_date desc, created_at desc);

-- 3. Doctor-authored prescriptions
create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  rx_code text not null unique,
  patient_id uuid not null references public.patient_profiles(user_id) on delete cascade,
  doctor_id uuid not null references public.doctor_profiles(user_id) on delete restrict,
  consultation_id uuid references public.consultations(id) on delete set null,
  diagnosis text not null check (char_length(trim(diagnosis)) between 1 and 240),
  notes text,
  prescribed_at date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists idx_prescriptions_patient
  on public.prescriptions (patient_id, prescribed_at desc, created_at desc);

create index if not exists idx_prescriptions_doctor
  on public.prescriptions (doctor_id, prescribed_at desc, created_at desc);

-- 4. Prescription medicines (1:N with prescriptions)
create table if not exists public.prescription_medicines (
  id uuid primary key default gen_random_uuid(),
  prescription_id uuid not null references public.prescriptions(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  dosage text not null default 'As directed',
  frequency text not null default 'As directed',
  duration text not null default 'As directed',
  instructions text,
  sort_order integer not null default 0
);

create index if not exists idx_prescription_medicines_rx
  on public.prescription_medicines (prescription_id, sort_order asc);

-- 5. Medical locker documents metadata (files stored in private Supabase Storage)
create table if not exists public.medical_documents (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patient_profiles(user_id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 255),
  category text not null check (
    category in (
      'Prescription',
      'Blood Report',
      'X-Ray',
      'MRI',
      'CT Scan',
      'Ultrasound',
      'Discharge Summary'
    )
  ),
  storage_path text not null unique check (
    split_part(storage_path, '/', 1) = patient_id::text
    and split_part(storage_path, '/', 2) <> ''
    and split_part(storage_path, '/', 3) <> ''
  ),
  mime_type text not null check (mime_type in ('application/pdf', 'image/jpeg', 'image/png')),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  uploaded_at timestamptz not null default now()
);

create index if not exists idx_medical_documents_patient
  on public.medical_documents (patient_id, uploaded_at desc);

-- 5b. Ensure prescriptions.consultation_id (when set) belongs to the same patient and doctor
create or replace function public.validate_prescription_consultation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.consultation_id is not null then
    if not exists (
      select 1
      from public.consultations c
      where c.id = new.consultation_id
        and c.patient_id = new.patient_id
        and c.doctor_id = new.doctor_id
    ) then
      raise exception 'consultation_id must belong to the same patient and doctor';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists validate_prescription_consultation_trg on public.prescriptions;
create trigger validate_prescription_consultation_trg
  before insert or update on public.prescriptions
  for each row execute function public.validate_prescription_consultation();

revoke all on function public.validate_prescription_consultation() from public;

-- 6. Extend access_audit_logs event_type constraint for clinical actions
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
      'document_viewed'
    )
  );

-- 7. Table privileges
revoke all on public.medical_history_items, public.consultations, public.prescriptions, public.prescription_medicines, public.medical_documents from anon;
revoke all on public.medical_history_items, public.consultations, public.prescriptions, public.prescription_medicines, public.medical_documents from authenticated;

grant select, insert, delete on public.medical_history_items to authenticated;
grant select, insert on public.consultations to authenticated;
grant select, insert on public.prescriptions to authenticated;
grant select, insert on public.prescription_medicines to authenticated;
grant select, insert, delete on public.medical_documents to authenticated;

-- 8. Row Level Security
alter table public.medical_history_items enable row level security;
alter table public.consultations enable row level security;
alter table public.prescriptions enable row level security;
alter table public.prescription_medicines enable row level security;
alter table public.medical_documents enable row level security;

-- medical_history_items: patient owns CRUD; doctors can SELECT only with active consent
drop policy if exists "Patients manage own medical history" on public.medical_history_items;
create policy "Patients manage own medical history"
  on public.medical_history_items for all to authenticated
  using (auth.uid() = patient_id)
  with check (auth.uid() = patient_id);

drop policy if exists "Doctors with active consent view patient history" on public.medical_history_items;
create policy "Doctors with active consent view patient history"
  on public.medical_history_items for select to authenticated
  using (public.has_active_patient_access(auth.uid(), patient_id));

-- consultations: patient can read only; verified doctors with active consent can insert & view
drop policy if exists "Patients view own consultations" on public.consultations;
create policy "Patients view own consultations"
  on public.consultations for select to authenticated
  using (auth.uid() = patient_id);

drop policy if exists "Doctors view authored or consented consultations" on public.consultations;
create policy "Doctors view authored or consented consultations"
  on public.consultations for select to authenticated
  using (
    auth.uid() = doctor_id
    or public.has_active_patient_access(auth.uid(), patient_id)
  );

drop policy if exists "Verified doctors with active consent create consultations" on public.consultations;
create policy "Verified doctors with active consent create consultations"
  on public.consultations for insert to authenticated
  with check (
    auth.uid() = doctor_id
    and public.has_active_patient_access(auth.uid(), patient_id)
  );

-- prescriptions: patient can read only; verified doctors with active consent can insert & view
drop policy if exists "Patients view own prescriptions" on public.prescriptions;
create policy "Patients view own prescriptions"
  on public.prescriptions for select to authenticated
  using (auth.uid() = patient_id);

drop policy if exists "Doctors view authored or consented prescriptions" on public.prescriptions;
create policy "Doctors view authored or consented prescriptions"
  on public.prescriptions for select to authenticated
  using (
    auth.uid() = doctor_id
    or public.has_active_patient_access(auth.uid(), patient_id)
  );

drop policy if exists "Verified doctors with active consent create prescriptions" on public.prescriptions;
create policy "Verified doctors with active consent create prescriptions"
  on public.prescriptions for insert to authenticated
  with check (
    auth.uid() = doctor_id
    and public.has_active_patient_access(auth.uid(), patient_id)
  );

-- prescription_medicines: mirrors parent prescription permissions
drop policy if exists "Users view permitted prescription medicines" on public.prescription_medicines;
create policy "Users view permitted prescription medicines"
  on public.prescription_medicines for select to authenticated
  using (
    exists (
      select 1
      from public.prescriptions p
      where p.id = prescription_id
        and (
          p.patient_id = auth.uid()
          or p.doctor_id = auth.uid()
          or public.has_active_patient_access(auth.uid(), p.patient_id)
        )
    )
  );

drop policy if exists "Verified doctors add medicines to own consented prescriptions" on public.prescription_medicines;
create policy "Verified doctors add medicines to own consented prescriptions"
  on public.prescription_medicines for insert to authenticated
  with check (
    exists (
      select 1
      from public.prescriptions p
      where p.id = prescription_id
        and p.doctor_id = auth.uid()
        and public.has_active_patient_access(auth.uid(), p.patient_id)
    )
  );

-- medical_documents: patient manages own; doctors with active consent can view
drop policy if exists "Patients manage own medical documents" on public.medical_documents;
create policy "Patients manage own medical documents"
  on public.medical_documents for all to authenticated
  using (auth.uid() = patient_id)
  with check (auth.uid() = patient_id);

drop policy if exists "Doctors with active consent view patient documents" on public.medical_documents;
create policy "Doctors with active consent view patient documents"
  on public.medical_documents for select to authenticated
  using (public.has_active_patient_access(auth.uid(), patient_id));

-- 9. Private Supabase Storage bucket for medical documents
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'medical-documents',
  'medical-documents',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set public = false,
    file_size_limit = 10485760,
    allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png'];

-- Safe UUID check helper for storage folder path (<patient_uuid>/<doc_uuid>/<filename>)
create or replace function public.try_parse_uuid(_value text)
returns uuid
language plpgsql
immutable
set search_path = public
as $$
begin
  return _value::uuid;
exception when others then
  return null;
end;
$$;

revoke all on function public.try_parse_uuid(text) from public;
grant execute on function public.try_parse_uuid(text) to authenticated, service_role;

drop policy if exists "Patients manage own medical document objects" on storage.objects;
create policy "Patients manage own medical document objects"
  on storage.objects for all to authenticated
  using (
    bucket_id = 'medical-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'medical-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Doctors with active consent read patient document objects" on storage.objects;
create policy "Doctors with active consent read patient document objects"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'medical-documents'
    and public.try_parse_uuid((storage.foldername(name))[1]) is not null
    and public.has_active_patient_access(auth.uid(), public.try_parse_uuid((storage.foldername(name))[1]))
  );
