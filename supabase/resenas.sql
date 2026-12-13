-- Reseñas que se muestran en la portada de consignificado.cl.
-- Ejecutar una vez en Supabase → SQL Editor. Se administran en /panelprincipal → Reseñas.
-- origen: 'panel' = cargada por el administrador; 'cliente' = escrita por un cliente (queda oculta hasta aprobarla).

create table if not exists public.amor_resenas (
  id          bigint generated always as identity primary key,
  nombre      text not null,
  ocasion     text not null default '',
  texto       text not null,
  estrellas   smallint not null default 5 check (estrellas between 1 and 5),
  visible     boolean not null default true,
  orden       integer not null default 0,
  origen      text not null default 'panel' check (origen in ('panel','cliente')),
  created_at  timestamptz not null default now()
);

create index if not exists amor_resenas_portada on public.amor_resenas (visible, orden, created_at desc);

-- Sin políticas: solo la clave de servicio (en Vercel) lee y escribe.
alter table public.amor_resenas enable row level security;
