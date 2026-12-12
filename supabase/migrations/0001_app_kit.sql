-- App kit schema: one Supabase project shared by every weekend app.
-- Each app is a row in `apps`; its gags/scenes are rows in `presets`.
-- Clients only READ their own rows. All writes go through the server (service role).

create table public.apps (
  id          text primary key,              -- e.g. 'caught_paw_handed'
  name        text not null,
  config      jsonb not null default '{}'    -- free previews, product ids -> credits, support email
);

create table public.presets (
  id          uuid primary key default gen_random_uuid(),
  app_id      text not null references public.apps(id),
  slug        text not null,
  title       text not null,
  joke        text not null,                 -- one-liner shown on the card
  photo_tip   text not null,                 -- what to photograph for the room step
  furniture   text not null,                 -- the existing object the pet uses
  scene       text not null,                 -- the gag, legs/paws hidden
  caption     text,                          -- default caption for the in-app card
  sort        int  not null default 0,
  active      boolean not null default true,
  unique (app_id, slug)
);

create table public.profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  app_id              text not null references public.apps(id),
  free_previews_used  int  not null default 0,
  credits             int  not null default 0 check (credits >= 0),
  created_at          timestamptz not null default now()
);

create table public.uploads (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null check (kind in ('pet','room')),
  path        text not null,                 -- private bucket: <user_id>/<uuid>.jpg
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '30 days'
);

create type public.job_status as enum ('queued','prompting','rendering','reviewing','ready','rejected','failed');

create table public.jobs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  app_id        text not null references public.apps(id),
  preset_id     uuid not null references public.presets(id),
  pet_upload    uuid references public.uploads(id) on delete set null,   -- null after 30-day purge
  room_upload   uuid references public.uploads(id) on delete set null,
  pet_name      text,
  status        public.job_status not null default 'queued',
  is_free       boolean not null default false,
  unlocked      boolean not null default false,
  redos_left    int not null default 1,       -- "not my pet? redo free"
  prompt        text,
  attempts      int not null default 0,
  cost_pence    numeric(8,2) not null default 0,  -- running cost ledger (models only)
  reject_reason text,                          -- shown to user: "we couldn't see a pet", "people in the room photo"
  error         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index on public.jobs (user_id, created_at desc);

create table public.outputs (
  id          uuid primary key default gen_random_uuid(),
  job_id      uuid not null references public.jobs(id) on delete cascade,
  variant     int  not null,
  full_path   text not null,                 -- 2K master, private
  preview_path text not null,                -- 768px, watermark burned in
  qc_verdict  text not null,
  qc_issues   jsonb not null default '[]',
  created_at  timestamptz not null default now()
);

create table public.purchases (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references auth.users(id) on delete cascade,
  app_id                   text not null references public.apps(id),
  product_id               text not null,
  transaction_id           text not null unique,   -- idempotency: one grant per Apple transaction
  original_transaction_id  text not null,
  credits_granted          int  not null,
  environment              text not null,          -- Sandbox | Production
  revoked_at               timestamptz,
  created_at               timestamptz not null default now()
);

-- Row-level security: read your own rows, write nothing.
alter table public.apps      enable row level security;
alter table public.presets   enable row level security;
alter table public.profiles  enable row level security;
alter table public.uploads   enable row level security;
alter table public.jobs      enable row level security;
alter table public.outputs   enable row level security;
alter table public.purchases enable row level security;

create policy "presets readable" on public.presets for select using (active);
create policy "apps readable"    on public.apps    for select using (true);
create policy "own profile"   on public.profiles  for select using (auth.uid() = id);
create policy "own uploads"   on public.uploads   for select using (auth.uid() = user_id);
create policy "own jobs"      on public.jobs      for select using (auth.uid() = user_id);
create policy "own purchases" on public.purchases for select using (auth.uid() = user_id);
create policy "own outputs"   on public.outputs   for select using (
  exists (select 1 from public.jobs j where j.id = job_id and j.user_id = auth.uid()));

-- Atomic credit spend. Returns true if the job was unlocked.
create or replace function public.spend_credit(p_user uuid, p_job uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from jobs where id = p_job and user_id = p_user and unlocked) then
    return true;
  end if;
  update profiles set credits = credits - 1 where id = p_user and credits > 0;
  if not found then return false; end if;
  update jobs set unlocked = true, updated_at = now() where id = p_job and user_id = p_user;
  return true;
end $$;
revoke all on function public.spend_credit from public, anon, authenticated;

-- Atomic free-preview claim (one per profile unless config says otherwise).
create or replace function public.claim_free_preview(p_user uuid, p_limit int)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update profiles set free_previews_used = free_previews_used + 1
   where id = p_user and free_previews_used < p_limit;
  return found;
end $$;
revoke all on function public.claim_free_preview from public, anon, authenticated;

-- Private storage. The app uploads straight into its own folder; it never lists or reads outputs directly
-- (the server hands out short-lived signed URLs).
insert into storage.buckets (id, name, public) values ('private', 'private', false) on conflict do nothing;
create policy "upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'private' and (storage.foldername(name))[1] = auth.uid()::text
              and (storage.foldername(name))[2] = 'uploads');

-- 30-day retention (UK GDPR): run daily with pg_cron, or from the server's cron route.
-- delete from storage.objects o using public.uploads u where u.expires_at < now() and o.name = u.path;
-- delete from public.uploads where expires_at < now();

-- Idempotent purchase grant: one row per Apple transaction, credits added once.
create or replace function public.grant_purchase(
  p_user uuid, p_app text, p_product text, p_tx text, p_otx text, p_credits int, p_env text)
returns int language plpgsql security definer set search_path = public as $$
declare v_credits int;
begin
  insert into purchases (user_id, app_id, product_id, transaction_id, original_transaction_id, credits_granted, environment)
  values (p_user, p_app, p_product, p_tx, p_otx, p_credits, p_env)
  on conflict (transaction_id) do nothing;
  if found then
    update profiles set credits = credits + p_credits where id = p_user;
  end if;
  select credits into v_credits from profiles where id = p_user;
  return v_credits;
end $$;
revoke all on function public.grant_purchase from public, anon, authenticated;
