-- Mathematics Learning Platform: schema, security rules and marking functions.
-- Run this once in the Supabase SQL editor (or with `supabase db push`).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create type public.user_role as enum ('admin', 'teacher', 'student');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text,
  role public.user_role not null default 'student',
  created_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  years text not null,
  grp text not null default 'Years 7–10',
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  code text not null default '',
  name text not null,
  position int not null default 0
);
create index on public.topics (course_id, position);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics (id) on delete cascade,
  title text not null,
  body text not null default '',
  video_url text not null default '',
  video_path text not null default '',
  image_path text not null default '',
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.lessons (topic_id, position);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete set null,
  type text not null check (type in ('num', 'mc', 'written')),
  prompt text not null,
  options jsonb not null default '[]'::jsonb,
  marks numeric not null default 1 check (marks > 0),
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.questions (topic_id);
create index on public.questions (lesson_id, position);

-- Answers and worked solutions live apart from questions so students can never read them.
create table public.question_keys (
  question_id uuid primary key references public.questions (id) on delete cascade,
  answer text not null default '',
  solution text not null default ''
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  course_id uuid references public.courses (id) on delete set null,
  teacher_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.class_students (
  class_id uuid not null references public.classes (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  primary key (class_id, student_id)
);
create index on public.class_students (student_id);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete set null,
  title text not null,
  kind text not null default 'activity' check (kind in ('activity', 'assessment')),
  due date not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.assignments (class_id);

create table public.assignment_questions (
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  position int not null default 0,
  primary key (assignment_id, question_id)
);

-- assignment_id is null for practice answers from the lesson library.
create table public.responses (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid references public.assignments (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  value text,
  image_path text,
  status text not null default 'pending' check (status in ('pending', 'marked')),
  mark numeric,
  feedback text,
  auto boolean not null default false,
  marked_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint responses_one_per_question unique nulls not distinct (assignment_id, student_id, question_id)
);
create index on public.responses (student_id);
create index on public.responses (status) where status = 'pending';

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  teacher_id uuid references public.profiles (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);
create index on public.comments (student_id);

-- ---------------------------------------------------------------------------
-- Helper functions used by the security rules
-- ---------------------------------------------------------------------------

create or replace function public.my_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'admin', false)
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() in ('admin', 'teacher'), false)
$$;

create or replace function public.teaches(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.classes where id = cid and teacher_id = auth.uid())
$$;

create or replace function public.in_class(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.class_students where class_id = cid and student_id = auth.uid())
$$;

create or replace function public.teaches_student(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.class_students cs join public.classes c on c.id = cs.class_id
    where cs.student_id = sid and c.teacher_id = auth.uid())
$$;

-- New sign-ins get a profile. The very first account becomes the administrator;
-- everyone after that starts as a student and the admin sets their role in the app.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.email,
    case when exists (select 1 from public.profiles) then 'student'::public.user_role else 'admin'::public.user_role end
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.topics enable row level security;
alter table public.lessons enable row level security;
alter table public.questions enable row level security;
alter table public.question_keys enable row level security;
alter table public.classes enable row level security;
alter table public.class_students enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_questions enable row level security;
alter table public.responses enable row level security;
alter table public.comments enable row level security;

-- Profiles: you see yourself; staff see everyone; students also see staff names.
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff() or role in ('admin', 'teacher'));
create policy profiles_admin_write on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy profiles_self_name on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and role = public.my_role());

-- Content: everyone signed in reads; administrators write.
create policy courses_read on public.courses for select to authenticated using (true);
create policy courses_write on public.courses for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy topics_read on public.topics for select to authenticated using (true);
create policy topics_write on public.topics for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy lessons_read on public.lessons for select to authenticated using (true);
create policy lessons_write on public.lessons for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy questions_read on public.questions for select to authenticated using (true);
create policy questions_write on public.questions for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy keys_read on public.question_keys for select to authenticated using (public.is_staff());
create policy keys_write on public.question_keys for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Classes.
create policy classes_read on public.classes for select to authenticated
  using (public.is_admin() or teacher_id = auth.uid() or public.in_class(id));
create policy classes_write on public.classes for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy class_students_read on public.class_students for select to authenticated
  using (public.is_admin() or public.teaches(class_id) or student_id = auth.uid());
create policy class_students_write on public.class_students for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Assignments: admins and the class teacher manage; students in the class read.
create policy assignments_read on public.assignments for select to authenticated
  using (public.is_admin() or public.teaches(class_id) or public.in_class(class_id));
