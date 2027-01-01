// ===================== v2.73: počet porcí u receptu – vlastní volba, porce navíc do nákupu =====================
const PORCE = () => (F().porce = F().porce || {});
const pKey = () => `${rcp.k}|${rcp.id}`;
// kolik porcí várky říká plán vaření (např. „H6 … ×3“, „volné místo ×3“)
function planBatch(kod) { const c = rcp.k && cyc(rcp.k); const V = (c && JD.cyklus[c.w]?.vareni) || []; if (!Array.isArray(V)) return null;
  const vm = JD.stavebnice?.volne_misto; const inVm = vm && (vm.moznosti || []).some(o => (o.kod || o) === kod);
  for (const v of V) { const t = v.co || ''; const m = t.match(new RegExp(`(?:^|[\\s,(])${kod.replace(/[-]/g, '\\-')}\\b[^×]*×\\s*(\\d+)`)) || (inVm && t.match(/volné místo[^×]*×\s*(\d+)/i)); if (m) return +m[1]; }
  return null; }
const _91html = rcpHTML;
rcpHTML = function () {
  const h = _91html(); if (!rcp.k) return h; const m = h.match(/<div class="rseg">[\s\S]*?data-v="(\d+)">Na[\s\S]*?<\/div>/); const big = planBatch(rcp.id) || (m ? +m[1] : 1); rcp.big = big;
  const n = rcp.n; const r = RX()[rcp.id]; const Md = r?.mrazak_dni, Ld = r?.lednice_dni; const extra = n - big;
  const note = n === 1 ? 'jen na dnešek' : n === big ? 'podle plánu' : extra > 0 ? `${extra} navíc ${Md > 0 ? 'do mrazáku' : typeof Ld === 'number' && Ld > 0 ? `do lednice (vydrží ${Ld} ${Ld < 5 ? 'dny' : 'dní'})` : ''}` : `o ${-extra} méně než plán`;
  const ctl = `<div class="rpn"><button class="round ghost" data-a="r-np" data-v="-1" aria-label="O porci méně" ${n <= 1 ? 'disabled' : ''}>−</button><span><b>${n} ${n === 1 ? 'porce' : n < 5 ? 'porce' : 'porcí'}</b><small>${note}</small></span><button class="round ghost" data-a="r-np" data-v="1" aria-label="O porci víc" ${n >= 10 ? 'disabled' : ''}>+</button></div>`;
  const nx = [{ dk: rcp.k, l: (SLOTS.find(x => x[0] === rcp.s) || [, ''])[1] }, ...nextSame(rcp.id, rcp.k, 13)].slice(0, 8);
  const strip = nx.length > 1 || n > 1 ? `<div class="rdays"><p>${nx.length > 1 ? 'Stejné jídlo máš' : 'V příštích 2 týdnech už není'}</p><div>${nx.map((x, i) => `<span class="${i < n ? 'on' : ''}"><b>${i === 0 && x.dk === rcp.k ? (x.dk === today() ? 'dnes' : DOW[pdate(x.dk).getDay()]) : DOW[pdate(x.dk).getDay()]} ${pdate(x.dk).getDate()}. ${pdate(x.dk).getMonth() + 1}.</b><small>${esc((x.l || '').toLowerCase())}</small></span>`).join('')}</div>${nx.length > 1 ? `<small class="rdl">${n >= nx.length ? 'Tahle várka pokryje všechny.' : n > 1 ? `Várka na ${n} pokryje zvýrazněné dny, na zbytek uvaříš znovu.` : 'Vaříš jen na tenhle den.'}</small>` : ''}</div>` : '';
  const warn = extra > 0 && !(Md > 0) && Ld === 0 ? '<p class="rnote rpw">Tohle jídlo se nemá skladovat, porce navíc sněz hned.</p>' : '';
  return m ? h.replace(m[0], ctl).replace('<div class="rrs">', strip + warn + '<div class="rrs">') : h.replace('<h3>Suroviny</h3>', '<h3>Suroviny</h3>' + ctl).replace('<div class="rrs">', strip + '<div class="rrs">');
};
A['r-np'] = b => { rcp.n = Math.max(1, Math.min(10, rcp.n + +b.dataset.v)); const P = PORCE(); const k = pKey();
  if (rcp.n > (rcp.big || 1)) P[k] = { n: rcp.n, big: rcp.big || 1, s: rcp.s }; else delete P[k]; save(); rcpDraw(true); };
// při otevření receptu se vrátí tvoje volba, jinak porce podle plánu
const _91fm = A['f-meal'];
A['f-meal'] = function (b) { _91fm.apply(this, arguments); if (typeof rcp === 'undefined' || !rcp.k) return; const p = PORCE()[pKey()]; if (p) { rcp.n = p.n; rcpDraw(true); } };
// nákup: porce navíc přidají suroviny
const _91ri = rangeItems;
rangeItems = function (from, to) {
  const res = _91ri(from, to); const R = RX(); const add = {};
  Object.entries(PORCE()).forEach(([key, p]) => { const [k, kod] = key.split('|'); if (k < from || k > to) return; const r = R[kod]; const x = p.n - p.big; if (!r || x <= 0) return;
    r.suroviny.forEach(i => { if (i.g) add[shopSur(i)] = (add[shopSur(i)] || 0) + i.g * x; }); });
  Object.entries(add).forEach(([s, g]) => { const it = res.items.find(i => i.id === s); const gg = Math.ceil(g / 10) * 10; const sur = SUR(s);
    res.items.push({ id: 'px:' + s, nazev: sur.nazev, mnozstvi: `+${gg >= 1000 ? nf(gg / 1000, 2) + ' kg' : gg + ' g'}`, pozn: 'porce navíc', kat: 'Porce navíc' }); });
  return res;
};
if (typeof CATS !== 'undefined' && !CATS.includes('Porce navíc')) CATS.push('Porce navíc');
// staré volby pryč po 30 dnech
(function () { const lim = dkey(addDays(new Date(), -30)); const P = F().porce; if (P && Object.keys(P).some(k => k < lim)) { Object.keys(P).forEach(k => { if (k < lim) delete P[k]; }); save(true); } })();
