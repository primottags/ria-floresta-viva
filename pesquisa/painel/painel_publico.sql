-- Painel público "O que o Brasil lembra".
-- v2 (09/12/2026): siglas de todos os estados (antes só os 9 da Amazônia; os outros saíam sem nome)
-- e o bloco "perda": quanto as pessoas acham que se perdeu desde a infância x o que o satélite mediu.
-- Devolve só médias de grupos com pelo menos 5 respostas (anonimato k ≥ 5).
-- A página chama: POST /rest/v1/rpc/painel_publico (chave publicável).
create or replace function public.painel_publico()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  with base as (
    select r.ano_nascimento,
           r.cod_ibge_municipio / 100000 as uf_cod,
           r.chute_infancia_pct as chute,
           r.real_infancia_pct as real,
           r.chute_infancia_pct - r.chute_hoje_pct as perda_lembrada,
           r.real_infancia_pct - r.real_hoje_pct as perda_real
    from public.respostas r
    where r.real_infancia_pct is not null
      and r.versao_questionario <> 'teste'
  ),
  rotulada as (
    select *, case
             when ano_nascimento < 1960 then 'Antes de 1960'
             when ano_nascimento < 1970 then '1960–1969'
             when ano_nascimento < 1980 then '1970–1979'
             when ano_nascimento < 1990 then '1980–1989'
             when ano_nascimento < 2000 then '1990–1999'
             else '2000 ou depois'
           end as rotulo
    from base
  ),
  perda_ger as (
    select rotulo, min(ano_nascimento) as ordem, count(*) as n,
           round(avg(perda_lembrada), 1) as lembrada,
           round(avg(perda_real), 1) as real,
           round(100.0 * avg((perda_lembrada > perda_real)::int), 0) as pct_mais
    from rotulada where perda_lembrada is not null group by 1
  ),
  ger as (
    select case
             when ano_nascimento < 1960 then 'Antes de 1960'
             when ano_nascimento < 1970 then '1960–1969'
             when ano_nascimento < 1980 then '1970–1979'
             when ano_nascimento < 1990 then '1980–1989'
             when ano_nascimento < 2000 then '1990–1999'
             else '2000 ou depois'
           end as rotulo,
           min(ano_nascimento) as ordem,
           count(*) as n,
           round(avg(chute), 1) as chute,
           round(avg(real), 1) as real,
           round(avg(chute - real), 1) as diferenca
    from base group by 1
  ),
  com_uf as (
    select b.*, case uf_cod when 11 then 'RO' when 12 then 'AC' when 13 then 'AM' when 14 then 'RR'
                       when 15 then 'PA' when 16 then 'AP' when 17 then 'TO' when 21 then 'MA'
                       when 22 then 'PI' when 23 then 'CE' when 24 then 'RN' when 25 then 'PB'
                       when 26 then 'PE' when 27 then 'AL' when 28 then 'SE' when 29 then 'BA'
                       when 31 then 'MG' when 32 then 'ES' when 33 then 'RJ' when 35 then 'SP'
                       when 41 then 'PR' when 42 then 'SC' when 43 then 'RS' when 50 then 'MS'
                       when 51 then 'MT' when 52 then 'GO' when 53 then 'DF' end as uf from base b
  ),
  -- estados com menos de 5 respostas entram juntos em "Outros estados"
  grande as (select uf from com_uf group by uf having count(*) >= 5),
  est as (
    select case when uf in (select uf from grande) then uf else 'Outros' end as uf,
           count(*) as n,
           round(avg(chute), 1) as chute,
           round(avg(real), 1) as real,
           round(avg(chute - real), 1) as diferenca
    from com_uf group by 1
  )
  select json_build_object(
    'minimo', 5,
    'total', (select count(*) from base),
    'geracoes', coalesce((select json_agg(json_build_object('rotulo', rotulo, 'n', n, 'chute', chute, 'real', real, 'diferenca', diferenca) order by ordem) from ger where n >= 5), '[]'::json),
    'perda', (select json_build_object(
                'n', count(*),
                'lembrada', round(avg(perda_lembrada), 1),
                'real', round(avg(perda_real), 1),
                'pct_mais', round(100.0 * avg((perda_lembrada > perda_real)::int), 0),
                'geracoes', coalesce((select json_agg(json_build_object('rotulo', rotulo, 'n', n, 'lembrada', lembrada, 'real', real, 'pct_mais', pct_mais) order by ordem) from perda_ger where n >= 5), '[]'::json))
              from rotulada where perda_lembrada is not null having count(*) >= 5),
    'estados', coalesce((select json_agg(json_build_object('uf', uf, 'n', n, 'chute', chute, 'real', real, 'diferenca', diferenca) order by (uf = 'Outros'), n desc) from est where n >= 5), '[]'::json),
    'atualizado', (now() at time zone 'America/Sao_Paulo')
  );
$$;

revoke all on function public.painel_publico() from public;
grant execute on function public.painel_publico() to anon, authenticated;
