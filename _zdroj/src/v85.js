// ===================== v2.68: čistší Jídlo → Dnes a zápis tréninku, odpočet ±30 s =====================
// ---------- Jídlo → Dnes: v řádku jen název, makra, krabička a odškrtnutí ----------
const _85fden = XV['f-den'];
XV['f-den'] = function () {
  const c = tplDom(_85fden()); const k = view.d || today();
  c.querySelectorAll('.fmeal .fkarta').forEach(x => x.remove());
  const nav = c.querySelector('.fdnav > div'); if (nav) { const sm = nav.querySelector('small'); if (sm) { nav.dataset.info = sm.textContent; sm.textContent = flong(k); } nav.setAttribute('data-a', 'f-dinfo'); nav.setAttribute('role', 'button'); }
  const fh = c.querySelector('.feath > span'); if (fh) fh.textContent = 'Snědeno podle plánu';
  return domHtml(c);
};
A['f-dinfo'] = b => { const t = b.closest('[data-info]')?.dataset.info || ''; sheet(`<h2>${esc(flong(view.d || today()))}</h2><div class="dinfo">${t.split(' · ').map(x => `<span>${esc(x)}</span>`).join('')}</div>
  <p class="mut" style="font-size:13px;margin:12px 2px 0">Týden, blok a krok určují, co se ten den vaří a kolik. Gramy v receptech jsou už přepočítané na tvůj krok.</p><div class="actions"><button class="btn white" data-a="close">Zavřít</button></div>`); };
// chuť jen u receptu, který ještě nikdy nebyl hodnocený (nebo ho hodnotíš právě dnes)
const _85tp = tastePaint;
tastePaint = function () {
  _85tp(); if (view.n !== 'f-den') return; const k = view.d || today(); const T = TASTE();
  $$('.fmeal[data-s]').forEach(m => { const n = m.nextElementSibling; if (!n?.classList.contains('tst')) return; const L = T.taste[m.dataset.id] || [];
    if (L.some(x => x.d !== k) && !L.some(x => x.d === k)) { n.remove(); m.classList.remove('hastst'); } });
};

// ---------- zápis tréninku: Home gym / Jiné fitko jen v menu, rozsah jen v menu cviku ----------
const _85vw = vWorkout;
vWorkout = function () { let h = _85vw(); h = h.replace(/<div class="gymtg">[\s\S]*?<\/div>/, ''); return h; };
const _85wl = wkLine;
wkLine = function () { return _85wl.apply(this, arguments).replace(/<u>[\s\S]*?<\/u>/, '').replace(' data-rg aria-label="Upravit rozsah"', ''); };
// pravidlo přidávání váhy v menu tréninku
const _85wm = A['w-menu'];
A['w-menu'] = function () { _85wm.apply(this, arguments); const list = $('#sheet .list'); if (!list) return; const re = S.settings.rule === 'reach';
  list.insertAdjacentHTML('beforeend', `<button class="li" data-a="w-rule"><div class="t"><b>Kdy přidat váhu</b><small>${re ? 'Při dosažení horní hranice' : 'Po překonání rozsahu'}</small></div></button>`); };
A['w-rule'] = () => { const re = S.settings.rule === 'reach';
  sheet(`<h2>Kdy přidat váhu</h2><div class="seg" style="margin-top:12px">${[['reach', 'Při dosažení'], ['exceed', 'Po překonání']].map(([v, l]) => `<button data-a="rule" data-v="${v}" class="${S.settings.rule === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    <p class="mut" style="font-size:13px;margin:10px 2px 0">Rozsah 6–8: ${re ? 'uděláš 8 → příště víc váhy.' : 'až 9 → příště víc váhy, 8 = stejná váha.'}</p><div class="actions"><button class="btn white" data-a="close">Hotovo</button></div>`); };
const _85rule = A.rule; A.rule = function (b) { const r = _85rule.apply(this, arguments); if ($('#sheet h2')?.textContent === 'Kdy přidat váhu') A['w-rule'](); return r; };

// ---------- odpočet: −30 s / +30 s, po odemčení telefonu se hned dopočítá ----------
A['cd-sub'] = () => { if (!S.cd) return; S.cd.end = Math.max(Date.now() + 5000, S.cd.end - 30000); S.cd.total = Math.max(10, S.cd.total - 30); save(); cdPaint(); };
const _85cd = cdPaint;
cdPaint = function () { _85cd(); const el = $('#cdbar'); if (!el || el.classList.contains('go') || el.querySelector('.cdpm')) return;
  el.querySelector('.cx')?.insertAdjacentHTML('beforebegin', '<span class="cdpm"><button data-a="cd-sub" aria-label="O 30 sekund méně">−30</button><button data-a="cd-add" aria-label="O 30 sekund víc">+30</button></span>'); };
document.addEventListener('visibilitychange', () => { if (!document.hidden) cdPaint(); });
