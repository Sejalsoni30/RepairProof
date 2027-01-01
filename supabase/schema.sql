-- =============================================================================
-- RepairProof — Complete Supabase PostgreSQL Schema, RLS Policies, Storage,
-- Realtime, and Secure Invite-Token RPC Functions
-- =============================================================================
-- Run this script once in the Supabase SQL Editor for a new project.
-- Uses pgcrypto for cryptographically random invite tokens.

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. PROFILES (extends auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text default '',
  role text not null default 'customer' check (role in ('customer', 'shop', 'admin')),
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create profile row on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_full_name text;
  v_phone text;
  v_shop_name text;
  v_shop_address text;
begin
  v_role := case
    when coalesce(new.raw_user_meta_data ->> 'role', '') in ('customer', 'shop')
      then new.raw_user_meta_data ->> 'role'
    else 'customer'
  end;
  v_full_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    split_part(new.email, '@', 1)
  );
  v_phone := coalesce(new.raw_user_meta_data ->> 'phone', '');
  v_shop_name := coalesce(new.raw_user_meta_data ->> 'shop_name', '');
  v_shop_address := coalesce(new.raw_user_meta_data ->> 'shop_address', '');

  insert into public.profiles (id, full_name, phone, role)
  values (new.id, v_full_name, v_phone, v_role)
  on conflict (id) do nothing;

  if v_role = 'shop' and v_shop_name <> '' then
    insert into public.shops (owner_user_id, name, technician_name, phone, email, address)
    values (new.id, v_shop_name, v_full_name, v_phone, coalesce(new.email, ''), v_shop_address);
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 1B. CUSTOMER DEVICE PROFILES (saved phones for repeat/transparent service)
-- -----------------------------------------------------------------------------
create table if not exists public.device_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  nickname text not null default '',
  brand text not null,
  model text not null,
  android_version text not null default '',
  owner_name text not null default '',
  color text default '',
  storage_capacity text default '',
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_device_profiles_owner on public.device_profiles (owner_id, updated_at desc);

-- -----------------------------------------------------------------------------
-- 2. SHOPS
-- -----------------------------------------------------------------------------
create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references public.profiles (id) on delete set null,
  name text not null,
  technician_name text default '',
  phone text default '',
  email text default '',
  address text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. REPAIR RECORDS (core shared record)
-- -----------------------------------------------------------------------------
create table if not exists public.repair_records (
  id uuid primary key default gen_random_uuid(),
  record_code text not null unique,
  owner_id uuid references public.profiles (id) on delete cascade,
  shop_id uuid references public.shops (id) on delete set null,
  share_token text not null unique default encode(gen_random_bytes(24), 'hex'),
  share_enabled boolean not null default true,
  share_expires_at timestamptz,
  is_demo boolean not null default false,
  version integer not null default 1 check (version >= 1),
  status text not null default 'draft' check (status in ('draft', 'before_signed', 'completed')),
  lifecycle_stage text not null default 'repair_created' check (
    lifecycle_stage in (
      'repair_created',
      'before_completed',
      'shop_confirmed',
      'in_progress',
      'ready_for_pickup',
      'after_completed',
      'closed'
    )
  ),
  locked_at timestamptz,
  last_step integer not null default 1 check (last_step between 1 and 6),
  -- Structured JSON snapshots kept alongside normalized tables for fast reads & immutable versioning
  device jsonb not null default '{}'::jsonb,
  software jsonb not null default '{}'::jsonb,
  damage jsonb not null default '{}'::jsonb,
  repair_details jsonb not null default '{}'::jsonb,
  warranty jsonb default '{}'::jsonb,
  feedback jsonb,
  after_notes text not null default '',
  before_signed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_repair_records_owner on public.repair_records (owner_id, updated_at desc);
create index if not exists idx_repair_records_shop on public.repair_records (shop_id, updated_at desc);
create index if not exists idx_repair_records_token on public.repair_records (share_token) where share_enabled = true;

-- -----------------------------------------------------------------------------
-- 4. INSPECTIONS (before / after header per version)
-- -----------------------------------------------------------------------------
create table if not exists public.inspections (
  id uuid primary key default gen_random_uuid(),
  repair_record_id uuid not null references public.repair_records (id) on delete cascade,
  phase text not null check (phase in ('before', 'after')),
  version integer not null default 1,
  performed_by text not null default 'customer' check (performed_by in ('customer', 'shop')),
  notes text not null default '',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (repair_record_id, phase, version)
);

-- -----------------------------------------------------------------------------
-- 5. TEST RESULTS (12 checks per inspection)
-- -----------------------------------------------------------------------------
create table if not exists public.test_results (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null references public.inspections (id) on delete cascade,
  test_id text not null,
  status text check (status in ('working', 'problem', 'unable', 'skipped')),
  measured_value text default '',
  notes text default '',
  skip_reason text default '',
  checked_at timestamptz not null default now(),
  unique (inspection_id, test_id)
);

-- -----------------------------------------------------------------------------
-- 6. EVIDENCE (before / after categorized photos)
-- -----------------------------------------------------------------------------
create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  repair_record_id uuid not null references public.repair_records (id) on delete cascade,
  phase text not null default 'before' check (phase in ('before', 'after')),
  category text not null default 'other' check (
    category in ('screen', 'body', 'camera', 'back_panel', 'port', 'other')
  ),
  file_name text not null,
  storage_path text not null,
  mime_type text not null check (
    mime_type in ('image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm')
  ),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 26214400),
  description text not null default '',
  uploaded_by text not null default 'customer' check (uploaded_by in ('customer', 'shop')),
  created_at timestamptz not null default now()
);

