-- Outfit Planner: esquema inicial
-- Ejecuta este archivo completo en Supabase → SQL Editor → New query → Run.

-- ─────────────────────────────────────────────────────────────
-- Perfiles
-- ─────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  city_name text,
  country text,
  latitude double precision,
  longitude double precision,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Perfil propio: leer" on public.profiles
  for select using ((select auth.uid()) = id);
create policy "Perfil propio: crear" on public.profiles
  for insert with check ((select auth.uid()) = id);
create policy "Perfil propio: actualizar" on public.profiles
  for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Crea el perfil automáticamente al registrarse.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─────────────────────────────────────────────────────────────
-- Prendas
-- ─────────────────────────────────────────────────────────────
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  category text not null check (category in ('top', 'bottom', 'dress', 'outerwear', 'shoes', 'accessory')),
  color text not null,
  warmth smallint not null check (warmth between 1 and 5),
  occasions text[] not null default '{}'
    check (occasions <@ array['casual', 'work', 'formal', 'sport']::text[]),
  waterproof boolean not null default false,
  photo_path text,
  created_at timestamptz not null default now()
);

create index if not exists items_user_id_idx on public.items (user_id);

alter table public.items enable row level security;

create policy "Prendas propias" on public.items
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ─────────────────────────────────────────────────────────────
-- Outfits usados (historial, evita repetir prendas)
-- ─────────────────────────────────────────────────────────────
create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  worn_on date not null default current_date,
  city_name text,
  occasion text not null default 'casual',
  item_ids uuid[] not null,
  weather jsonb,
  created_at timestamptz not null default now()
);

create index if not exists outfits_user_worn_idx on public.outfits (user_id, worn_on desc);

alter table public.outfits enable row level security;

create policy "Outfits propios" on public.outfits
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ─────────────────────────────────────────────────────────────
-- Viajes
-- ─────────────────────────────────────────────────────────────
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  city_name text not null,
  country text,
  latitude double precision not null,
  longitude double precision not null,
  start_date date not null,
  end_date date not null,
  occasion text not null default 'casual',
  plan jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  check (end_date >= start_date and end_date - start_date < 30)
);

create index if not exists trips_user_start_idx on public.trips (user_id, start_date);

alter table public.trips enable row level security;

create policy "Viajes propios" on public.trips
  for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ─────────────────────────────────────────────────────────────
-- Fotos (bucket privado; cada usuario solo accede a su carpeta <user_id>/...)
-- ─────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wardrobe', 'wardrobe', false, 5242880, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do nothing;

create policy "Fotos propias: leer" on storage.objects
  for select to authenticated
  using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Fotos propias: subir" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Fotos propias: actualizar" on storage.objects
  for update to authenticated
  using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Fotos propias: borrar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'wardrobe' and (storage.foldername(name))[1] = (select auth.uid())::text);
