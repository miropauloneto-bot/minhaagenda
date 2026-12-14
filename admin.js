/* =====================================================================
   ADMIN.JS — painel do dono do sistema (você).
   Interessados (formulário "Quero contratar"), clientes (plano, vencimento,
   suspensão) e liberações (códigos para o cliente criar a página dele).
   Só funciona para quem está na tabela "admins" (veja atualizacao-v6.sql).
   ===================================================================== */
(() => {
  'use strict';
  const { $, $$, esc, icons, mascaraFone, waLink, msgErro, toast, isoDate, parseISO } = U;
  const sb = U.sb();
  const PLANOS = { essencial: 'Solo', equipe: 'Equipe', ilimitado: 'Completo' };   /* nomes do site de vendas → plano do sistema */
  const ST_INT = { novo: ['Novo', 'bg-brand text-brand-contrast'], contatado: ['Contatado', 'bg-accent text-ink'], liberado: ['Liberado', 'bg-warn/15 text-warn'], cliente: ['Virou cliente', 'bg-ok/15 text-ok'], descartado: ['Descartado', 'bg-sunken text-muted'] };
  const A = { aba: U.lsGet('admin-aba', 'interessados'), filtro: 'abertos', dados: [] };
  const produto = CONFIG.produto?.nome || 'Lembrou, Marcou';
  const mostrar = (id) => ['v-carregando', 'v-login', 'v-app'].forEach((v) => $(`#${v}`).classList.toggle('hidden', v !== id));
  const hoje = () => isoDate(new Date());
  const somaDias = (iso, n) => isoDate(new Date(parseISO(iso).getTime() + n * 86400000 + 43200000));
  const maisUmMes = (iso) => { const d = parseISO(iso || hoje()); const m = new Date(d.getFullYear(), d.getMonth() + 1, d.getDate()); if (m.getDate() !== d.getDate()) m.setDate(0); return isoDate(m); };
  const dataBR = (iso) => (iso ? iso.split('-').reverse().join('/') : '—');
  const quando = (ts) => (ts ? new Date(ts).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
  const foneBR = (f) => mascaraFone(String(f || '').replace(/^55(?=\d{10,11}$)/, ''));
  const emoji = (n) => (n && (NICHOS[n] || NICHOS_OCULTOS?.[n]) ? nichoPorId(n).emoji : '🏪');
  const rotuloNicho = (n) => (n && (NICHOS[n] || NICHOS_OCULTOS?.[n]) ? nichoPorId(n).rotulo : n || 'Não informado');
  const linkLiberacao = (cod) => new URL(`painel.html?liberacao=${cod}`, location.href).href;
  const linkPagina = (c) => new URL(`${ehPedido(c.nicho) ? 'loja' : 'agendar'}.html?n=${c.slug}`, location.href).href;
  const vazio = (t) => `<div class="card col-span-full p-8 text-center text-muted">${t}</div>`;
  const confirma = (m) => window.confirm(m);

  /* código fácil de ditar: sem 0/O, 1/I/L */
  function novoCodigo() {
    const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', v = new Uint32Array(8);
    crypto.getRandomValues(v);
    return [...v].map((x) => abc[x % abc.length]).join('');
  }

  /* ---------- janela reaproveitada (mesma do painel) ---------- */
  function modal({ titulo, corpo, ok = 'Salvar', aoSalvar, soFechar = false }) {
    const dlg = $('#modal'), form = $('#modal-form'), erro = $('[data-slot="modal-erro"]');
    $('[data-slot="modal-titulo"]').textContent = titulo;
    $('[data-slot="modal-corpo"]').innerHTML = corpo;
    $('[data-slot="modal-ok"]').textContent = ok;
    $('[data-slot="modal-ok"]').classList.toggle('hidden', soFechar);
    $('[data-slot="modal-cancelar"]').textContent = soFechar ? 'Fechar' : 'Cancelar';
    erro.classList.add('hidden');
    icons();
    form.onsubmit = async (e) => {
      if (e.submitter?.value !== 'ok') return;
      e.preventDefault();
      const btn = $('[data-slot="modal-ok"]');
      btn.disabled = true;
      try { await aoSalvar(form); }
      catch (err) { erro.textContent = msgErro(err); erro.classList.remove('hidden'); }
      finally { btn.disabled = false; }
    };
    if (!dlg.open) dlg.showModal();
  }
  const fechar = () => $('#modal').close();

  /* ---------- login ---------- */
  function telaLogin(aviso = '') {
    mostrar('v-login');
    $('#v-login').innerHTML = `
      <div class="grid min-h-screen place-items-center p-4">
        <form id="f-login" class="card elevado grid w-full max-w-sm gap-4 p-6" novalidate>
          <p class="flex items-center gap-2 font-display text-2xl font-bold"><i data-lucide="shield-check" class="h-6 w-6 text-brand"></i>Administração</p>
          ${aviso ? `<p class="rounded-xl bg-brand/10 p-3 text-sm text-brand">${aviso}</p>` : ''}
          <label class="label">E-mail<input name="email" type="email" class="input" autocomplete="email" required></label>
          <label class="label">Senha<input name="senha" type="password" class="input" autocomplete="current-password" required></label>
          <p class="hidden text-sm text-bad" data-slot="erro"></p>
          <button class="btn btn-primary">Entrar</button>
          <a href="index.html" class="text-center text-sm text-muted">← Voltar ao site</a>
        </form>
      </div>`;
    icons();
    $('#f-login').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target, err = $('[data-slot="erro"]'), btn = f.querySelector('button');
      btn.disabled = true; err.classList.add('hidden');
      const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.senha.value });
      btn.disabled = false;
      if (error) { err.textContent = msgErro(error); err.classList.remove('hidden'); return; }
      iniciar();
    };
  }

  async function iniciar() {
    if (!U.configurado()) return telaLogin('Preencha o endereço e a chave do Supabase em config.js.');
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return telaLogin();
    const { data: ok, error } = await sb.rpc('eh_admin');
    if (error) return telaLogin(esc(/eh_admin/.test(error.message || '') ? 'Falta rodar a atualização do banco (atualizacao-v6.sql) no Supabase.' : msgErro(error)));
    if (!ok) {
      await sb.auth.signOut();
      return telaLogin(`A conta <b>${esc(session.user.email)}</b> não é administradora. Rode no Supabase o comando do topo do arquivo <b>atualizacao-v6.sql</b> com o seu e-mail.`);
    }
    mostrar('v-app');
    abrir(A.aba);
  }

  /* ---------- abas ---------- */
  const ABAS = [['interessados', 'Interessados', 'users'], ['clientes', 'Clientes', 'store'], ['liberacoes', 'Liberações', 'ticket']];
  function abrir(aba) {
    A.aba = aba; U.lsSet('admin-aba', aba); A.filtro = aba === 'clientes' ? 'todos' : 'abertos';
    $('[data-slot="abas"]').innerHTML = ABAS.map(([k, r, i]) => `<button type="button" data-aba="${k}" class="btn btn-sm shrink-0 ${k === aba ? 'bg-white text-ink' : 'border border-white/20 text-white/80'}"><i data-lucide="${i}" class="h-4 w-4"></i>${r}</button>`).join('');
    ({ interessados: abaInteressados, clientes: abaClientes, liberacoes: abaLiberacoes })[aba]();
  }
  const cabecalho = (t, s, acoes = '') => `<div class="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h1 class="font-display text-2xl font-bold md:text-3xl">${t}</h1><p class="mt-1 text-sm text-muted">${s}</p></div><div class="flex flex-wrap gap-2">${acoes}</div></div>`;
  const chips = (opcoes) => `<div class="mb-4 flex gap-2 overflow-x-auto no-scrollbar">${opcoes.map(([k, r, n]) => `<button type="button" data-acao="filtro" data-filtro="${k}" class="chip ${A.filtro === k ? 'chip-on' : ''}">${r} (${n})</button>`).join('')}</div>`;
  const carregando = () => { $('#conteudo').innerHTML = '<div class="grid place-items-center py-20"><div class="h-8 w-8 animate-spin rounded-full border-4 border-line border-t-brand"></div></div>'; };

  /* ---------- 1. INTERESSADOS ---------- */
  async function abaInteressados() {
    carregando();
    const { data, error } = await sb.from('interessados').select('*').order('criado_em', { ascending: false }).limit(500);
    if (A.aba !== 'interessados') return;
    if (error) { $('#conteudo').innerHTML = vazio(esc(msgErro(error))); return; }
    A.dados = data;
    const abertos = data.filter((x) => ['novo', 'contatado', 'liberado'].includes(x.status));
    const filtros = { abertos: ['Em andamento', abertos], novo: ['Novos', data.filter((x) => x.status === 'novo')], cliente: ['Viraram clientes', data.filter((x) => x.status === 'cliente')], descartado: ['Descartados', data.filter((x) => x.status === 'descartado')], todos: ['Todos', data] };
    const lista = (filtros[A.filtro] || filtros.abertos)[1];
    $('#conteudo').innerHTML = cabecalho('Interessados', 'Quem preencheu "Quero contratar" no site. Fale pelo WhatsApp e, quando fechar, libere o acesso.',
      `<a href="contratar.html" target="_blank" rel="noopener" class="btn btn-ghost btn-sm"><i data-lucide="external-link" class="h-4 w-4"></i>Ver formulário</a>`) +
      chips(Object.entries(filtros).map(([k, [r, arr]]) => [k, r, arr.length])) +
      `<div class="grid gap-3 md:grid-cols-2">${lista.length ? lista.map(cartaoInteressado).join('') : vazio('Ninguém por aqui ainda. Divulgue o link <b>contratar.html</b> no seu Instagram e no site da Vercel.')}</div>`;
    icons();
  }
  function cartaoInteressado(x) {
    const [rot, cor] = ST_INT[x.status] || ST_INT.novo;
    const msg = `Olá, ${x.nome.split(' ')[0]}! Aqui é do ${produto}. Recebi seu interesse${x.negocio ? ` para o ${x.negocio}` : ''}. Posso te explicar como funciona?`;
    return `<div class="card p-4 ${x.status === 'novo' ? 'border-brand' : ''}">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="truncate font-display text-lg font-bold">${emoji(x.nicho)} ${esc(x.negocio || x.nome)}</p>
          <p class="text-sm text-muted">${esc(x.nome)} · <a class="text-brand underline" href="${waLink(x.whatsapp, msg)}" target="_blank" rel="noopener">${esc(foneBR(x.whatsapp))}</a>${x.email ? ` · ${esc(x.email)}` : ''}</p>
        </div>
        <span class="badge shrink-0 ${cor}">${rot}</span>
      </div>
      <p class="mt-2 text-sm">${esc(rotuloNicho(x.nicho))}${x.plano ? ` · plano <b>${esc(x.plano)}</b>` : ''}${x.cidade ? ` · ${esc(x.cidade)}` : ''}</p>
      ${x.mensagem ? `<p class="mt-2 rounded-xl bg-sunken p-3 text-sm [overflow-wrap:anywhere]">${esc(x.mensagem)}</p>` : ''}
      ${x.obs ? `<p class="mt-2 text-xs text-muted [overflow-wrap:anywhere]">Anotação: ${esc(x.obs)}</p>` : ''}
      <p class="mt-2 text-xs text-muted">Chegou em ${quando(x.criado_em)}</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <a href="${waLink(x.whatsapp, msg)}" target="_blank" rel="noopener" class="btn btn-wa btn-sm" data-acao="marcar-contatado" data-id="${x.id}"><i data-lucide="message-circle" class="h-4 w-4"></i>WhatsApp</a>
        ${x.status !== 'cliente' ? `<button type="button" data-acao="liberar" data-id="${x.id}" class="btn btn-primary btn-sm"><i data-lucide="ticket" class="h-4 w-4"></i>Liberar acesso</button>` : ''}
        <button type="button" data-acao="editar-int" data-id="${x.id}" class="btn btn-ghost btn-sm"><i data-lucide="pencil" class="h-4 w-4"></i>Status e anotação</button>
      </div>
    </div>`;
  }
  function editarInteressado(id) {
    const x = A.dados.find((i) => i.id === id);
    modal({
      titulo: x.nome,
      corpo: `<label class="label">Situação<select name="status" class="input">${Object.entries(ST_INT).map(([k, [r]]) => `<option value="${k}" ${k === x.status ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
        <label class="label">Anotação (só você vê)<textarea name="obs" class="input" rows="3" maxlength="500">${esc(x.obs)}</textarea></label>`,
      async aoSalvar(f) {
        const { error } = await sb.from('interessados').update({ status: f.status.value, obs: f.obs.value.trim() }).eq('id', id);
        if (error) throw error;
        fechar(); toast('Salvo.'); abaInteressados();
      }
    });
  }

  /* ---------- LIBERAÇÃO (gera o código e o link para o cliente criar a página) ---------- */
  function liberar(interessado) {
    const x = interessado || {};
    const planoPadrao = /solo/i.test(x.plano) ? 'essencial' : /complet/i.test(x.plano) ? 'ilimitado' : 'equipe';
    modal({
      titulo: 'Liberar acesso',
      ok: 'Gerar liberação',
      corpo: `${x.nome ? `<p class="rounded-xl bg-sunken p-3 text-sm">Para <b>${esc(x.nome)}</b>${x.negocio ? ` (${esc(x.negocio)})` : ''}.</p>` : ''}
        <label class="label">E-mail do cliente <small>Recomendado: só esse e-mail consegue usar o código. Deixe vazio para qualquer e-mail.</small><input name="email" type="email" class="input" maxlength="120" value="${esc(x.email || '')}" placeholder="cliente@gmail.com"></label>
        <div class="grid gap-4 sm:grid-cols-2">
          <label class="label">Tipo de negócio<select name="nicho" class="input"><option value="">O cliente escolhe</option>${Object.entries(NICHOS).map(([k, n]) => `<option value="${k}" ${k === x.nicho ? 'selected' : ''}>${n.emoji} ${esc(n.rotulo)}</option>`).join('')}</select></label>
          <label class="label">Plano<select name="plano" class="input">${Object.entries(PLANOS).map(([k, r]) => `<option value="${k}" ${k === planoPadrao ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
          <label class="label">Primeiro vencimento<input name="vencimento" type="date" class="input" value="${somaDias(hoje(), 30)}"><small>Quando cobrar a primeira mensalidade.</small></label>
          <label class="label">O código vale por<select name="validade" class="input"><option value="7">7 dias</option><option value="30" selected>30 dias</option><option value="90">90 dias</option></select></label>
        </div>
        <label class="label">Anotação (só você vê)<input name="obs" class="input" maxlength="300" placeholder="Ex.: pagou o 1º mês no Pix"></label>`,
      async aoSalvar(f) {
        const email = f.email.value.trim().toLowerCase();
        if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Confira o e-mail.');
        const codigo = novoCodigo();
        const { error } = await sb.from('liberacoes').insert({
          codigo, email, nicho: f.nicho.value, plano: f.plano.value, vencimento: f.vencimento.value || null, obs: f.obs.value.trim(),
          interessado_id: x.id || null, expira_em: new Date(Date.now() + Number(f.validade.value) * 86400000).toISOString()
        });
        if (error) throw error;
        if (x.id) await sb.from('interessados').update({ status: 'liberado' }).eq('id', x.id);
        mostrarLiberacao({ codigo, email, whatsapp: x.whatsapp, nome: x.nome });
        if (A.aba === 'interessados') abaInteressados(); else if (A.aba === 'liberacoes') abaLiberacoes();
      }
    });
  }
  function textoLiberacao(l) {
    return `Olá${l.nome ? `, ${l.nome.split(' ')[0]}` : ''}! Seu acesso ao ${produto} está liberado. 🎉\n\n1) Abra este link: ${linkLiberacao(l.codigo)}\n2) Toque em "Criar conta"${l.email ? ` usando o e-mail ${l.email}` : ''} e confirme pelo e-mail que você vai receber.\n3) Escolha o tipo de negócio e pronto: sua página é criada na hora.\n\nSeu código: ${l.codigo}`;
  }
  function mostrarLiberacao(l) {
    const link = linkLiberacao(l.codigo), texto = textoLiberacao(l);
    modal({
      titulo: 'Liberação criada',
      soFechar: true,
      corpo: `<div class="rounded-2xl bg-ok/10 p-4 text-center"><p class="text-sm font-semibold text-ok">Código</p><p class="mt-1 font-mono text-3xl font-bold tracking-[.2em]">${esc(l.codigo)}</p></div>
        <label class="label">Link para o cliente<input class="input font-mono text-sm" readonly value="${esc(link)}"></label>
        <div class="flex flex-wrap gap-2">
          ${l.whatsapp ? `<a class="btn btn-wa" target="_blank" rel="noopener" href="${waLink(l.whatsapp, texto)}"><i data-lucide="message-circle" class="h-4 w-4"></i>Enviar no WhatsApp</a>` : `<a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texto)}"><i data-lucide="message-circle" class="h-4 w-4"></i>Enviar no WhatsApp</a>`}
          <button type="button" class="btn btn-ghost" data-copiar="${esc(texto)}"><i data-lucide="copy" class="h-4 w-4"></i>Copiar mensagem</button>
        </div>
        <p class="text-xs text-muted">O código só funciona uma vez${l.email ? ` e só com o e-mail ${esc(l.email)}` : ''}. Quando o cliente criar a página, ele aparece em Clientes.</p>`
    });
  }

  /* ---------- 2. CLIENTES ---------- */
  async function abaClientes() {
    carregando();
    const { data, error } = await sb.rpc('admin_clientes');
    if (A.aba !== 'clientes') return;
    if (error) { $('#conteudo').innerHTML = vazio(esc(msgErro(error))); return; }
    A.dados = data;
    const h = hoje(), em7 = somaDias(h, 7);
    const vencidos = data.filter((c) => c.vencimento && c.vencimento < h && !c.suspenso);
    const vencendo = data.filter((c) => c.vencimento && c.vencimento >= h && c.vencimento <= em7 && !c.suspenso);
    const suspensos = data.filter((c) => c.suspenso);
    const filtros = { todos: ['Todos', data], vencidos: ['Vencidos', vencidos], vencendo: ['Vencem em 7 dias', vencendo], suspensos: ['Suspensos', suspensos] };
    const lista = (filtros[A.filtro] || filtros.todos)[1];
    const porPlano = Object.entries(PLANOS).map(([k, r]) => `${data.filter((c) => c.plano === k && !c.suspenso).length} ${r}`).join(' · ');
    $('#conteudo').innerHTML = cabecalho('Clientes', 'Todos os negócios do sistema. Controle plano, vencimento e suspensão.',
      `<button type="button" data-acao="liberar" class="btn btn-primary btn-sm"><i data-lucide="ticket" class="h-4 w-4"></i>Nova liberação</button>`) + `
      <div class="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div class="card p-4"><p class="text-xs font-semibold text-muted">Clientes</p><p class="mt-1 font-display text-3xl font-bold">${data.length - suspensos.length}</p><p class="text-xs text-muted">${porPlano}</p></div>
        <div class="card p-4"><p class="text-xs font-semibold text-muted">Vencidos</p><p class="mt-1 font-display text-3xl font-bold ${vencidos.length ? 'text-bad' : ''}">${vencidos.length}</p><p class="text-xs text-muted">ainda no ar</p></div>
        <div class="card p-4"><p class="text-xs font-semibold text-muted">Vencem em 7 dias</p><p class="mt-1 font-display text-3xl font-bold ${vencendo.length ? 'text-warn' : ''}">${vencendo.length}</p><p class="text-xs text-muted">hora de cobrar</p></div>
        <div class="card p-4"><p class="text-xs font-semibold text-muted">Suspensos</p><p class="mt-1 font-display text-3xl font-bold">${suspensos.length}</p><p class="text-xs text-muted">página fora do ar</p></div>
      </div>` + chips(Object.entries(filtros).map(([k, [r, arr]]) => [k, r, arr.length])) +
      `<div class="grid gap-3 md:grid-cols-2">${lista.length ? lista.map(cartaoCliente).join('') : vazio('Nenhum cliente neste filtro.')}</div>`;
    icons();
  }
  function cartaoCliente(c) {
    const h = hoje();
    const venc = !c.vencimento ? '<span class="text-muted">sem vencimento</span>'
      : c.vencimento < h ? `<b class="text-bad">venceu ${dataBR(c.vencimento)}</b>`
      : c.vencimento <= somaDias(h, 7) ? `<b class="text-warn">vence ${dataBR(c.vencimento)}</b>` : `vence ${dataBR(c.vencimento)}`;
    const cobranca = `Olá! Aqui é do ${produto}. A mensalidade da página ${c.nome} ${c.vencimento && c.vencimento < h ? 'venceu' : 'vence'} em ${dataBR(c.vencimento)}. Pode pagar pelo Pix quando puder. Obrigado!`;
    return `<div class="card p-4 ${c.suspenso ? 'opacity-70' : ''}">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="truncate font-display text-lg font-bold">${emoji(c.nicho)} ${esc(c.nome)}</p>
          <p class="truncate text-sm text-muted">${esc(c.email || '—')}</p>
        </div>
        <span class="badge shrink-0 ${c.suspenso ? 'bg-bad/10 text-bad' : c.ativo ? 'bg-ok/15 text-ok' : 'bg-sunken text-muted'}">${c.suspenso ? 'Suspenso' : c.ativo ? 'No ar' : 'Pausado pelo dono'}</span>
      </div>
      <p class="mt-2 text-sm">Plano <b>${esc(PLANOS[c.plano] || c.plano)}</b> · ${venc}</p>
      <p class="mt-1 text-xs text-muted">${esc(rotuloNicho(c.nicho))} · ${Number(c.movimento_30d)} ${ehPedido(c.nicho) ? 'pedidos' : 'agendamentos'} em 30 dias · último acesso ${quando(c.ultimo_login)}</p>
      ${c.obs_admin ? `<p class="mt-2 rounded-xl bg-sunken p-2 text-xs [overflow-wrap:anywhere]">${esc(c.obs_admin)}</p>` : ''}
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" data-acao="pago" data-id="${c.id}" class="btn btn-primary btn-sm" title="Soma 1 mês ao vencimento"><i data-lucide="check" class="h-4 w-4"></i>Pagou (+1 mês)</button>
        <button type="button" data-acao="editar-cli" data-id="${c.id}" class="btn btn-ghost btn-sm"><i data-lucide="pencil" class="h-4 w-4"></i>Editar</button>
        <button type="button" data-acao="suspender" data-id="${c.id}" class="btn ${c.suspenso ? 'btn-soft' : 'btn-danger'} btn-sm">${c.suspenso ? 'Reativar' : 'Suspender'}</button>
        <a class="btn btn-ghost btn-sm" href="${waLink(c.whatsapp, c.vencimento ? cobranca : '')}" target="_blank" rel="noopener"><i data-lucide="message-circle" class="h-4 w-4"></i>${c.vencimento ? 'Cobrar' : 'WhatsApp'}</a>
        <a class="btn btn-ghost btn-sm" href="${esc(linkPagina(c))}" target="_blank" rel="noopener"><i data-lucide="external-link" class="h-4 w-4"></i>Página</a>
      </div>
    </div>`;
  }
  async function alterarCliente(id, v, msg) {
    const { error } = await sb.from('negocios').update(v).eq('id', id);
    if (error) return toast(msgErro(error), 'erro');
    toast(msg); abaClientes();
  }
  function editarCliente(id) {
    const c = A.dados.find((x) => x.id === id);
    modal({
      titulo: c.nome,
      corpo: `<div class="grid gap-4 sm:grid-cols-2">
          <label class="label">Plano<select name="plano" class="input">${Object.entries(PLANOS).map(([k, r]) => `<option value="${k}" ${k === c.plano ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
          <label class="label">Vencimento<input name="vencimento" type="date" class="input" value="${c.vencimento || ''}"></label>
        </div>
        <label class="flex items-center gap-3 text-sm font-medium"><input type="checkbox" name="suspenso" class="h-5 w-5" ${c.suspenso ? 'checked' : ''}>Suspenso (página fora do ar e painel bloqueado)</label>
        <label class="label">Anotação (só você vê)<textarea name="obs" class="input" rows="3" maxlength="500">${esc(c.obs_admin)}</textarea></label>
        <p class="text-xs text-muted">Link: ${esc(linkPagina(c))}</p>`,
      async aoSalvar(f) {
        const { error } = await sb.from('negocios').update({ plano: f.plano.value, vencimento: f.vencimento.value || null, suspenso: f.suspenso.checked, obs_admin: f.obs.value.trim() }).eq('id', id);
        if (error) throw error;
        fechar(); toast('Cliente atualizado.'); abaClientes();
      }
    });
  }

  /* ---------- 3. LIBERAÇÕES ---------- */
  async function abaLiberacoes() {
    carregando();
    const { data, error } = await sb.from('liberacoes').select('*').order('criado_em', { ascending: false }).limit(300);
    if (A.aba !== 'liberacoes') return;
    if (error) { $('#conteudo').innerHTML = vazio(esc(msgErro(error))); return; }
    A.dados = data;
    const agora = new Date().toISOString();
    const st = (l) => (l.usado_em ? 'usada' : l.expira_em < agora ? 'vencida' : 'pendente');
    const filtros = { abertos: ['Aguardando uso', data.filter((l) => st(l) === 'pendente')], usada: ['Usadas', data.filter((l) => st(l) === 'usada')], vencida: ['Vencidas', data.filter((l) => st(l) === 'vencida')], todos: ['Todas', data] };
    const lista = (filtros[A.filtro] || filtros.abertos)[1];
    $('#conteudo').innerHTML = cabecalho('Liberações', 'Códigos que permitem ao cliente criar a página. Cada um vale uma vez.',
      `<button type="button" data-acao="liberar" class="btn btn-primary btn-sm"><i data-lucide="plus" class="h-4 w-4"></i>Nova liberação</button>`) +
      chips(Object.entries(filtros).map(([k, [r, arr]]) => [k, r, arr.length])) +
      `<div class="grid gap-3 md:grid-cols-2">${lista.length ? lista.map((l) => {
        const s = st(l);
        return `<div class="card p-4 ${s !== 'pendente' ? 'opacity-75' : ''}">
          <div class="flex items-start justify-between gap-3">
            <p class="font-mono text-xl font-bold tracking-[.15em]">${esc(l.codigo)}</p>
            <span class="badge ${s === 'usada' ? 'bg-ok/15 text-ok' : s === 'vencida' ? 'bg-bad/10 text-bad' : 'bg-accent text-ink'}">${s === 'usada' ? 'Usada' : s === 'vencida' ? 'Vencida' : 'Aguardando'}</span>
          </div>
          <p class="mt-2 text-sm">${l.email ? esc(l.email) : '<span class="text-muted">qualquer e-mail</span>'} · ${esc(rotuloNicho(l.nicho) === 'Não informado' ? 'cliente escolhe o nicho' : rotuloNicho(l.nicho))} · plano <b>${esc(PLANOS[l.plano] || l.plano)}</b></p>
          <p class="mt-1 text-xs text-muted">Criada ${quando(l.criado_em)} · ${s === 'usada' ? `usada ${quando(l.usado_em)}` : `vale até ${quando(l.expira_em)}`}${l.vencimento ? ` · 1º vencimento ${dataBR(l.vencimento)}` : ''}</p>
          ${l.obs ? `<p class="mt-1 text-xs text-muted">${esc(l.obs)}</p>` : ''}
          ${s === 'pendente' ? `<div class="mt-3 flex flex-wrap gap-2">
            <button type="button" class="btn btn-ghost btn-sm" data-copiar="${esc(textoLiberacao(l))}"><i data-lucide="copy" class="h-4 w-4"></i>Copiar mensagem</button>
            <button type="button" class="btn btn-danger btn-sm" data-acao="cancelar-lib" data-id="${esc(l.codigo)}">Cancelar</button>
          </div>` : ''}
        </div>`;
      }).join('') : vazio('Nenhuma liberação neste filtro.')}</div>`;
    icons();
  }

  /* ---------- eventos ---------- */
  document.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-copiar]');
    if (c) { try { await navigator.clipboard.writeText(c.dataset.copiar); toast('Copiado!'); } catch { toast('Não deu para copiar. Selecione e copie manualmente.', 'erro'); } return; }
    const ab = e.target.closest('[data-aba]');
    if (ab) return abrir(ab.dataset.aba);
    const b = e.target.closest('[data-acao]');
    if (!b) return;
    const d = b.dataset, item = () => A.dados.find((x) => x.id === d.id);
    switch (d.acao) {
      case 'sair': await sb.auth.signOut(); location.reload(); break;
      case 'filtro': A.filtro = d.filtro; ({ interessados: abaInteressados, clientes: abaClientes, liberacoes: abaLiberacoes })[A.aba](); break;
      case 'liberar': liberar(d.id ? item() : null); break;
      case 'editar-int': editarInteressado(d.id); break;
      case 'marcar-contatado': { const x = item(); if (x && x.status === 'novo') { await sb.from('interessados').update({ status: 'contatado' }).eq('id', x.id); setTimeout(abaInteressados, 800); } break; }
      case 'editar-cli': editarCliente(d.id); break;
      case 'pago': { const x = item(); const novo = maisUmMes(x.vencimento && x.vencimento > hoje() ? x.vencimento : (x.vencimento || hoje())); if (confirma(`Registrar pagamento de ${x.nome}? O vencimento passa para ${dataBR(novo)}.`)) alterarCliente(x.id, { vencimento: novo, ...(x.suspenso ? { suspenso: false } : {}) }, `Novo vencimento: ${dataBR(novo)}.`); break; }
      case 'suspender': { const x = item(); if (x.suspenso || confirma(`Suspender ${x.nome}? A página sai do ar e o dono vê o aviso para falar com você.`)) alterarCliente(x.id, { suspenso: !x.suspenso }, x.suspenso ? 'Cliente reativado.' : 'Cliente suspenso.'); break; }
      case 'cancelar-lib': if (confirma('Cancelar este código? Ele deixa de funcionar.')) { const { error } = await sb.from('liberacoes').delete().eq('codigo', d.id); if (error) toast(msgErro(error), 'erro'); else { toast('Código cancelado.'); abaLiberacoes(); } } break;
    }
  });

  iniciar();
})();