create index if not exists idx_evidence_record on public.evidence (repair_record_id, phase);

-- -----------------------------------------------------------------------------
-- 7. STATUS HISTORY (live repair timeline)
-- -----------------------------------------------------------------------------
create table if not exists public.status_history (
  id uuid primary key default gen_random_uuid(),
  repair_record_id uuid not null references public.repair_records (id) on delete cascade,
  stage text not null check (
    stage in (
      'repair_created',
      'before_completed',
      'shop_confirmed',
      'in_progress',
      'ready_for_pickup',
      'after_completed',
      'closed'
    )
  ),
  note text not null default '',
  actor text not null default 'system' check (actor in ('customer', 'shop', 'system')),
  actor_name text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_status_history_record on public.status_history (repair_record_id, created_at asc);

-- -----------------------------------------------------------------------------
-- 8. ACKNOWLEDGEMENTS (immutable digital signatures per version & phase)
-- -----------------------------------------------------------------------------
create table if not exists public.acknowledgements (
  id uuid primary key default gen_random_uuid(),
  repair_record_id uuid not null references public.repair_records (id) on delete cascade,
  version integer not null default 1,
  phase text not null default 'before' check (phase in ('before', 'after')),
  party text not null check (party in ('owner', 'shop')),
  signer_name text not null,
  signature_data_url text not null,
  confirmed boolean not null default true,
  signed_at timestamptz not null default now()
);

create index if not exists idx_ack_record on public.acknowledgements (repair_record_id, version, phase);

-- -----------------------------------------------------------------------------
-- 9. RECORD VERSIONS (immutable snapshots — never silently overwrite acknowledged reports)
-- -----------------------------------------------------------------------------
create table if not exists public.record_versions (
  id uuid primary key default gen_random_uuid(),
  repair_record_id uuid not null references public.repair_records (id) on delete cascade,
  version integer not null,
  reason text not null default '',
  actor text not null default 'customer' check (actor in ('customer', 'shop', 'system')),
  actor_name text not null default '',
  snapshot jsonb not null,
  archived_at timestamptz not null default now(),
  unique (repair_record_id, version)
);

-- -----------------------------------------------------------------------------
-- 9B. REPLACEMENT PARTS LOG
-- -----------------------------------------------------------------------------
create table if not exists public.replacement_parts (
  id uuid primary key default gen_random_uuid(),
  repair_record_id uuid not null references public.repair_records (id) on delete cascade,
  part_name text not null,
  origin text not null default 'compatible_aftermarket' check (
    origin in ('oem_genuine', 'compatible_aftermarket', 'refurbished', 'customer_supplied')
  ),
  serial_or_batch text default '',
  cost text default '',
  warranty_months integer not null default 0,
  installed_by text default '',
  notes text default '',
  installed_at timestamptz not null default now()
);

create index if not exists idx_parts_record on public.replacement_parts (repair_record_id, installed_at desc);

-- Updated_at helper trigger
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_shops_updated on public.shops;
create trigger trg_shops_updated before update on public.shops
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_device_profiles_updated on public.device_profiles;
create trigger trg_device_profiles_updated before update on public.device_profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_repair_records_updated on public.repair_records;
create trigger trg_repair_records_updated before update on public.repair_records
  for each row execute function public.touch_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.device_profiles enable row level security;
alter table public.shops enable row level security;
alter table public.repair_records enable row level security;
alter table public.inspections enable row level security;
alter table public.test_results enable row level security;
alter table public.evidence enable row level security;
alter table public.status_history enable row level security;
alter table public.acknowledgements enable row level security;
alter table public.record_versions enable row level security;
alter table public.replacement_parts enable row level security;

-- Helper: true if caller owns the record or owns the assigned shop
create or replace function public.can_access_repair(rec_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.repair_records r
    left join public.shops s on s.id = r.shop_id
    where r.id = rec_id
      and (r.owner_id = auth.uid() or s.owner_user_id = auth.uid())
  );
$$;

-- Profiles
create policy "Users can view own profile" on public.profiles
  for select using (id = auth.uid());
create policy "Users can update own profile" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Device profiles
create policy "Users manage own device profiles" on public.device_profiles
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Shops
create policy "Shop owners manage own shops" on public.shops
  for all using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());
