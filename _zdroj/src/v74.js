// ===================== v2.59: výměna jídla doporučí, co se ten den hodí (chybějící živiny, ferment, ryba) =====================
const FISH = /^(losos|sardinky|tunak|makrela|sled|treska|pstruh)/;
const recMic = r => { const t = {}; (r?.suroviny || []).forEach(i => micAdd(t, i.surovina, i.g || 0)); return t; };
const hasFerm = r => (r?.suroviny || []).some(i => FERM.includes(i.surovina));
const hasFish = r => (r?.suroviny || []).some(i => FISH.test(i.surovina));
function swapCtx(k, s) {
  const keys = [...Array(7)].map((_, i) => dkey(addDays(pdate(k), i - 6))); const D = microDays(keys); const C = CIL() || {};
  const gaps = {}; if (D) MIC.forEach(([x]) => { if (x === 'sodik_mg' || !C[x]?.doporuceno) return; const v = (D.food[x] || 0) + (D.supp[x] || 0); const p = v / C[x].doporuceno; if (p < 0.9) gaps[x] = { p, need: (C[x].doporuceno - v) * 7 }; });
  const naHi = D && C.sodik_mg ? ((D.food.sodik_mg || 0) / C.sodik_mg.doporuceno > 1) : false;
  const c = cyc(k); const day = planDayF(c.w, c.di, k); const R = RX();
  const fermOther = SLOTS.some(([x]) => x !== s && hasFerm(R[day.jidla[x]])) || (day.upravy || []).some(u => FERM.includes(u.surovina) && u.g > 0) || !!FEX().fermEx?.[k];
  const mon = dkey(addDays(pdate(k), -dIdx(k))); let fish = 0;
  for (let i = 0; i < 7; i++) { const kk = dkey(addDays(pdate(mon), i)); const cc = cyc(kk); if (!cc || cc.before) continue; const dd = planDayF(cc.w, cc.di, kk); Object.entries(dd.jidla).forEach(([s2, kod]) => { if (kk === k && s2 === s) return; if (hasFish(R[kod])) fish++; }); }
  return { gaps, naHi, fermOther, fish, cur: R[day.jidla[s]] };
}
function swapScore(X, cand) {
  const C = CIL() || {}; const a = recMic(cand), b = recMic(X.cur); let sc = 0; const why = [];
  Object.entries(X.gaps).forEach(([x, g]) => { const d = (a[x] || 0) - (b[x] || 0); if (d <= 0) return; const gain = Math.min(d, g.need) / (C[x].doporuceno * 7); sc += gain * (2 - g.p); if (gain > 0.02) why.push(MIC_NM[x] || x); });
  if (X.naHi) { const d = (a.sodik_mg || 0) - (b.sodik_mg || 0); if (d > 300) { sc -= 0.05; } else if (d < -300) { sc += 0.1; why.push('méně soli'); } }
  if (!X.fermOther && hasFerm(cand)) { sc += 0.5; why.push('ferment'); }
  if (!X.fermOther && hasFerm(X.cur) && !hasFerm(cand)) { sc -= 0.4; }
  if (hasFish(cand) && X.fish < 2) { sc += 0.4; why.push(`ryba (tento týden ${X.fish}×)`); }
  return { sc, why };
}
A['f-swap'] = b => {
  const k = b.dataset.k, s = b.dataset.s; const c = cyc(k); if (!c || c.before) return; const day = planDayF(c.w, c.di, k); const cur = day.jidla[s]; const R = RX();
  const base = _35planDayF(c.w, c.di, k).jidla[s]; const wasBox = (_35planDayF(c.w, c.di, k).z_varky || []).includes(s);
  const X = swapCtx(k, s);
  const L = JD.recepty.filter(r => groupOf(r.kod) === groupOf(cur) && r.kod !== cur).map(r => ({ r, w: swapWarn(k, s, r), ...swapScore(X, r) }))
    .sort((a, b) => (a.w.length - b.w.length) || (b.sc - a.sc));
  const top = L.filter(x => !x.w.length && x.sc > 0.05 && x.why.length).slice(0, 3); const rest = L.filter(x => !top.includes(x));
  const gapTxt = Object.entries(X.gaps).sort((a, b) => a[1].p - b[1].p).slice(0, 3).map(([x, g]) => `${MIC_NM[x] || x} ${Math.round(g.p * 100)} %`);
  const ctx = [gapTxt.length ? `Za 7 dní chybí: ${gapTxt.join(', ')}` : 'Mikroživiny za 7 dní v pořádku', X.fermOther ? 'ferment ten den máš' : 'ten den chybí ferment', `ryba tento týden ${X.fish}×`].join(' · ');
  const item = ({ r, w, why }, star) => `<button class="li" data-a="f-swapset" data-k="${k}" data-s="${s}" data-v="${r.kod}"><div class="t"><b>${star ? '<span class="swst">Doporučeno</span>' : ''}${esc(r.nazev)}</b><small>${r0(r.hodnoty_porce.kcal)} kcal · B ${r0(r.hodnoty_porce.bilkoviny_g)} g${why.length ? ` · <span class="swy">${esc(why.join(', '))}</span>` : ''}${w.length ? ` · <span style="color:var(--down)">${esc(w.join(', '))}</span>` : ''}</small></div></button>`;
  sheet(`<h2>Vyměnit ${({ snidane: 'snídani', obed: 'oběd', svacina: 'svačinu', vecere: 'večeři', pate_jidlo: 'páté jídlo' })[s]}</h2><p class="mut" style="margin:4px 0 0">${flong(k)} · teď ${esc(R[cur].nazev)}</p>
    <p class="swctx">${esc(ctx)}</p>
    ${wasBox ? '<p class="whint" style="margin-top:10px">Tohle jídlo je z várky – várku uvaříš stejně, porce půjde do mrazáku.</p>' : ''}
    <div class="list" style="margin-top:12px">${base !== cur ? `<button class="li" data-a="f-swapset" data-k="${k}" data-s="${s}" data-v=""><div class="t"><b>Vrátit původní</b><small>${esc(R[base].nazev)}</small></div></button>` : ''}
    ${top.map(x => item(x, 1)).join('')}${top.length && rest.length ? '<p class="lbl" style="margin:14px 2px 6px">Ostatní</p>' : ''}${rest.map(x => item(x, 0)).join('')}</div>
    <div class="actions"><button class="btn" data-a="close">Zrušit</button></div>`);
};
// ruční výměna jídla má vždy přednost (dřív ji u svačiny přebilo pravidlo trénink/volno)
const _74pd = planDayF;
planDayF = function (w, di, k) {
  const d = _74pd.apply(this, arguments); if (!d || !k) return d; const sw = (FX().swaps || {})[k]; if (!sw) return d; const R = RX();
  Object.entries(sw).forEach(([s, kod]) => { if (!(s in d.jidla) || d.jidla[s] === kod || !R[kod]) return; const old = R[d.jidla[s]];
    if (old) addN(d.soucet_dne, old.hodnoty_porce, -1); addN(d.soucet_dne, R[kod].hodnoty_porce); d.jidla[s] = kod; if (d.upMeal) d.upMeal = d.upMeal.filter(m => m.slot !== s); });
  return d;
};
