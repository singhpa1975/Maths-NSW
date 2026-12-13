-- Adds an optional image (a diagram, graph, table or screenshot of the whole question) to each question.
-- Run this once in Supabase: SQL Editor → paste → Run. It is safe to run again.
alter table public.questions add column if not exists image_path text not null default '';