create policy "Customers can read assigned shops" on public.shops
  for select using (
    exists (
      select 1 from public.repair_records r
      where r.shop_id = shops.id and r.owner_id = auth.uid()
    )
  );

-- Repair records
create policy "Owners can CRUD own repair records" on public.repair_records
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Assigned shops can read repair records" on public.repair_records
  for select using (
    exists (select 1 from public.shops s where s.id = repair_records.shop_id and s.owner_user_id = auth.uid())
  );
create policy "Assigned shops can update repair records" on public.repair_records
  for update using (
    exists (select 1 from public.shops s where s.id = repair_records.shop_id and s.owner_user_id = auth.uid())
  );

-- Child tables inherit access via can_access_repair(repair_record_id)
create policy "Authorized access to inspections" on public.inspections
  for all using (public.can_access_repair(repair_record_id))
  with check (public.can_access_repair(repair_record_id));

create policy "Authorized access to test results" on public.test_results
  for all using (
    exists (
      select 1 from public.inspections i
      where i.id = test_results.inspection_id
        and public.can_access_repair(i.repair_record_id)
    )
  )
  with check (
    exists (
      select 1 from public.inspections i
      where i.id = test_results.inspection_id
        and public.can_access_repair(i.repair_record_id)
    )
  );

create policy "Authorized access to evidence" on public.evidence
  for all using (public.can_access_repair(repair_record_id))
  with check (public.can_access_repair(repair_record_id));

create policy "Authorized read status history" on public.status_history
  for select using (public.can_access_repair(repair_record_id));
create policy "Authorized insert status history" on public.status_history
  for insert with check (public.can_access_repair(repair_record_id));

-- Acknowledgements & versions are append-only (no update/delete allowed!)
create policy "Authorized read acknowledgements" on public.acknowledgements
  for select using (public.can_access_repair(repair_record_id));
create policy "Authorized insert acknowledgements" on public.acknowledgements
  for insert with check (public.can_access_repair(repair_record_id));

create policy "Authorized read record versions" on public.record_versions
  for select using (public.can_access_repair(repair_record_id));
create policy "Authorized insert record versions" on public.record_versions
  for insert with check (public.can_access_repair(repair_record_id));

create policy "Authorized access to replacement parts" on public.replacement_parts
  for all using (public.can_access_repair(repair_record_id))
  with check (public.can_access_repair(repair_record_id));

-- =============================================================================
-- SECURE INVITE-TOKEN RPC FUNCTIONS (for zero-install Repair Shop Portal)
-- =============================================================================
create or replace function public.get_repair_by_invite_token(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_record public.repair_records%rowtype;
  v_history jsonb;
  v_acks jsonb;
  v_evidence jsonb;
  v_inspections jsonb;
begin
  if p_token is null or length(p_token) < 16 then
    return null;
  end if;

  select * into v_record
  from public.repair_records
  where share_token = p_token
    and share_enabled = true
    and (share_expires_at is null or share_expires_at > now());

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(h order by h.created_at asc), '[]'::jsonb)
    into v_history
  from public.status_history h
  where h.repair_record_id = v_record.id;

  select coalesce(jsonb_agg(a order by a.signed_at asc), '[]'::jsonb)
    into v_acks
  from public.acknowledgements a
  where a.repair_record_id = v_record.id;

  select coalesce(jsonb_agg(e order by e.created_at asc), '[]'::jsonb)
    into v_evidence
  from public.evidence e
  where e.repair_record_id = v_record.id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'phase', i.phase,
        'version', i.version,
        'results', coalesce(
          (select jsonb_agg(tr) from public.test_results tr where tr.inspection_id = i.id),
          '[]'::jsonb
        )
      )
    ),
    '[]'::jsonb
  )
    into v_inspections
  from public.inspections i
  where i.repair_record_id = v_record.id and i.version = v_record.version;

  return jsonb_build_object(
    'record', to_jsonb(v_record),
    'status_history', v_history,
    'acknowledgements', v_acks,
    'evidence', v_evidence,
    'inspections', v_inspections
  );
end;
$$;

create or replace function public.submit_shop_update_by_token(
  p_token text,
  p_repair_details jsonb,
  p_next_stage text default null,
  p_stage_note text default '',
  p_actor_name text default 'Repair Shop',
  p_signature_name text default null,
  p_signature_data_url text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_record public.repair_records%rowtype;
begin
  if p_token is null or length(p_token) < 16 then
    return false;
  end if;

  select * into v_record
  from public.repair_records
  where share_token = p_token
    and share_enabled = true
    and (share_expires_at is null or share_expires_at > now());

  if not found then
    return false;
  end if;

  update public.repair_records
  set
    repair_details = coalesce(p_repair_details, repair_details),
    lifecycle_stage = case
      when p_next_stage in (
        'shop_confirmed',
        'in_progress',
        'ready_for_pickup',
        'after_completed'
      ) then p_next_stage
      else lifecycle_stage
    end,
    updated_at = now()
  where id = v_record.id;

  if p_next_stage is not null and p_next_stage <> '' then
    insert into public.status_history (repair_record_id, stage, note, actor, actor_name)
    values (v_record.id, p_next_stage, coalesce(p_stage_note, ''), 'shop', coalesce(p_actor_name, 'Repair Shop'));
  end if;

  if p_signature_name is not null and p_signature_data_url is not null then
    insert into public.acknowledgements (
      repair_record_id, version, phase, party, signer_name, signature_data_url, confirmed
    )
    values (
      v_record.id, v_record.version, 'before', 'shop', p_signature_name, p_signature_data_url, true
    );
  end if;

  return true;
end;
$$;

grant execute on function public.get_repair_by_invite_token(text) to anon, authenticated;
grant execute on function public.submit_shop_update_by_token(text, jsonb, text, text, text, text, text) to anon, authenticated;

-- =============================================================================
-- STORAGE BUCKET (private evidence images)
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'repair-evidence',
  'repair-evidence',
  false,
  26214400,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
on conflict (id) do nothing;

create policy "Owners read own repair evidence" on storage.objects
  for select using (
    bucket_id = 'repair-evidence'
    and exists (
      select 1 from public.repair_records r
      where r.id::text = (storage.foldername(name))[1]
        and public.can_access_repair(r.id)
    )
  );

create policy "Owners upload own repair evidence" on storage.objects
  for insert with check (
    bucket_id = 'repair-evidence'
    and exists (
      select 1 from public.repair_records r
      where r.id::text = (storage.foldername(name))[1]
        and public.can_access_repair(r.id)
    )
  );

-- =============================================================================
-- REALTIME PUBLICATION
-- =============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'repair_records'
  ) then
    alter publication supabase_realtime add table public.repair_records;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'status_history'
  ) then
    alter publication supabase_realtime add table public.status_history;
  end if;
end $$;
