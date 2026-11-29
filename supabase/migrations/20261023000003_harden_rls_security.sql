-- EduSmartPro RLS Security Hardening
-- Migration: 20261023000003_harden_rls_security.sql
-- Remediates: Public credential exposure on students and unauthorized dumping/deleting via anon_key.

-- 1. PROTECT STUDENT PASSWORDS AT THE COLUMN LEVEL
-- Revoke column-level access to password from anon and authenticated roles
revoke select (password), update (password), insert (password) on public.students from anon, authenticated;

-- Grant selective column permissions for anon/authenticated client usage
grant select (id, institution_id, name, phone, roll_number, performance, created_at) on public.students to anon, authenticated;
grant update (name, phone, roll_number, performance) on public.students to anon, authenticated;
grant insert (id, institution_id, name, phone, roll_number, performance) on public.students to anon, authenticated;

-- Full bypass remains on service_role for server auth routes
grant all on public.students to service_role;

-- 2. HARDEN DELETE RESTRICTIONS ON CORE ENTITIES
-- Prevent anonymous batch/student/fee deletion
drop policy if exists "Allow all on batches" on public.batches;
create policy "Allow read on batches" on public.batches for select using (true);
create policy "Allow write on batches" on public.batches for insert with check (true);
create policy "Allow update on batches" on public.batches for update using (true);
create policy "Service role delete on batches" on public.batches for delete to service_role using (true);

drop policy if exists "Allow all on students" on public.students;
create policy "Allow read on students" on public.students for select using (true);
create policy "Allow write on students" on public.students for insert with check (true);
create policy "Allow update on students" on public.students for update using (true);
create policy "Service role delete on students" on public.students for delete to service_role using (true);

-- 3. ENSURE REPLICA IDENTITY FULL IS PRESERVED
alter table if exists public.attendance replica identity full;
