// ===================== v2.49: graf mikroživin v Dnes, chuť bez rozhození řádků =====================
// Mikroživiny přímo v Dnes (nad tipy), přepínač 7 dní / Dnes
const _63den = XV['f-den'];
XV['f-den'] = function () {
  const h = _63den(); const k = view.d || today(); const c = cyc(k); if (!c || c.before) return h;
  const card = micCard(); if (!card) return h;
  const i = h.indexOf('<div class="dtips">'); return i < 0 ? h.replace('</div>' + tabs(), card + '</div>' + tabs()) : h.slice(0, i) + card + h.slice(i);
};
// Hodnocení chuti: jeden řádek pod jídlem, zarovnaný, bez zalamování
tastePaint = function () {
  if (view.n !== 'f-den') return; const k = view.d || today(); const e = FX().eaten[k] || {}; const T = TASTE();
  $$('.fmeal[data-s]').forEach(m => {
    const s = m.dataset.s; if (e[s] !== 'ok' || m.nextElementSibling?.classList.contains('tst')) return; const v = T.tasteDay[`${k}|${s}`]; if (v === 0) return;
    m.classList.add('hastst');
    m.insertAdjacentHTML('afterend', `<div class="tst"><span>Chuť</span>${[1, 2, 3, 4, 5].map(n => `<button class="${v === n ? 'on' : ''}" data-a="taste" data-id="${m.dataset.id}" data-s="${s}" data-v="${n}">${n}</button>`).join('')}${v ? '' : `<button class="sk" data-a="taste" data-id="${m.dataset.id}" data-s="${s}" data-v="0" aria-label="Nehodnotit">×</button>`}</div>`);
  });
};
// klik na chuť: překreslit jen ten řádek (žádné poskakování stránky)
const _63taste = A.taste;
A.taste = b => {
  const k = view.d || today(); const T = TASTE(); const v = +b.dataset.v; const s = b.dataset.s; const id = b.dataset.id;
  const L = T.taste[id] = (T.taste[id] || []).filter(x => !(x.d === k && x.s === s)); if (v) L.push({ d: k, s, v }); if (!L.length) delete T.taste[id];
  T.tasteDay[`${k}|${s}`] = v; save();
  const row = b.closest('.tst'); if (!row) return;
  if (!v) { row.previousElementSibling?.classList.remove('hastst'); row.remove(); return; }
  row.querySelectorAll('button').forEach(x => x.classList.toggle('on', +x.dataset.v === v)); row.querySelector('.sk')?.remove();
};
