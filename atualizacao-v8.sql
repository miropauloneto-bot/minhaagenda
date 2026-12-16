-- =====================================================================
-- ATUALIZAÇÃO v8 — AGENDA EM GRADE (arrastar para remarcar)
-- Rode UMA VEZ no Supabase: SQL Editor > New query > cole tudo > Run.
-- Só acrescenta uma função. Não apaga nada e pode rodar de novo.
--
-- O que muda:
--   * O dono pode remarcar um agendamento arrastando o card na agenda em grade
--     (outro horário e/ou outro profissional). O banco confere conflito com
--     outros agendamentos e com folgas/bloqueios antes de mudar.
--   * Se mudar de profissional, a comissão é recalculada sozinha (gatilho que já existe).
-- =====================================================================

create or replace function public.remarcar_agendamento(p_id uuid, p_profissional uuid, p_inicio timestamptz)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  a public.agendamentos; p public.profissionais; v_fim timestamptz;
begin
  select * into a from public.agendamentos where id = p_id;
  if not found or not public.eh_dono(a.negocio_id) then
    raise exception 'SEM_PERMISSAO' using hint = 'Só o dono do negócio pode remarcar agendamentos.';
  end if;
  if a.status <> 'confirmado' then
    raise exception 'STATUS_INVALIDO' using hint = 'Só dá para remarcar agendamentos confirmados.';
  end if;
  select * into p from public.profissionais where id = p_profissional and negocio_id = a.negocio_id;
  if not found then raise exception 'SEM_PERMISSAO' using hint = 'Profissional não encontrado.'; end if;
  if not p.ativo then raise exception 'PROFISSIONAL_INATIVO' using hint = format('%s está inativo.', p.nome); end if;

  v_fim := p_inicio + (a.fim - a.inicio);

  if exists (select 1 from public.bloqueios b
             where b.negocio_id = a.negocio_id
               and (b.profissional_id is null or b.profissional_id = p.id)
               and tstzrange(b.inicio, b.fim, '[)') && tstzrange(p_inicio, v_fim, '[)')) then
    raise exception 'HORARIO_BLOQUEADO' using hint = format('%s tem folga ou bloqueio nesse horário.', p.nome);
  end if;

  begin
    update public.agendamentos
       set profissional_id = p.id, profissional_nome = p.nome, inicio = p_inicio, fim = v_fim
     where id = p_id;
  exception when exclusion_violation then
    raise exception 'HORARIO_OCUPADO' using hint = format('%s já tem atendimento nesse horário.', p.nome);
  end;
end $$;

revoke all on function public.remarcar_agendamento(uuid, uuid, timestamptz) from public, anon;
grant execute on function public.remarcar_agendamento(uuid, uuid, timestamptz) to authenticated;
