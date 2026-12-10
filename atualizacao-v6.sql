-- =====================================================================
-- ATUALIZAÇÃO v6 — CONTROLE DE CLIENTES (administrador, interessados e liberações)
-- Rode UMA VEZ no Supabase: SQL Editor > New query > cole tudo > Run.
-- Precisa das v4 e v5 rodadas antes. Pode rodar de novo sem problema.
--
-- O que muda:
--   * Ninguém mais cria uma página de negócio sozinho: precisa de uma LIBERAÇÃO
--     (código que você gera no admin.html). Negócios que já existem não são afetados.
--   * Formulário público "Quero contratar" grava os INTERESSADOS para você.
--   * Você (administrador) vê e controla todos os clientes: plano, vencimento, suspensão.
--
-- DEPOIS DE RODAR, torne-se administrador (troque pelo SEU e-mail de login):
--   insert into public.admins (user_id) select id from auth.users where email = 'SEU-EMAIL@gmail.com' on conflict do nothing;
-- =====================================================================

-- 1. Administradores ----------------------------------------------------
create table if not exists public.admins (
  user_id   uuid primary key references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now()
);
alter table public.admins enable row level security;     -- sem políticas: ninguém lê pela API
revoke all on public.admins from anon, authenticated;

create or replace function public.eh_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
grant execute on function public.eh_admin() to authenticated;

-- 2. Campos de controle do negócio --------------------------------------
alter table public.negocios add column if not exists vencimento date;              -- próximo pagamento
alter table public.negocios add column if not exists obs_admin  text not null default '';
alter table public.negocios add column if not exists liberacao  text;              -- código usado para criar
do $$ begin
  alter table public.negocios add constraint negocios_obs_admin_tam check (length(obs_admin) <= 500) not valid;
exception when duplicate_object then null; end $$;

-- 3. Interessados (formulário "Quero contratar") -----------------------
create table if not exists public.interessados (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null,
  whatsapp   text not null,
  email      text not null default '',
  negocio    text not null default '',
  nicho      text not null default '',
  plano      text not null default '',
  cidade     text not null default '',
  mensagem   text not null default '',
  status     text not null default 'novo' check (status in ('novo','contatado','liberado','cliente','descartado')),
  obs        text not null default '',
  ip_hash    text,
  criado_em  timestamptz not null default now(),
  check (length(nome) between 2 and 80 and whatsapp ~ '^[0-9]{10,15}$' and length(email) <= 120 and length(negocio) <= 80
         and length(nicho) <= 30 and length(plano) <= 30 and length(cidade) <= 60 and length(mensagem) <= 500 and length(obs) <= 500)
);
create index if not exists interessados_data on public.interessados (criado_em desc);
alter table public.interessados enable row level security;
drop policy if exists interessados_admin on public.interessados;
create policy interessados_admin on public.interessados for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());
revoke all on public.interessados from anon;

create or replace function public.registrar_interesse(
  p_nome text, p_whatsapp text, p_negocio text default '', p_nicho text default '', p_plano text default '',
  p_cidade text default '', p_mensagem text default '', p_email text default '')
returns json language plpgsql volatile security definer set search_path = public as $$
declare
  v_nome text := btrim(coalesce(p_nome, ''));
  v_fone text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_ip text := nullif(btrim(split_part(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ''), ',', 1)), '');
  v_hash text; v_id uuid;
begin
  if length(v_nome) < 2 or length(v_nome) > 80 then raise exception 'NOME_INVALIDO' using hint = 'Informe seu nome.'; end if;
  if length(v_fone) < 10 or length(v_fone) > 13 then raise exception 'WHATSAPP_INVALIDO' using hint = 'Informe um WhatsApp válido com DDD.'; end if;
  if length(v_fone) <= 11 then v_fone := '55' || v_fone; end if;
  if v_email <> '' and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'EMAIL_INVALIDO' using hint = 'Confira o e-mail.'; end if;
  if (select count(*) from public.interessados where criado_em > now() - interval '1 hour') >= 60 then
    raise exception 'MUITAS_TENTATIVAS' using hint = 'Muitos pedidos agora. Tente de novo mais tarde ou chame no WhatsApp.';
  end if;
  if v_ip is not null then
    v_hash := encode(sha256(convert_to(v_ip || 'interesse', 'UTF8')), 'hex');
    if (select count(*) from public.interessados where ip_hash = v_hash and criado_em > now() - interval '1 hour') >= 3 then
      raise exception 'MUITAS_TENTATIVAS' using hint = 'Já recebemos seu contato. Em breve falamos com você.';
    end if;
  end if;
  insert into public.interessados (nome, whatsapp, email, negocio, nicho, plano, cidade, mensagem, ip_hash)
  values (v_nome, v_fone, left(v_email, 120), left(btrim(coalesce(p_negocio, '')), 80), left(btrim(coalesce(p_nicho, '')), 30),
          left(btrim(coalesce(p_plano, '')), 30), left(btrim(coalesce(p_cidade, '')), 60), left(btrim(coalesce(p_mensagem, '')), 500), v_hash)
  returning id into v_id;
  return json_build_object('id', v_id);
end $$;
revoke execute on function public.registrar_interesse(text, text, text, text, text, text, text, text) from public;
grant  execute on function public.registrar_interesse(text, text, text, text, text, text, text, text) to anon, authenticated;

