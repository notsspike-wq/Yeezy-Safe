
-- YE ARCHIVE DATABASE

create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  name text not null
    check (char_length(name) between 1 and 60),

  items jsonb not null default '[]'::jsonb,

  created_at timestamptz not null default now()
);

-- ENABLE SECURITY
alter table public.playlists
enable row level security;

-- USERS CAN ONLY SEE THEIR OWN PLAYLISTS
create policy "Users can read their playlists"
on public.playlists
for select
using (auth.uid() = user_id);

-- USERS CAN CREATE THEIR OWN PLAYLISTS
create policy "Users can create their playlists"
on public.playlists
for insert
with check (auth.uid() = user_id);

-- USERS CAN UPDATE THEIR OWN PLAYLISTS
create policy "Users can update their playlists"
on public.playlists
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- USERS CAN DELETE THEIR OWN PLAYLISTS
create policy "Users can delete their playlists"
on public.playlists
for delete
using (auth.uid() = user_id);
