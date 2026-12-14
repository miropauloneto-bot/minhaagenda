/* =====================================================================
   CONTRATAR.JS — formulário "Quero contratar".
   Grava o interessado no banco (aparece no admin.html) e oferece o WhatsApp.
   Pode receber o nicho e o plano pelo link: contratar.html?nicho=marmitaria&plano=Completo
   ===================================================================== */
(() => {
  'use strict';
  const { $, esc, icons, mascaraFone, soDigitos, msgErro, waLink } = U;
  const q = new URLSearchParams(location.search);
  const produto = CONFIG.produto?.nome || 'Lembrou, Marcou';
  document.querySelectorAll('[data-slot="produto"]').forEach((e) => { e.textContent = produto; });
  const nichoInicial = NICHOS[q.get('nicho')] ? q.get('nicho') : '';
  $('[data-slot="nichos"]').innerHTML = Object.entries(NICHOS).map(([id, n]) => `
    <label class="cursor-pointer">
      <input type="radio" name="nicho" value="${id}" class="peer sr-only" ${id === nichoInicial ? 'checked' : ''}>
      <span class="flex items-center gap-2 rounded-2xl border border-line bg-surface p-3 text-sm font-semibold peer-checked:border-brand peer-checked:bg-brand/5 peer-checked:ring-2 peer-checked:ring-brand/30 peer-focus-visible:ring-4">
        <span class="text-xl">${n.emoji}</span>${esc(n.rotulo.split(' & ')[0])}</span>
    </label>`).join('') + `
    <label class="cursor-pointer">
      <input type="radio" name="nicho" value="outro" class="peer sr-only">
      <span class="flex items-center gap-2 rounded-2xl border border-line bg-surface p-3 text-sm font-semibold peer-checked:border-brand peer-checked:bg-brand/5 peer-checked:ring-2 peer-checked:ring-brand/30 peer-focus-visible:ring-4"><span class="text-xl">✨</span>Outro</span>
    </label>`;
  const f = $('#f-contratar');
  const plano = q.get('plano');
  if (plano && [...f.plano.options].some((o) => o.value.toLowerCase() === plano.toLowerCase())) f.plano.value = [...f.plano.options].find((o) => o.value.toLowerCase() === plano.toLowerCase()).value;
  f.whatsapp.oninput = () => { f.whatsapp.value = mascaraFone(f.whatsapp.value); };
  icons();

  f.onsubmit = async (e) => {
    e.preventDefault();
    const err = $('[data-slot="erro"]'), btn = f.querySelector('button');
    err.classList.add('hidden');
    const falha = (m) => { err.textContent = m; err.classList.remove('hidden'); };
    if (f.nome.value.trim().length < 2) return falha('Informe seu nome.');
    if (soDigitos(f.whatsapp.value).length < 10) return falha('Informe seu WhatsApp com DDD.');
    if (!f.aceite.checked) return falha('Marque a autorização de contato para continuar.');
    if (!U.configurado()) return falha('O formulário ainda não está configurado. Chame a gente no WhatsApp.');
    btn.disabled = true;
    const nicho = f.nicho.value || '';
    const { error } = await U.sb().rpc('registrar_interesse', {
      p_nome: f.nome.value.trim(), p_whatsapp: soDigitos(f.whatsapp.value), p_negocio: f.negocio.value.trim(), p_nicho: nicho,
      p_plano: f.plano.value, p_cidade: f.cidade.value.trim(), p_mensagem: f.mensagem.value.trim(), p_email: f.email.value.trim()
    });
    btn.disabled = false;
    if (error) return falha(msgErro(error));
    const tipo = NICHOS[nicho] ? NICHOS[nicho].rotulo.split(' & ')[0].toLowerCase() : 'meu negócio';
    $('[data-slot="wa"]').href = waLink(CONFIG.produto?.whatsapp || '', `Olá! Acabei de pedir minha página do ${produto} (${tipo}${f.negocio.value.trim() ? `: ${f.negocio.value.trim()}` : ''}). Meu nome é ${f.nome.value.trim()}.`);
    f.classList.add('hidden');
    $('[data-slot="sucesso"]').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
})();
