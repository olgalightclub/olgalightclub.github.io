-- Light Star Club: access is independent of purchased products.
-- Apply to the existing Olga Light Supabase project.
create table if not exists public.club_memberships (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 starts_at timestamptz not null default now(),
 ends_at timestamptz,
 revoked_at timestamptz,
 source text not null default 'manual',
 created_at timestamptz not null default now(),
 constraint club_membership_period check (ends_at is null or ends_at > starts_at)
);
create index if not exists club_memberships_user_idx on public.club_memberships(user_id);
create table if not exists public.club_items (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
 title text not null,
 kind text not null check (kind in ('article','practice','lesson','book','announcement')),
 summary text,
 body text,
 status text not null default 'draft' check (status in ('draft','published','archived')),
 sort integer not null default 0,
 created_at timestamptz not null default now()
);
alter table public.club_memberships enable row level security;
alter table public.club_items enable row level security;
do $$ begin
 if not exists(select 1 from pg_policies where schemaname='public' and tablename='club_memberships' and policyname='club_memberships_read_own') then
  create policy club_memberships_read_own on public.club_memberships for select to authenticated using (user_id = auth.uid());
 end if;
 if not exists(select 1 from pg_policies where schemaname='public' and tablename='club_memberships' and policyname='club_memberships_admin_all') then
  create policy club_memberships_admin_all on public.club_memberships for all to authenticated using (public.is_admin()) with check (public.is_admin());
 end if;
 if not exists(select 1 from pg_policies where schemaname='public' and tablename='club_items' and policyname='club_items_read_active_member') then
  create policy club_items_read_active_member on public.club_items for select to authenticated
   using (status='published' and exists (
    select 1 from public.club_memberships m where m.user_id=auth.uid() and m.revoked_at is null
    and m.starts_at<=now() and (m.ends_at is null or m.ends_at>now())
   ));
 end if;
 if not exists(select 1 from pg_policies where schemaname='public' and tablename='club_items' and policyname='club_items_admin_all') then
  create policy club_items_admin_all on public.club_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
 end if;
end $$;
grant select, insert, update, delete on public.club_memberships, public.club_items to authenticated;
