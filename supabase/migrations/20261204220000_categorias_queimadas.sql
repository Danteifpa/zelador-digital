-- =============================================================================
-- Rua Viva — Categorias de queimada, incêndio em vegetação e terreno seco
-- =============================================================================
-- Aplique ANTES de publicar o app com as novas categorias: sem isso o banco
-- recusa os registros. Os três tipos vão para o órgão de meio ambiente.
-- Roda numa transação e pode ser aplicada mais de uma vez.
-- =============================================================================

begin;

alter table public.ocorrencias drop constraint if exists ocorrencias_categoria_valida;
alter table public.ocorrencias add constraint ocorrencias_categoria_valida
  check (categoria in ('lixo','iluminacao','buraco','esgoto','alagamento','arvore','calcada','sinalizacao','queimada','incendio','terreno_seco','outro'));

create or replace function public.orgao_da_categoria(p_categoria text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_categoria
    when 'iluminacao' then 'iluminacao'
    when 'lixo' then 'limpeza'
    when 'esgoto' then 'saneamento'
    when 'alagamento' then 'saneamento'
    when 'buraco' then 'vias'
    when 'calcada' then 'vias'
    when 'arvore' then 'meio_ambiente'
    when 'queimada' then 'meio_ambiente'
    when 'incendio' then 'meio_ambiente'
    when 'terreno_seco' then 'meio_ambiente'
    when 'sinalizacao' then 'transito'
    else 'triagem'
  end;
$$;

commit;
