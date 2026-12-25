-- ============================================================================
-- Care Phase 4 Fix: Grant Explicit Table & Sequence Privileges to service_role
-- Incremental migration (preserves all existing RLS policies, triggers, and data).
-- ============================================================================

-- Ensure service_role can use schema public and access all existing tables & sequences
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- Ensure future tables & sequences created in public also grant privileges to service_role
alter default privileges in schema public
  grant all privileges on tables to service_role;

alter default privileges in schema public
  grant all privileges on sequences to service_role;
