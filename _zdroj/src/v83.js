// ===================== v2.68: jedna spodní lišta Dnes | Trénink | Jídlo | Progres =====================
const NAV_T = ['trn', 'gym', 'prog', 'progEx', 'lib', 'tpls', 'tpl', 'summary', 'plan', 'planEdit', 'workout', 'fin'];
const NAV_P = ['pg', 'mery', 'cal', 'acts', 'bez', 'motiv', 'badges', 'f-krev', 'f-krevt'];
const navGroup = n => !n || n === 'home' || n === 'whoop' || n === 'settings' ? 'home' : NAV_T.includes(n) ? 'trn' : NAV_P.includes(n) ? 'pg' : n.startsWith('f-') ? 'f-den' : 'home';
tabs = () => { const g = navGroup(view.n);
  return `<nav class="tabs t4">${[['home', 'Dnes', 'home'], ['trn', 'Trénink', 'dumbbell'], ['f-den', 'Jídlo', 'fork'], ['mery', 'Progres', 'chart']]
    .map(([n, l, i]) => `<button data-a="tab" data-v="${n}" class="${(n === 'mery' ? 'pg' : n) === g ? 'on' : ''}">${ico(i)}${l}</button>`).join('')}</nav>`; };

const tplDom = h => { const t = document.createElement('template'); t.innerHTML = h; return t.content; };
const domHtml = c => [...c.childNodes].map(n => n.outerHTML ?? n.textContent).join('');

// ---------- Dnes: jen váha, spánek, kroky, tekutiny a večerní hodnocení ----------
const _83home = vHome;
vHome = function () {
  const c = tplDom(_83home()); const w = c.querySelector('.wrap'); if (!w) return _83home();
  w.querySelectorAll('.hlinks, .scard.food, .mvhome, .plcard, .fban, .hgrid, .hrow').forEach(x => x.remove());
  const g = w.querySelector('.gcard'); if (g && !g.classList.contains('live')) g.remove();
  const s = w.querySelector('section.dnes');
  if (s) { s.querySelectorAll('.dnr').forEach(b => { const v = b.dataset.v, a = b.dataset.a; if (!(a === 'ev-open' || (a === 'dn-ed' && ['rano', 'steps', 'fluid'].includes(v)))) b.remove(); });
    s.querySelector('.rdyb')?.remove(); const ev = s.querySelector('.evrow'); if (ev) { ev.remove(); s.insertAdjacentElement('afterend', ev); ev.className = 'evbig'; } }
  return domHtml(c);
};

// ---------- Trénink: karta tréninku, plány, připravenost, rotace, poslední trénink ----------
XV.trn = function () {
  const c = tplDom(_83home()); const w = c.querySelector('.wrap'); const get = q => w?.querySelector(q)?.outerHTML || '';
  const r = typeof ready === 'function' ? ready() : null;
  const rd = r ? `<button class="trdy ${r.lvl}" data-a="ev-res"><span class="rdn"><b>${r.sc}</b><small>připravenost</small></span><span><b>${r.t}</b><small>${esc(r.b)}</small></span></button>`
    : `<button class="trdy none" data-a="ev-open"><span><b>Připravenost</b><small>Vyplň večerní hodnocení a spánek, pak ti řeknu, jak dnes trénovat.</small></span></button>`;
  return `<div class="wrap trnv"><header class="hdr"><span></span><h1>Trénink</h1><span></span></header>
    ${get('.gcard')}${get('.hlinks')}${rd}${get('.plcard')}${get('.hrow')}</div>${tabs()}`;
};

// ---------- Progres: Přehled (míry) · Kalendář · Aktivity · Bez alkoholu ----------
const PG_SUB = [['mery', 'Přehled'], ['cal', 'Kalendář'], ['acts', 'Aktivity'], ['bez', 'Bez alkoholu']];
const pgSub = () => `<div class="seg pgsub">${PG_SUB.map(([n, l]) => `<button data-a="tab" data-v="${n}" class="${view.n === n ? 'on' : ''}">${l}</button>`).join('')}</div>`;
XV.bez = function () {
  let html = '', mount = null; const _s = sheet; sheet = (h, m) => { html = h; mount = m; };
  try { _83sob(); } finally { sheet = _s; }
  if (mount) setTimeout(() => { const el = $('.bezv'); if (el) mount(el); }, 0);
  return `<div class="wrap"><header class="hdr"><span></span><h1>Progres</h1><span></span></header>${pgSub()}<div class="bezv">${html}</div></div>${tabs()}`;
};
// v Progresu se počítadlo překreslí na místě, formuláře zůstávají jako sheet
const _83sob = A['sob-open']; A['sob-open'] = function () { if (view.n === 'bez' && !$('.sheet .qsob')) { closeSheet(); return render(); } return _83sob.apply(this, arguments); };

// ---------- Jídlo: podnabídka nahoře ----------
const FOOD_MAIN = ['f-den', 'f-tyden', 'f-nakup', 'f-sup', 'f-vyvoj'];
const foodSub = () => { const bang = typeof supAlerts === 'function' && supAlerts().length;
  return `<div class="seg fsub">${FOOD_TABS.map(([n, l]) => `<button data-a="tab" data-v="${n}" class="${view.n === n ? 'on' : ''}">${n === 'f-vyvoj' ? 'Pokrok' : l}${n === 'f-sup' && bang ? '<i class="tbang" aria-label="Něco dochází">!</i>' : ''}</button>`).join('')}</div>`; };

// vložení podnabídek za hlavičku + Motivace a záloha do Přehledu
const _83render = render;
render = function () {
  _83render(); const w = $('#app > .wrap'); if (!w) return; const hd = w.querySelector(':scope > header');
  const top = [...FOOD_MAIN, 'mery', 'cal', 'acts']; const bk = hd && top.includes(view.n) && hd.querySelector(':scope > button[data-a="tab"][data-v="home"]'); if (bk) bk.replaceWith(document.createElement('span'));
  const g = navGroup(view.n); if (hd && g !== 'home' && !top.includes(view.n)) hd.querySelectorAll('button[data-a="tab"][data-v="home"]').forEach(b => { b.dataset.v = g === 'pg' ? 'mery' : g; });
  if (FOOD_MAIN.includes(view.n) && !w.querySelector('.fsub')) (hd || w.firstElementChild)?.insertAdjacentHTML(hd ? 'afterend' : 'beforebegin', foodSub());
  if (['mery', 'cal', 'acts'].includes(view.n) && !w.querySelector('.pgsub')) (hd || w.firstElementChild)?.insertAdjacentHTML(hd ? 'afterend' : 'beforebegin', pgSub());
  if (view.n === 'mery' && !w.querySelector('.pgextra')) { const c = tplDom(_83home()); const x = ['.mvhome', '.fban'].map(q => c.querySelector(q)?.outerHTML || '').join('');
    if (x) w.insertAdjacentHTML('beforeend', `<div class="pgextra">${x}</div>`); }
};