create policy assignments_write on public.assignments for all to authenticated
  using (public.is_admin() or public.teaches(class_id))
  with check (public.is_admin() or public.teaches(class_id));
create policy aq_read on public.assignment_questions for select to authenticated
  using (exists (select 1 from public.assignments a where a.id = assignment_id));
create policy aq_write on public.assignment_questions for all to authenticated
  using (exists (select 1 from public.assignments a where a.id = assignment_id and (public.is_admin() or public.teaches(a.class_id))))
  with check (exists (select 1 from public.assignments a where a.id = assignment_id and (public.is_admin() or public.teaches(a.class_id))));

-- Responses: read your own, or as admin / the class teacher. All writes go through the functions below.
create policy responses_read on public.responses for select to authenticated
  using (
    student_id = auth.uid() or public.is_admin()
    or exists (select 1 from public.assignments a where a.id = assignment_id and public.teaches(a.class_id))
  );

-- Comments (general feedback messages).
create policy comments_read on public.comments for select to authenticated
  using (student_id = auth.uid() or teacher_id = auth.uid() or public.is_admin());
create policy comments_write on public.comments for insert to authenticated
  with check (teacher_id = auth.uid() and (public.is_admin() or public.teaches_student(student_id)));
create policy comments_delete on public.comments for delete to authenticated
  using (teacher_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Marking
-- ---------------------------------------------------------------------------

create or replace function public.parse_number(t text) returns numeric
language plpgsql immutable as $$
declare
  s text := replace(replace(coalesce(t, ''), '−', '-'), ' ', '');
  parts text[];
begin
  if s ~ '^-?\d+(\.\d+)?/-?\d+(\.\d+)?$' then
    parts := string_to_array(s, '/');
    if parts[2]::numeric = 0 then return null; end if;
    return parts[1]::numeric / parts[2]::numeric;
  end if;
  if s ~ '^-?(\d+(\.\d*)?|\.\d+)$' then return s::numeric; end if;
  return null;
end $$;

-- Checks that the signed-in student may answer this question in this assignment.
create or replace function public._check_attempt(p_question uuid, p_assignment uuid) returns public.assignments
language plpgsql stable security definer set search_path = public as $$
declare a public.assignments;
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  if p_assignment is null then return null; end if;
  select * into a from public.assignments where id = p_assignment;
  if not found or not public.in_class(a.class_id) then
    raise exception 'This work was not set for you.';
  end if;
  if not exists (select 1 from public.assignment_questions where assignment_id = a.id and question_id = p_question) then
    raise exception 'That question is not part of this work.';
  end if;
  return a;
end $$;

-- Auto-marks a numeric or multiple-choice answer. Runs with elevated rights so the
-- answer key stays hidden from students.
create or replace function public.submit_answer(p_question uuid, p_assignment uuid, p_value text)
returns public.responses
language plpgsql security definer set search_path = public as $$
declare
  q public.questions; k public.question_keys; a public.assignments; r public.responses;
  ok boolean; v numeric; right_txt text;
begin
  select * into q from public.questions where id = p_question;
  if not found then raise exception 'Question not found.'; end if;
  if q.type = 'written' then raise exception 'Upload a photo of your working for this question.'; end if;
  a := public._check_attempt(p_question, p_assignment);
  if a.kind = 'assessment' and exists (
    select 1 from public.responses where assignment_id = a.id and student_id = auth.uid() and question_id = q.id
  ) then raise exception 'Assessments allow one attempt per question.'; end if;

  select * into k from public.question_keys where question_id = q.id;
  if q.type = 'num' then
    v := public.parse_number(p_value);
    if v is null then raise exception 'Enter a number, for example -3, 2.5 or 5/2.'; end if;
    ok := abs(v - public.parse_number(k.answer)) < 0.000001;
    right_txt := k.answer;
  else
    ok := trim(coalesce(p_value, '')) = trim(coalesce(k.answer, ''));
    right_txt := q.options ->> (nullif(k.answer, '')::int);
  end if;

  insert into public.responses (assignment_id, student_id, question_id, value, status, mark, feedback, auto)
  values (
    p_assignment, auth.uid(), q.id, p_value, 'marked',
    case when ok then q.marks else 0 end,
    case when ok then 'Correct.'
         else 'Not quite. The answer is ' || coalesce(right_txt, '') || '.' || coalesce(' ' || nullif(k.solution, ''), '') end,
    true)
  on conflict on constraint responses_one_per_question do update
    set value = excluded.value, status = 'marked', mark = excluded.mark, feedback = excluded.feedback,
        auto = true, image_path = null, updated_at = now()
  returning * into r;
  return r;
end $$;

-- Records a photo of handwritten working (already uploaded to storage) for the teacher to mark.
create or replace function public.submit_written(p_question uuid, p_assignment uuid, p_path text)
returns public.responses
language plpgsql security definer set search_path = public as $$
declare q public.questions; a public.assignments; r public.responses; old public.responses;
begin
  select * into q from public.questions where id = p_question;
  if not found or q.type <> 'written' then raise exception 'This question does not take a photo.'; end if;
  if p_assignment is null then raise exception 'Handwritten questions are marked when your teacher sets them as work.'; end if;
  a := public._check_attempt(p_question, p_assignment);
  if p_path is null or split_part(p_path, '/', 1) <> auth.uid()::text then raise exception 'Upload failed. Please try again.'; end if;
  select * into old from public.responses where assignment_id = a.id and student_id = auth.uid() and question_id = q.id;
  if found and old.status = 'marked' and a.kind = 'assessment' then
    raise exception 'This answer has already been marked.';
  end if;

  insert into public.responses (assignment_id, student_id, question_id, image_path, status, auto)
  values (a.id, auth.uid(), q.id, p_path, 'pending', false)
  on conflict on constraint responses_one_per_question do update
    set image_path = excluded.image_path, status = 'pending', mark = null, feedback = null,
        auto = false, marked_by = null, updated_at = now()
  returning * into r;
  return r;
end $$;

-- A teacher (of that class) or an administrator marks a response and leaves feedback.
-- Works for auto-marked answers too, so a teacher can override a mark.
create or replace function public.mark_response(p_response uuid, p_mark numeric, p_feedback text)
returns public.responses
language plpgsql security definer set search_path = public as $$
declare r public.responses; q public.questions; a public.assignments;
begin
  select * into r from public.responses where id = p_response;
  if not found then raise exception 'Response not found.'; end if;
  select * into a from public.assignments where id = r.assignment_id;
  if not (public.is_admin() or (a.id is not null and public.teaches(a.class_id))) then
    raise exception 'Only this class''s teacher can mark this.';
  end if;
  select * into q from public.questions where id = r.question_id;
  if p_mark is null or p_mark < 0 or p_mark > q.marks then
    raise exception 'Enter a mark from 0 to %.', q.marks;
  end if;
  update public.responses
    set mark = p_mark, feedback = coalesce(nullif(trim(p_feedback), ''), 'Marked by your teacher.'),
        status = 'marked', auto = false, marked_by = auth.uid(), updated_at = now()
    where id = p_response
    returning * into r;
  return r;
end $$;

revoke all on function public.submit_answer(uuid, uuid, text) from public, anon;
revoke all on function public.submit_written(uuid, uuid, text) from public, anon;
revoke all on function public.mark_response(uuid, numeric, text) from public, anon;
revoke all on function public._check_attempt(uuid, uuid) from public, anon, authenticated;
grant execute on function public.submit_answer(uuid, uuid, text) to authenticated;
grant execute on function public.submit_written(uuid, uuid, text) to authenticated;
grant execute on function public.mark_response(uuid, numeric, text) to authenticated;

-- ---------------------------------------------------------------------------
-- File storage
-- ---------------------------------------------------------------------------

-- Lesson images and videos: anyone with the link can view; only admins upload.
insert into storage.buckets (id, name, public) values ('lesson-media', 'lesson-media', true)
  on conflict (id) do nothing;
-- Photos of student working: private.
insert into storage.buckets (id, name, public) values ('submissions', 'submissions', false)
  on conflict (id) do nothing;

create policy media_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'lesson-media' and public.is_admin());
create policy media_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'lesson-media' and public.is_admin());
create policy media_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'lesson-media' and public.is_admin());

-- Students upload into a folder named after their own user id.
create policy subs_student_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'submissions' and (storage.foldername(name))[1] = auth.uid()::text);
create policy subs_read on storage.objects for select to authenticated
  using (
    bucket_id = 'submissions' and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
      or public.teaches_student(((storage.foldername(name))[1])::uuid)
    )
  );
