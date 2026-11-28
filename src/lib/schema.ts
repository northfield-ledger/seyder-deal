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

`;
