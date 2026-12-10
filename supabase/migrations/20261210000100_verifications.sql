create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  photo_path text not null,
  status text not null default 'pending'
    check (status in ('pending', 'verified', 'incomplete', 'not_puzzle', 'error')),
  is_puzzle_prob real,
  is_complete_prob real,
  raw_response jsonb,
  model text,
  created_at timestamptz not null default now()
);

create index verifications_user_created_idx on public.verifications (user_id, created_at desc);

alter table public.verifications enable row level security;

create policy "verifications: read own" on public.verifications
  for select using (user_id = auth.uid());

-- Clients may only create pending rows; the server (service role) writes the verdict.
create policy "verifications: insert own pending" on public.verifications
  for insert with check (
    user_id = auth.uid()
    and photo_path = auth.uid()::text || '/' || id::text || '.jpg'
    and status = 'pending'
    and is_puzzle_prob is null
    and is_complete_prob is null
    and raw_response is null
    and model is null
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('puzzle-photos', 'puzzle-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "puzzle-photos: upload own" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'puzzle-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "puzzle-photos: read own" on storage.objects
  for select to authenticated using (
    bucket_id = 'puzzle-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );
