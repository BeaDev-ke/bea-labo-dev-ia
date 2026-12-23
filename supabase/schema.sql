-- ============================================================================
-- ANDREA — Schéma Supabase sécurisé (profils, quotas, cache, accompagnements)
-- Emplacement dans le dépôt GitHub : supabase/schema.sql
-- À exécuter dans le SQL Editor de Supabase.
-- ============================================================================

-- 1. TABLE PROFILS
create table if not exists public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  personnalisation jsonb not null default '{}'::jsonb,
  statut text not null default 'gratuit' check (statut in ('gratuit', 'pro', 'ultra')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. TABLE QUOTAS
create table if not exists public.quotas (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null default current_date,
  nombre_requetes integer not null default 0 check (nombre_requetes >= 0),
  niveau_interne text,
  updated_at timestamptz not null default now(),
  constraint quotas_user_date_unique unique (user_id, date)
);

create index if not exists idx_quotas_user_date on public.quotas (user_id, date);

-- 3. TABLE CACHE_REPONSES (verrouillée aux clients, gérée côté relais)
create table if not exists public.cache_reponses (
  empreinte text primary key check (char_length(empreinte) = 64),
  reponse text not null,
  date timestamptz not null default now()
);

create index if not exists idx_cache_reponses_date on public.cache_reponses (date);

-- 4. TABLE ACCOMPAGNEMENTS
-- Stocke le but en cours, l'interface animée générée, les actions validées,
-- la série de jours consécutifs et l'historique d'adaptation propre à chaque client.
create table if not exists public.accompagnements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  but_en_cours text not null check (char_length(but_en_cours) between 2 and 600),
  interface_generee jsonb not null default '{}'::jsonb,
  actions_validees jsonb not null default '[]'::jsonb,
  serie_jours integer not null default 0 check (serie_jours >= 0),
  derniere_validation date,
  historique_adaptation jsonb not null default '[]'::jsonb,
  actif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_accompagnements_user_actif on public.accompagnements (user_id, actif, updated_at desc);

-- ============================================================================
-- TRIGGERS DE PROTECTION & INTÉGRITÉ
-- ============================================================================

create or replace function public.maj_timestamp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profils_updated_at on public.profils;
create trigger trg_profils_updated_at
  before update on public.profils
  for each row execute function public.maj_timestamp();

drop trigger if exists trg_accompagnements_updated_at on public.accompagnements;
create trigger trg_accompagnements_updated_at
  before update on public.accompagnements
  for each row execute function public.maj_timestamp();

-- Empêche un client de s'auto-promouvoir (gratuit -> pro/ultra) ou d'altérer son email/id.
create or replace function public.proteger_champs_profil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_user <> 'service_role' and coalesce(auth.role(), '') <> 'service_role' then
    new.id := old.id;
    new.email := old.email;
    new.statut := old.statut;
    new.created_at := old.created_at;
    if pg_column_size(new.personnalisation) > 8192 then
      raise exception 'Objet personnalisation trop volumineux';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profils_protection on public.profils;
create trigger trg_profils_protection
  before update on public.profils
  for each row execute function public.proteger_champs_profil();

-- Empêche un client de falsifier sa série de jours ou de gonfler ses JSONB.
create or replace function public.proteger_accompagnement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_user <> 'service_role'
     and coalesce(auth.role(), '') <> 'service_role'
     and coalesce(current_setting('andrea.allow_streak_update', true), '') <> 'true' then
    if tg_op = 'UPDATE' then
      new.id := old.id;
      new.user_id := old.user_id;
      new.serie_jours := old.serie_jours;
      new.derniere_validation := old.derniere_validation;
      new.created_at := old.created_at;
    else
      new.serie_jours := 0;
      new.derniere_validation := null;
    end if;
  end if;

  if pg_column_size(new.interface_generee) > 32768
     or pg_column_size(new.actions_validees) > 32768
     or pg_column_size(new.historique_adaptation) > 32768 then
    raise exception 'Données d’accompagnement trop volumineuses';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_accompagnements_protection on public.accompagnements;
create trigger trg_accompagnements_protection
  before insert or update on public.accompagnements
  for each row execute function public.proteger_accompagnement();

-- Création automatique de la ligne profil à l'inscription avec statut 'gratuit' forcé.
create or replace function public.creer_profil_nouvel_utilisateur()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profils (id, email, personnalisation, statut)
  values (
    new.id,
    coalesce(lower(new.email), new.id::text || '@invalid.local'),
    '{}'::jsonb,
    'gratuit'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.creer_profil_nouvel_utilisateur();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) & PRIVILÈGES MINIMAUX
-- ============================================================================

alter table public.profils enable row level security;
alter table public.quotas enable row level security;
alter table public.cache_reponses enable row level security;
alter table public.accompagnements enable row level security;

revoke all on public.profils from anon, authenticated;
revoke all on public.quotas from anon, authenticated;
revoke all on public.cache_reponses from anon, authenticated;
revoke all on public.accompagnements from anon, authenticated;

-- PROFILS
grant select (id, email, personnalisation, statut, created_at, updated_at) on public.profils to authenticated;
grant insert (id, email, personnalisation) on public.profils to authenticated;
grant update (personnalisation) on public.profils to authenticated;

drop policy if exists "profils_select_propre" on public.profils;
create policy "profils_select_propre"
  on public.profils for select to authenticated
  using (auth.uid() = id);

drop policy if exists "profils_insert_propre_gratuit" on public.profils;
create policy "profils_insert_propre_gratuit"
  on public.profils for insert to authenticated
  with check (auth.uid() = id and statut = 'gratuit');

drop policy if exists "profils_update_propre_personnalisation" on public.profils;
create policy "profils_update_propre_personnalisation"
  on public.profils for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- QUOTAS (lecture de son compteur uniquement, sans exposer niveau_interne)
grant select (id, user_id, date, nombre_requetes, updated_at) on public.quotas to authenticated;

drop policy if exists "quotas_select_propre" on public.quotas;
create policy "quotas_select_propre"
  on public.quotas for select to authenticated
  using (auth.uid() = user_id);

-- CACHE_REPONSES : aucune policy client (100% privé au relais service_role)

-- ACCOMPAGNEMENTS : un client accède uniquement à ses propres accompagnements
grant select, insert, delete on public.accompagnements to authenticated;
grant update (but_en_cours, interface_generee, actions_validees, historique_adaptation, actif) on public.accompagnements to authenticated;

drop policy if exists "accompagnements_select_propre" on public.accompagnements;
create policy "accompagnements_select_propre"
  on public.accompagnements for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "accompagnements_insert_propre" on public.accompagnements;
create policy "accompagnements_insert_propre"
  on public.accompagnements for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "accompagnements_update_propre" on public.accompagnements;
create policy "accompagnements_update_propre"
  on public.accompagnements for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "accompagnements_delete_propre" on public.accompagnements;
create policy "accompagnements_delete_propre"
  on public.accompagnements for delete to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- FONCTIONS ATOMIQUES (anti-abus & calcul fiable côté base)
-- ============================================================================

-- Incrémentation atomique de quota (service_role uniquement)
create or replace function public.incrementer_quota(
  p_user_id uuid,
  p_date date,
  p_limite integer,
  p_niveau text
)
returns table (
  autorise boolean,
  nombre_requetes integer,
  limite integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into public.quotas (user_id, date, nombre_requetes, niveau_interne, updated_at)
  values (p_user_id, p_date, 0, left(coalesce(p_niveau, ''), 80), now())
  on conflict (user_id, date) do nothing;

  update public.quotas
  set
    nombre_requetes = public.quotas.nombre_requetes + 1,
    niveau_interne = left(coalesce(p_niveau, public.quotas.niveau_interne), 80),
    updated_at = now()
  where user_id = p_user_id
    and date = p_date
    and public.quotas.nombre_requetes < p_limite
  returning public.quotas.nombre_requetes into v_count;

  if v_count is not null then
    return query select true, v_count, p_limite;
  else
    select public.quotas.nombre_requetes into v_count
    from public.quotas
    where user_id = p_user_id and date = p_date;
    return query select false, coalesce(v_count, p_limite), p_limite;
  end if;
end;
$$;

revoke execute on function public.incrementer_quota(uuid, date, integer, text) from public, anon, authenticated;
grant execute on function public.incrementer_quota(uuid, date, integer, text) to service_role;

-- Validation sécurisée d'une action d'accompagnement + calcul serveur de la série de jours
create or replace function public.valider_action_accompagnement(
  p_accompagnement_id uuid,
  p_action_id text,
  p_label text
)
returns table (
  serie_jours integer,
  derniere_validation date
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.accompagnements%rowtype;
  v_today date := current_date;
  v_new_streak integer;
  v_entry jsonb;
  v_hist jsonb;
begin
  select * into v_row
  from public.accompagnements
  where id = p_accompagnement_id
    and user_id = auth.uid()
  for update;

  if not found then
    raise exception 'Accompagnement introuvable';
  end if;

  if v_row.derniere_validation = v_today then
    v_new_streak := greatest(1, v_row.serie_jours);
  elsif v_row.derniere_validation = (v_today - 1) then
    v_new_streak := v_row.serie_jours + 1;
  else
    v_new_streak := 1;
  end if;

  v_entry := jsonb_build_object(
    'id', left(coalesce(p_action_id, ''), 80),
    'label', left(coalesce(p_label, ''), 180),
    'date', v_today,
    'reussie', true
  );

  v_hist := jsonb_build_object(
    'date', now(),
    'evenement', 'action_validee',
    'action', left(coalesce(p_label, ''), 120),
    'serie', v_new_streak
  );

  perform set_config('andrea.allow_streak_update', 'true', true);

  update public.accompagnements
  set
    actions_validees = coalesce(actions_validees, '[]'::jsonb) || jsonb_build_array(v_entry),
    historique_adaptation = coalesce(historique_adaptation, '[]'::jsonb) || jsonb_build_array(v_hist),
    serie_jours = v_new_streak,
    derniere_validation = v_today,
    updated_at = now()
  where id = p_accompagnement_id;

  return query select v_new_streak, v_today;
end;
$$;

revoke execute on function public.valider_action_accompagnement(uuid, text, text) from public, anon;
grant execute on function public.valider_action_accompagnement(uuid, text, text) to authenticated;

-- ============================================================================
-- 5. AJOUT ADDITIF — QUOTAS DE RECHERCHE INTERNE GRATUITE
-- Conserve intégralement les tables existantes et l'authentification.
-- Le cache de recherche réutilise public.cache_reponses (avec empreinte
-- distincte et vérification d'âge côté relais).
-- ============================================================================

create table if not exists public.quotas_recherche (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null default current_date,
  nombre_recherches integer not null default 0 check (nombre_recherches >= 0),
  updated_at timestamptz not null default now(),
  constraint quotas_recherche_user_date_unique unique (user_id, date)
);

create index if not exists idx_quotas_recherche_user_date
  on public.quotas_recherche (user_id, date);

alter table public.quotas_recherche enable row level security;
revoke all on public.quotas_recherche from anon, authenticated;

grant select (id, user_id, date, nombre_recherches, updated_at)
  on public.quotas_recherche to authenticated;

drop policy if exists "quotas_recherche_select_propre" on public.quotas_recherche;
create policy "quotas_recherche_select_propre"
  on public.quotas_recherche for select to authenticated
  using (auth.uid() = user_id);

-- Incrémentation atomique du compteur de recherche journalier (service_role uniquement)
create or replace function public.incrementer_quota_recherche(
  p_user_id uuid,
  p_date date,
  p_limite integer
)
returns table (
  autorise boolean,
  nombre_recherches integer,
  limite integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into public.quotas_recherche (user_id, date, nombre_recherches, updated_at)
  values (p_user_id, p_date, 0, now())
  on conflict (user_id, date) do nothing;

  update public.quotas_recherche
  set
    nombre_recherches = public.quotas_recherche.nombre_recherches + 1,
    updated_at = now()
  where user_id = p_user_id
    and date = p_date
    and public.quotas_recherche.nombre_recherches < p_limite
  returning public.quotas_recherche.nombre_recherches into v_count;

  if v_count is not null then
    return query select true, v_count, p_limite;
  else
    select public.quotas_recherche.nombre_recherches into v_count
    from public.quotas_recherche
    where user_id = p_user_id and date = p_date;
    return query select false, coalesce(v_count, p_limite), p_limite;
  end if;
end;
$$;

revoke execute on function public.incrementer_quota_recherche(uuid, date, integer) from public, anon, authenticated;
grant execute on function public.incrementer_quota_recherche(uuid, date, integer) to service_role;
