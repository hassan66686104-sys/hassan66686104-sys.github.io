-- Grade-cell attachments (photo / audio / note). Run once in Supabase > SQL editor.
create table if not exists public.sc_attachments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  column_id uuid not null,
  student_id uuid not null,
  kind text not null check (kind in ('photo','audio','note')),
  path text,
  mime text,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists sc_attachments_cell on public.sc_attachments (column_id, student_id);
alter table public.sc_attachments enable row level security;
drop policy if exists sc_attachments_own on public.sc_attachments;
create policy sc_attachments_own on public.sc_attachments for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit)
values ('sc-attach', 'sc-attach', false, 10485760)
on conflict (id) do nothing;
drop policy if exists sc_attach_files_own on storage.objects;
create policy sc_attach_files_own on storage.objects for all to authenticated
  using (bucket_id = 'sc-attach' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'sc-attach' and (storage.foldername(name))[1] = auth.uid()::text);

grant select, insert, update, delete on public.sc_attachments to authenticated;