-- 4. Liberações (código para o cliente criar a página dele) -------------
create table if not exists public.liberacoes (
  codigo          text primary key,
  email           text not null default '',          -- vazio = qualquer e-mail pode usar
  nicho           text not null default '',
  plano           text not null default 'equipe' check (plano in ('essencial','equipe','ilimitado')),
  vencimento      date,
  interessado_id  uuid references public.interessados(id) on delete set null,
  obs             text not null default '',
  expira_em       timestamptz not null default now() + interval '30 days',
  usado_em        timestamptz,
  usado_por       uuid,
  negocio_id      uuid,
  criado_em       timestamptz not null default now(),
  check (length(email) <= 120 and length(nicho) <= 30 and length(obs) <= 300)
);
alter table public.liberacoes enable row level security;
drop policy if exists liberacoes_admin on public.liberacoes;
create policy liberacoes_admin on public.liberacoes for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());
revoke all on public.liberacoes from anon;

-- O cliente que abre o link vê só se o código vale e para qual nicho (não vê e-mail nem plano de outros)
create or replace function public.ver_liberacao(p_codigo text)
returns json language sql stable security definer set search_path = public as $$
  select case when l.codigo is null then json_build_object('valida', false)
              else json_build_object('valida', l.usado_em is null and l.expira_em > now(), 'usada', l.usado_em is not null,
                                     'nicho', l.nicho, 'com_email', l.email <> '') end
  from (select 1) x left join public.liberacoes l on l.codigo = upper(btrim(coalesce(p_codigo, '')));
$$;
grant execute on function public.ver_liberacao(text) to anon, authenticated;

-- 5. Regras do negócio: criar só com liberação; plano/vencimento só o admin muda
create or replace function public._proteger_negocio()
returns trigger language plpgsql security definer set search_path = public as $$
declare l public.liberacoes; v_email text;
begin
  if auth.uid() is null then return new; end if;              -- SQL Editor / service role: livre
  if public.eh_admin() then return new; end if;               -- administrador: livre
  if tg_op = 'INSERT' then
    new.suspenso := false; new.obs_admin := '';
    select * into l from public.liberacoes where codigo = upper(btrim(coalesce(new.liberacao, ''))) for update;
    if not found then
      raise exception 'SEM_LIBERACAO' using hint = 'Para criar sua página você precisa de um código de liberação. Fale com a gente pelo WhatsApp.';
    end if;
    if l.usado_em is not null then raise exception 'LIBERACAO_USADA' using hint = 'Este código já foi usado. Peça um novo.'; end if;
    if l.expira_em <= now() then raise exception 'LIBERACAO_VENCIDA' using hint = 'Este código venceu. Peça um novo.'; end if;
    select lower(email) into v_email from auth.users where id = auth.uid();
    if l.email <> '' and lower(l.email) is distinct from v_email then
      raise exception 'LIBERACAO_OUTRO_EMAIL' using hint = 'Este código foi liberado para outro e-mail. Entre com o e-mail que você informou.';
    end if;
    new.liberacao := l.codigo; new.plano := l.plano; new.vencimento := l.vencimento;
    update public.liberacoes set usado_em = now(), usado_por = auth.uid(), negocio_id = new.id where codigo = l.codigo;
    if l.interessado_id is not null then update public.interessados set status = 'cliente' where id = l.interessado_id; end if;
  elsif new.plano is distinct from old.plano or new.suspenso is distinct from old.suspenso
        or new.vencimento is distinct from old.vencimento or new.obs_admin is distinct from old.obs_admin
        or new.liberacao is distinct from old.liberacao then
    raise exception 'SOMENTE_FORNECEDOR' using hint = 'Plano, vencimento e suspensão só podem ser alterados pelo suporte.';
  end if;
  return new;
end $$;
drop trigger if exists proteger_negocio on public.negocios;
create trigger proteger_negocio before insert or update on public.negocios
  for each row execute function public._proteger_negocio();

-- 6. Administrador lê e altera todos os negócios (pelo admin.html) -------
drop policy if exists negocios_admin_ler on public.negocios;
create policy negocios_admin_ler on public.negocios for select to authenticated using (public.eh_admin());
drop policy if exists negocios_admin_alterar on public.negocios;
create policy negocios_admin_alterar on public.negocios for update to authenticated
  using (public.eh_admin()) with check (public.eh_admin());

-- Lista de clientes com o e-mail de login do dono e o movimento dos últimos 30 dias
create or replace function public.admin_clientes()
returns table (id uuid, slug text, nome text, nicho text, whatsapp text, cidade text, ativo boolean, suspenso boolean,
               plano text, vencimento date, obs_admin text, criado_em timestamptz, email text, ultimo_login timestamptz,
               movimento_30d bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.eh_admin() then raise exception 'SOMENTE_ADMIN'; end if;
  return query
    select n.id, n.slug, n.nome, n.nicho, n.whatsapp, n.cidade, n.ativo, n.suspenso, n.plano, n.vencimento, n.obs_admin, n.criado_em,
           u.email::text, u.last_sign_in_at,
           (select count(*) from public.agendamentos a where a.negocio_id = n.id and a.criado_em > now() - interval '30 days')
         + (select count(*) from public.pedidos p where p.negocio_id = n.id and p.criado_em > now() - interval '30 days')
    from public.negocios n left join auth.users u on u.id = n.owner_id
    order by n.criado_em desc;
end $$;
revoke execute on function public.admin_clientes() from public, anon;
grant  execute on function public.admin_clientes() to authenticated;
