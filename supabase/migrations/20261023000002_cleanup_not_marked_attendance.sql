-- Clean up any legacy or accidental rows where status was 'not-marked'
-- In EduSmart Pro, "not marked" means no row exists in the database.
delete from public.attendance where status = 'not-marked';

-- Create an index to make attendance lookups and deletes by (institution_id, student_id, date) lightning-fast
create index if not exists idx_attendance_inst_student_date 
on public.attendance (institution_id, student_id, date);

-- Create an index on (institution_id, batch_id, date) for fast batch attendance retrieval
create index if not exists idx_attendance_inst_batch_date 
on public.attendance (institution_id, batch_id, date);
