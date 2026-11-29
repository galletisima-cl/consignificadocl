-- Tarjetas NFC fabricadas (solo estas se pueden registrar).
-- Ejecutar una vez en Supabase → SQL Editor.
-- Estados: fabricada (recién creada, no sirve todavía) → activa (vendida: ya se puede registrar)
--          → registrada (ya tiene regalo). anulada = perdida o dada de baja.

create table if not exists public.amor_tarjetas (
  codigo         text primary key,                 -- el mismo código del link /amor/?r=codigo
  lote           text not null default '',         -- nombre de la tanda (ej. "Lote 1 - llaveros dic 2026")
  estado         text not null default 'fabricada'
                 check (estado in ('fabricada','activa','registrada','anulada')),
  nota           text not null default '',         -- opcional: a quién se vendió, pedido, etc.
  created_at     timestamptz not null default now(),
  activada_at    timestamptz,
  registrada_at  timestamptz
);

create index if not exists amor_tarjetas_lote on public.amor_tarjetas (lote, created_at);

-- Sin políticas: solo la clave de servicio (en Vercel) lee y escribe.
alter table public.amor_tarjetas enable row level security;
