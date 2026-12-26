// ===================== v2.71: jídelníček 4.1 – Kuchařka na výměnu =====================
const KUCH = () => JD.kucharka || {};
const isKuch = kod => !!RX()[kod]?.kucharka;
// výměny: v 4.x svačina nemá pravidlo trénink/volno; víkendové recepty jen So–Ne
const _89sw = swapWarn;
swapWarn = function (k, s, cand) {
  let W = _89sw.apply(this, arguments); if (parseFloat(JD.meta.verze) >= 4) W = W.filter(x => !/svačina (na volný den|před trénink)/.test(x));
  if ((KUCH().jen_vikend || []).includes(cand.kod) && dIdx(k) < 5) W.push('jen na víkend');
  return W;
};
const kTag = kod => { const r = RX()[kod]; const K = r?.kucharka; if (!K) return ''; const f = [];
  if (K.cas_min) f.push(`${K.cas_min} min`); if ((KUCH().do_mrazaku || []).includes(kod)) f.push('do mrazáku'); if ((KUCH().cerveno_maso || []).includes(kod)) f.push('červené maso'); if ((KUCH().ferment || []).includes(kod)) f.push('ferment');
  return `Kuchařka${f.length ? ' · ' + f.join(' · ') : ''}`; };
const _89fs = A['f-swap'];
A['f-swap'] = function (b) {
  _89fs.apply(this, arguments); const list = $('#sheet .list'); if (!list) return;
  list.querySelectorAll('[data-a="f-swapset"][data-v]').forEach(x => { const t = kTag(x.dataset.v); if (t) x.querySelector('.t small')?.insertAdjacentHTML('beforebegin', `<span class="ktag">${t}</span>`); });
};
// v receptu: proč je v kuchařce a co je jinak
const _89render = render;
render = function () { _89render(); const rc = $('.rcp'); if (!rc || rc.querySelector('.kinfo')) return; const nm = rc.querySelector('h2.rt')?.textContent; const r = JD.recepty.find(x => x.nazev === nm && x.kucharka); if (!r) return; const K = r.kucharka;
  rc.querySelector('.rmac')?.insertAdjacentHTML('afterend', `<div class="kinfo"><span class="ktag">${kTag(r.kod)}</span>${K.proc ? `<p>${esc(K.proc)}</p>` : ''}${K.zmena ? `<p class="mut">${esc(K.zmena)}</p>` : ''}${K.zdroj ? `<small>${esc(K.zdroj)}</small>` : ''}</div>`); };
