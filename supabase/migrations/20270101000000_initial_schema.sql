create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  pixel_palettes jsonb not null default '{}'::jsonb,
  tracker_colors jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  habits jsonb not null default '{}'::jsonb,
  tracker jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create table if not exists public.action_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('mandala', 'bingo')),
  category text not null,
  position integer,
  title text not null,
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, kind, category, position)
);

create table if not exists public.pixel_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('humeur', 'sommeil', 'sorties', 'lecture')),
  entry_date date not null,
  value smallint not null check (value between 1 and 4),
  created_at timestamptz not null default now(),
  unique (user_id, category, entry_date)
);

create table if not exists public.piggy_bank_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount numeric(10, 2) not null check (amount > 0),
  label text not null default 'Épargne',
  entry_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  review_type text not null check (review_type in ('weekly', 'monthly', 'quarterly')),
  review_date date not null default current_date,
  scores jsonb not null default '{}'::jsonb,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  author text not null default '',
  status text not null default 'À lire' check (status in ('À lire', 'En cours', 'Lu')),
  priority_2027 boolean not null default false,
  rating smallint check (rating between 1 and 5),
  review text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.booksta_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  format text not null check (format in ('Post', 'Story', 'Reel', 'Carrousel', 'Note')),
  status text not null default 'Idée' check (status in ('Idée', 'Brouillon', 'Programmé', 'Publié')),
  post_type text not null default 'post' check (post_type in ('post', 'idea')),
  post_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.vision_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '',
  image_url text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'user_settings', 'daily_logs', 'action_items', 'pixel_entries',
    'piggy_bank_entries', 'reviews', 'books', 'booksta_posts', 'vision_items'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format(
      'create policy "Users manage their own rows" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      table_name
    );
  end loop;
end
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vision-board', 'vision-board', false, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Users view their own vision images"
on storage.objects for select to authenticated
using (
  bucket_id = 'vision-board'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users upload their own vision images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'vision-board'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users delete their own vision images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'vision-board'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users update their own vision images"
on storage.objects for update to authenticated
using (
  bucket_id = 'vision-board'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'vision-board'
  and (storage.foldername(name))[1] = auth.uid()::text
);
