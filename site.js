/* =====================================================================
   SITE.JS — páginas de venda (index.html e nicho.html).
   Os textos de cada nicho ficam aqui em NICHOS_SITE: edite à vontade.
   ===================================================================== */
(() => {
  'use strict';
  const P = (window.CONFIG && CONFIG.produto) || {};
  const NOME = P.nome || 'Lembrou, Marcou';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wa = (msg) => `https://wa.me/${String(P.whatsapp || '').replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`;
  const icone = (n) => `<i data-lucide="${n}"></i>`;

  /* ---------- conteúdo de cada nicho ---------- */
  const NICHOS_SITE = [
    {
      id: 'salao', nome: 'Salão de beleza', cor: 'oklch(0.75 0.16 350)', loja: 'Studio Bella', foto: 'nicho-salao.webp', alt: 'Cabeleireira finalizando o penteado de uma cliente no salão', claro: true,
      linha: 'Agendamento online, equipe e comissão. <b>24h</b> de agenda aberta, mesmo com o salão fechado.',
      titulo: 'Sua cadeira cheia,', destaque: 'sem responder "tem horário?"',
      lead: 'Suas clientes escolhem serviço, profissional e horário pelo link da bio. Você recebe tudo organizado, com a comissão de cada profissional calculada sozinha.',
      dado: ['0', 'conflito de horário: o sistema não deixa marcar duas clientes juntas'],
      demo: 'agendar.html?demo=salao', acao: 'Teste como cliente: escolha o serviço, o profissional e o horário. Nada é gravado.',
      ok: ['Sem baixar aplicativo', 'Horários ocupados somem sozinhos', 'Confirmação pronta no WhatsApp'],
      feitos: [['Comissão por serviço', 'Porcentagem diferente para corte, química ou unha, com exceção por profissional.'], ['Portfólio no link', 'Fotos dos trabalhos enviadas pelo celular aparecem na página da cliente.'], ['Folgas e feriados', 'Dias bloqueados somem da agenda na hora, sem remarcar ninguém na mão.'], ['Quem sumiu volta', 'Lista de clientes que não aparecem há 45 dias, com mensagem pronta.']]
    },
    {
      id: 'esmalteria', nome: 'Esmalteria', cor: 'oklch(0.72 0.17 0)', loja: 'Esmalteria Rosé', foto: 'nicho-esmalteria.webp', alt: 'Manicure esmaltando as unhas de uma cliente', claro: true,
      linha: 'Agendamento online por manicure. <b>Pé e mão</b> marcados juntos, sem encaixe apertado.',
      titulo: 'Unhas feitas na hora certa,', destaque: 'sem cliente esperando.',
      lead: 'Sua cliente escolhe a manicure, o serviço e o horário pelo link da bio. O sistema soma o tempo de pé e mão e só mostra horários que cabem de verdade.',
      dado: ['80 min', 'de pé e mão reservados de uma vez, sem encaixe apertado'],
      demo: 'agendar.html?demo=esmalteria', acao: 'Teste como cliente: escolha o serviço, a manicure e o horário. Nada é gravado.',
      ok: ['Sem baixar aplicativo', 'Horários ocupados somem sozinhos', 'Confirmação pronta no WhatsApp'],
      feitos: [['Comissão por manicure', 'Cada profissional acompanha os próprios horários e quanto vai receber.'], ['Pé e mão juntos', 'O tempo dos serviços escolhidos é somado e a agenda só mostra o que cabe.'], ['Cliente sumida', 'Lista de quem não volta há 45 dias, com mensagem de retorno pronta.'], ['Portfólio de nail art', 'Fotos dos trabalhos enviadas pelo celular aparecem na página da cliente.']]
    },
    {
      id: 'barbearia', nome: 'Barbearia', cor: 'oklch(0.8 0.15 75)', loja: 'Barbearia Navalha', foto: 'nicho-barbearia.webp', alt: 'Barbeiro aparando a barba de um cliente',
      linha: 'Agendamento online, equipe e comissão. Retorno marcado pelo <b>QR Code</b> no espelho.',
      titulo: 'Agenda lotada,', destaque: 'fila zero no balcão.',
      lead: 'O cliente marca o próximo corte antes de levantar da cadeira, pelo QR Code no espelho. Cada barbeiro vê só a própria agenda e o que vai receber na semana.',
      dado: ['1 toque', 'para o cliente marcar o retorno pelo QR Code'],
      demo: 'agendar.html?demo=barbearia', acao: 'Teste como cliente: escolha o serviço, o barbeiro e o horário. Nada é gravado.',
      ok: ['Sem baixar aplicativo', 'Horários ocupados somem sozinhos', 'Confirmação pronta no WhatsApp'],
      feitos: [['QR Code no espelho', 'O cliente já sai com o retorno marcado, sem pedir nada para ninguém.'], ['Login por barbeiro', 'Cada um acompanha os próprios horários e ganhos pelo celular.'], ['Fechamento da semana', 'Quanto entrou, quanto é de cada barbeiro e quanto fica na casa.'], ['Sem conflito de horário', 'Dois clientes no mesmo horário com o mesmo barbeiro? Impossível.']]
    },
    {
      id: 'estetica', nome: 'Clínica de estética', cor: 'oklch(0.8 0.11 185)', loja: 'Clínica Essenza', foto: 'nicho-estetica.webp', alt: 'Esteticista realizando limpeza de pele em uma cliente', claro: true,
      linha: 'Agendamento online, equipe e comissão. <b>24h</b> de agenda aberta, mesmo com a clínica fechada.',
      titulo: 'Sua clínica com cara de', destaque: 'experiência premium.',
      lead: 'Agendamento elegante, confirmação no WhatsApp e as cores da sua marca. A cliente marca de madrugada e você só confere de manhã.',
      dado: ['24h', 'de agenda aberta, mesmo com a clínica fechada'],
      demo: 'agendar.html?demo=estetica', acao: 'Teste como cliente: escolha o procedimento, a profissional e o horário. Nada é gravado.',
      ok: ['Sem baixar aplicativo', 'Horários ocupados somem sozinhos', 'Confirmação pronta no WhatsApp'],
      feitos: [['Lembrete com 1 toque', 'Mensagem pronta no WhatsApp com procedimento, horário e profissional.'], ['Folgas e feriados', 'Dias bloqueados somem da agenda na hora, sem remarcação manual.'], ['Antes e depois', 'Portfólio com resultados reais direto na página de agendamento.'], ['Login por profissional', 'Cada uma vê a própria agenda e o quanto vai receber.']]
    },
    {
      id: 'marmitaria', nome: 'Marmitaria', cor: 'oklch(0.75 0.17 45)', loja: 'Sabor da Casa', foto: 'nicho-marmitaria.webp', alt: 'Marmitas com arroz, feijão, frango grelhado e salada', claro: true,
      linha: 'Cardápio com pedido pronto no WhatsApp. <b>0%</b> de comissão por pedido, diferente dos apps.',
      titulo: 'Cardápio do dia no link,', destaque: 'pedido pronto no WhatsApp.',
      lead: 'O cliente monta a marmita, escolhe entrega ou retirada e a mensagem chega organizada no seu WhatsApp. Você muda o cardápio pelo celular antes do almoço.',
      dado: ['0%', 'de comissão por pedido, diferente dos apps'],
      demo: 'loja.html?demo=marmitaria', acao: 'Teste como cliente: monte a marmita e veja a mensagem que chega pronta para você. Nada é gravado.',
      ok: ['Sem taxa por pedido', 'Total calculado na hora', 'Pedido organizado no seu WhatsApp'],
      feitos: [['Aberto ou fechado sozinho', 'A página segue seu horário de funcionamento e avisa quando volta a abrir.'], ['Monte a marmita', 'Escolha de proteínas, guarnições e extras com preço calculado na hora.'], ['Taxa e pedido mínimo', 'Taxa de entrega e valor mínimo configurados no painel.'], ['Fila de pedidos', 'Novo, em preparo, saiu para entrega: tudo no painel, com aviso sonoro.']]
    },
    {
      id: 'passeios', nome: 'Agência de passeios', cor: 'oklch(0.75 0.13 235)', loja: 'Rota Sol Turismo', foto: 'nicho-passeios.webp', alt: 'Barco de passeio em águas cristalinas perto de uma praia', claro: true,
      linha: 'Vitrine com reserva pronta no WhatsApp. <b>3 cliques</b> do Instagram até a reserva.',
      titulo: 'Seus passeios vendidos', destaque: 'enquanto você navega.',
      lead: 'Vitrine de passeios com data, quantidade de pessoas e extras. O turista escolhe tudo e a reserva chega pronta no WhatsApp da agência.',
      dado: ['3 cliques', 'do Instagram até a reserva'],
      demo: 'loja.html?demo=passeios', acao: 'Teste como turista: escolha o passeio e veja a reserva que chega pronta para você. Nada é gravado.',
      ok: ['Sem taxa por reserva', 'Total calculado na hora', 'Reserva organizada no seu WhatsApp'],
      feitos: [['Data e pessoas', 'O turista informa o dia do passeio e quantas pessoas vão.'], ['Extras na reserva', 'Transfer, almoço ou fotos adicionados pelo próprio turista.'], ['Reservas em ordem', 'Nova, confirmada, realizada: acompanhe cada reserva pelo painel.'], ['Link no Instagram', 'Do anúncio à reserva sem precisar de site caro nem de aplicativo.']]
    }
  ];
  window.NICHOS_SITE = NICHOS_SITE;

  /* ---------- pedaços comuns ---------- */
  function preencherComum(atual) {
    $$('[data-nome]').forEach((e) => { e.innerHTML = nomeMarca(); });
    $$('[data-ano]').forEach((e) => { e.textContent = new Date().getFullYear(); });
    $$('[data-wa]').forEach((a) => { a.href = wa(a.dataset.wa || `Olá! Quero uma página do ${NOME} para o meu negócio.`); a.target = '_blank'; a.rel = 'noopener'; });
    $$('[data-chips]').forEach((el) => {
      el.innerHTML = NICHOS_SITE.map((n) => `<a class="chip" href="nicho.html?n=${n.id}" style="--c:${n.cor}"${n.id === atual ? ' aria-current="page"' : ''}><i></i>${esc(n.nome)}</a>`).join('');
    });
    $$('[data-rodape-nichos]').forEach((el) => { el.innerHTML = NICHOS_SITE.map((n) => `<a href="nicho.html?n=${n.id}">${esc(n.nome)}</a>`).join(''); });
  }
  /* "Lembrou, Marcou" com a segunda palavra em itálico */
  function nomeMarca() {
    const p = NOME.split(/,\s*/);
    return p.length === 2 ? `${esc(p[0])}, <span class="serifa">${esc(p[1])}</span>` : esc(NOME);
  }

  /* ---------- página inicial ---------- */
  function inicio() {
    const fotos = $('[data-fotos]');
    if (fotos) fotos.innerHTML = NICHOS_SITE.map((n) => `
      <a class="foto" href="nicho.html?n=${n.id}" style="--c:${n.cor}">
        <img src="${n.foto}" alt="${esc(n.alt)}" loading="lazy" decoding="async" width="720" height="900">
        <span><small>${esc(n.loja)}</small><b>${esc(n.nome)}</b></span>
      </a>`).join('');
    /* sem a foto, fica o fundo colorido do nicho */
    $$('.foto img').forEach((i) => { const tira = () => i.remove(); if (i.complete && !i.naturalWidth) tira(); else i.addEventListener('error', tira); });
    const linhas = $('[data-linhas]');
    if (linhas) linhas.innerHTML = NICHOS_SITE.map((n, i) => `
      <a class="linha-nicho" href="nicho.html?n=${n.id}" style="--c:${n.cor}">
        <span class="n">0${i + 1}</span><h3>${esc(n.nome)}</h3><p>${n.linha}</p>
        <span class="seta" aria-hidden="true">${icone('arrow-up-right')}</span><span class="sr">Ver página de ${esc(n.nome)}</span>
      </a>`).join('');
  }

  /* ---------- página de um nicho (nicho.html?n=...) ---------- */
  function paginaNicho() {
    const id = new URLSearchParams(location.search).get('n');
    const n = NICHOS_SITE.find((x) => x.id === id) || NICHOS_SITE[0];
    document.documentElement.style.setProperty('--nicho', n.cor);
    document.documentElement.dataset.nicho = n.id;   /* fundo com o tema do nicho (fundos.css) */
    if (n.claro) document.documentElement.dataset.claro = '';   /* versão clara da página (fundos.css) */
    document.title = `${NOME} para ${n.nome.toLowerCase()}`;
    $('meta[name="description"]')?.setAttribute('content', n.lead);
    const bg = $('[data-bg]');
    const img = new Image();
    img.onload = () => { bg.style.backgroundImage = `url("${n.foto}")`; };
    img.src = n.foto;
    $('[data-rotulo]').textContent = `${NOME} para ${n.nome.toLowerCase()}`;
    $('[data-titulo]').innerHTML = `${esc(n.titulo)} <span class="serifa">${esc(n.destaque)}</span>`;
    $('[data-lead]').textContent = n.lead;
    $('[data-dado]').innerHTML = `<span class="grande">${esc(n.dado[0])}</span><small>${esc(n.dado[1])}</small>`;
    $('[data-acao]').textContent = n.acao;
    $('[data-ok]').innerHTML = n.ok.map((t) => `<li>${icone('check')}${esc(t)}</li>`).join('');
    const quadro = $('[data-demo]');
    quadro.title = `Demonstração: página de ${n.loja}`;
    /* só carrega a demonstração quando ela aparece na tela */
    const carregar = () => { if (!quadro.src) quadro.src = n.demo; };
    if ('IntersectionObserver' in window) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { carregar(); o.disconnect(); } }, { rootMargin: '400px' }).observe(quadro);
    else carregar();
    $('[data-abrir]').href = n.demo;
    $('[data-tipo]').textContent = n.nome.toLowerCase();
    $('[data-feitos]').innerHTML = n.feitos.map(([t, d], i) => `<div><span class="n">0${i + 1}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('');
    const pedido = ['marmitaria', 'passeios'].includes(n.id);
    $('[data-final]').textContent = pedido ? 'Sua vitrine pronta ainda hoje.' : 'Sua agenda pronta ainda hoje.';
    $$('[data-contratar]').forEach((a) => { a.href = `contratar.html?nicho=${n.id}`; });
    $$('[data-wa]').forEach((a) => { a.dataset.wa = `Olá! Quero uma página do ${NOME} para a minha ${n.nome.toLowerCase()}.`; });
    return n.id;
  }

  /* entrada suave das seções */
  function surgir() {
    const el = $$('.surge');
    if (!('IntersectionObserver' in window)) return el.forEach((e) => e.classList.add('visivel'));
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visivel'); o.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    el.forEach((e) => o.observe(e));
  }

  const atual = document.body.dataset.pagina === 'nicho' ? paginaNicho() : (inicio(), null);
  preencherComum(atual);
  surgir();
  if (window.lucide) lucide.createIcons();
})();
