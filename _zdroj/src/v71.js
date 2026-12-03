// ===================== v2.57: jednodušší nákup – kdy jdu, od kdy, na kolik dní =====================
const SHOP_DOW = [0, 2, 4]; // plán: nákup ne / út / čt
const nextShop = k => { for (let i = 1; i <= 7; i++) { const d = addDays(pdate(k), i); if (SHOP_DOW.includes(d.getDay())) return dkey(d); } return dkey(addDays(pdate(k), 3)); };
const plus = (k, n) => dkey(addDays(pdate(k), n));
function rngDefault() { const b = today(); const from = plus(b, 1); return { buy: b, from, to: nextShop(b), auto: 1 }; }
const _71nakup = XV['f-nakup'];
XV['f-nakup'] = function () {
  if (view.list !== 'Z') view.list = 'R';
  const f = F(); if (f.start && (!f.rng || !f.rng.buy || f.rng.buy < today())) { f.rng = rngDefault(); save(); }
  let h = _71nakup();
  const segs = `<div class="seg">${[['R', 'Nákup'], ['Z', 'Zásoba doma']].map(([v, l]) => `<button data-a="f-list" data-v="${v}" class="${v === view.list ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  h = h.replace(/<div class="seg">(?:(?!<\/div>)[\s\S])*?data-a="f-list"[\s\S]*?<\/div>/, segs);
  if (view.list !== 'R' || !f.rng) return h;
  const r = f.rng; const n = daysBetween(r.from, r.to) + 1; const ns = nextShop(r.buy); const fromToday = r.from === r.buy;
  const lens = [['plan', `Do dalšího nákupu (${DOW[pdate(ns).getDay()]})`], [2, '2 dny'], [3, '3 dny'], [4, '4 dny'], [7, 'Týden']];
  const isPlan = r.to === ns;
  const box = `<div class="lbl" style="margin:16px 2px 8px">Od kdy</div>
    <div class="seg nk2">${[[1, r.buy === today() ? 'Od dneška' : 'Od dne nákupu'], [0, 'Od dalšího dne']].map(([v, l]) => `<button data-a="nk-from" data-v="${v}" class="${(v === 1) === fromToday ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="lbl" style="margin:16px 2px 8px">Na kolik dní</div>
    <div class="chips">${lens.map(([v, l]) => `<button class="chip ${v === 'plan' ? (isPlan ? 'on' : '') : (!isPlan && n === v ? 'on' : '')}" data-a="nk-len" data-v="${v}">${l}</button>`).join('')}</div>`;
  h = h.replace(/<div class="lbl" style="margin:16px 2px 8px">Na které dny[\s\S]*?<div class="chips" style="margin-top:10px">[\s\S]*?<\/div>/, box);
  return h;
};
A['nk-from'] = b => { const r = F().rng; const n = daysBetween(r.from, r.to); const plan = r.to === nextShop(r.buy); r.from = b.dataset.v === '1' ? r.buy : plus(r.buy, 1); r.to = plan ? nextShop(r.buy) : plus(r.from, n); if (r.to < r.from) r.to = r.from; save(); const y = $('#app').scrollTop; render(); $('#app').scrollTop = y; };
A['nk-len'] = b => { const r = F().rng; r.to = b.dataset.v === 'plan' ? nextShop(r.buy) : plus(r.from, +b.dataset.v - 1); if (r.to < r.from) r.to = r.from; save(); const y = $('#app').scrollTop; render(); $('#app').scrollTop = y; };
// den nákupu: zachovat „od dneška / od dalšího dne“ i délku
A['rg-buy'] = b => { const r = F().rng; const fromBuy = r.from === r.buy; const plan = r.to === nextShop(r.buy); const n = daysBetween(r.from, r.to);
  r.buy = b.dataset.v; r.from = fromBuy ? r.buy : plus(r.buy, 1); r.to = plan ? nextShop(r.buy) : plus(r.from, n); save(); render(); };
