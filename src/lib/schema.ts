// Copie de db/schema.sql, appliquée au démarrage (idempotente).
export const SCHEMA = `
-- Seyder Deal : schéma Postgres. À exécuter une fois (Supabase SQL editor, psql...).

create table if not exists listings (
  id            bigserial primary key,
  slug          text unique not null,
  origin        text not null check (origin in ('direct', 'partner')),
  source_id     text,            -- identifiant de la plateforme partenaire (src/lib/sources.ts)
  external_id   text,            -- identifiant de l'annonce chez le partenaire
  source_url    text,            -- lien sortant vers l'annonce d'origine
  title         text not null,
  summary       text not null,   -- extrait court (300 caractères max pour les annonces partenaires)
  description   text,            -- annonces directes uniquement
  lang          text not null,
  country       char(2) not null,
  region        text,
  sector        text not null,
  price_eur     integer check (price_eur is null or price_eur <= 5000000),
  revenue_eur   integer,
  ebitda_eur    integer,
  employees     integer,
  founded       integer,
  reason        text,
  contact_name  text,
  contact_email text,            -- jamais affiché publiquement
  status        text not null default 'pending' check (status in ('pending', 'published', 'rejected', 'sold')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (source_id, external_id)
);

create index if not exists listings_pub_idx on listings (status, created_at desc);
create index if not exists listings_country_idx on listings (country) where status = 'published';
create index if not exists listings_sector_idx on listings (sector) where status = 'published';

create table if not exists inquiries (
  id         bigserial primary key,
  listing_id bigint not null references listings(id) on delete cascade,
  name       text not null,
  email      text not null,
  message    text not null,
  created_at timestamptz not null default now()
);

-- Cessions conclues publiées au BODACC (open data DILA, Licence Ouverte 2.0). Aucun nom de personne stocké.
create table if not exists bodacc_sales (
  id         text primary key,
  pub_date   date not null,
  dept       text,
  dept_name  text,
  region     text,
  city       text,
  postcode   text,
  activity   text,
  sector     text not null default 'other',
  price_eur  bigint,
  siren      text,            -- sert au dédoublonnage, jamais affiché
  url        text,
  created_at timestamptz not null default now()
);
create index if not exists bodacc_dept_idx on bodacc_sales (dept, pub_date desc);
create index if not exists bodacc_date_idx on bodacc_sales (pub_date desc);

create table if not exists kv (
  k          text primary key,
  v          text not null,
  updated_at timestamptz not null default now()
);

-- Procédures collectives publiées au BODACC (personnes morales uniquement, une ligne par SIREN).
create table if not exists bodacc_proc (
  siren      text primary key,
  notice_id  text,
  pub_date   date not null,
  kind       text not null,    -- rj (redressement), sv (sauvegarde), lj (liquidation)
  nature     text,             -- libellé officiel du jugement
  name       text not null,
  dept       text,
  dept_name  text,
  city       text,
  postcode   text,
  tribunal   text,
  sector     text not null default 'other',
  naf        text,
  staff      text,
  enriched   boolean not null default false,
  url        text,
  created_at timestamptz not null default now()
);
create index if not exists bodacc_proc_dept_idx on bodacc_proc (dept, pub_date desc);
create index if not exists bodacc_proc_todo_idx on bodacc_proc (enriched) where not enriched;

create table if not exists bodacc_proc_closed (
  siren       text primary key,
  closed_date date not null
);

-- Comptes publiés (CA, résultat net) et version d'enrichissement des sociétés en procédure.
alter table bodacc_proc add column if not exists fin jsonb;
alter table bodacc_proc add column if not exists v integer not null default 0;
create index if not exists bodacc_proc_v_idx on bodacc_proc (v) where v < 2;
create index if not exists bodacc_proc_sector_idx on bodacc_proc (sector, pub_date desc);

-- Alertes e-mail gratuites par secteur et département (double consentement).
-- Sociétés retirées à la demande (RGPD, droit d'opposition) : jamais réimportées.
create table if not exists proc_optout (
  siren      text primary key,
  created_at timestamptz not null default now()
);

create table if not exists proc_alerts (
  id         bigserial primary key,
  email      text not null,
  sector     text,
  dept       text,
  locale     text not null,
  token      text unique not null,
  confirmed  boolean not null default false,
  last_sent  timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create unique index if not exists proc_alerts_uniq on proc_alerts (email, coalesce(sector, ''), coalesce(dept, ''));

-- Autres pays de l'UE (registres ouverts) : même table, clé préfixée par le pays, date d'avis facultative.
alter table bodacc_proc add column if not exists country text not null default 'FR';
alter table bodacc_proc alter column pub_date drop not null;
create index if not exists bodacc_proc_country_idx on bodacc_proc (country);


-- Nature de l'annonce : cession, recherche d'investisseurs ou de partenaire.
alter table listings add column if not exists kind text not null default 'sale';

-- Comptes utilisateurs : mot de passe haché (scrypt), sessions en base, annonces rattachées, compteur de vues.
create table if not exists users (
  id         bigserial primary key,
  email      text unique not null,
  name       text not null,
  pass_hash  text not null,
  is_admin   boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists sessions (
  token_hash text primary key,
  user_id    bigint not null references users(id) on delete cascade,
  expires_at timestamptz not null
);
alter table listings add column if not exists user_id bigint references users(id) on delete set null;
alter table listings add column if not exists views integer not null default 0;
create index if not exists listings_user_idx on listings (user_id);

-- Favoris et dossiers de suivi : annonces et sociétés en procédure suivies par un compte, avec étape et note privée.
create table if not exists favorites (
  user_id    bigint not null references users(id) on delete cascade,
  kind       text not null check (kind in ('listing', 'company')),
  ref        text not null,
  stage      text not null default 'watch',
  note       text,
  created_at timestamptz not null default now(),
  primary key (user_id, kind, ref)
);

-- Repérage des PME à transmettre : sociétés dont tous les dirigeants personnes physiques ont 60 ans ou plus.
-- Source : API Recherche d'entreprises (Sirene, RNE), Licence Ouverte. Aucun nom de personne n'est stocké.
create table if not exists succession (
  siren      text primary key,
  name       text not null,
  naf        text,
  sector     text not null default 'other',
  dept       text,
  city       text,
  staff      text,
  ca         bigint,
  rn         bigint,
  fin_year   integer,
  age_min    integer not null,
  n_dir      integer not null,
  updated_at timestamptz not null default now()
);
create index if not exists succession_dept_idx on succession (dept);
create index if not exists succession_sector_idx on succession (sector);

-- Espace de travail d'un dossier suivi : offre de reprise, prévisionnel et pièces (JSON, privé au compte).
alter table favorites add column if not exists data jsonb;
`;
