// ===================== v2.56: výhled – kde budu za 1–6 měsíců (váha, krok, kcal) =====================
let vhM = 2, vhT = null; // horizont v měsících, tempo: 'akt' | 'plan'
function vhPace() {
  const t = today(); const P = []; for (let i = 0; i < 28; i++) { const k = dkey(addDays(pdate(t), -i)); const w = BD().days[k]?.weight; if (w != null) P.push([-i, w]); }
  if (P.length < 6 || (P[0][0] - P[P.length - 1][0]) < 14) return null;
  const n = P.length, mx = P.reduce((a, p) => a + p[0], 0) / n, my = P.reduce((a, p) => a + p[1], 0) / n;
  const sl = P.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / P.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  const res = P.reduce((a, p) => a + (p[1] - (my + sl * (p[0] - mx))) ** 2, 0); const se = n > 2 ? Math.sqrt(res / (n - 2) / P.reduce((a, p) => a + (p[0] - mx) ** 2, 0)) * 7 : 0;
  return { kgW: sl * 7, se, n, days: P[0][0] - P[P.length - 1][0] };
}
function vhBase() { const t = today(); const L = []; for (let i = 0; i < 7; i++) { const w = BD().days[dkey(addDays(pdate(t), -i))]?.weight; if (w != null) L.push(w); }
  if (L.length) return L.reduce((a, b) => a + b, 0) / L.length; const all = Object.entries(BD().days).filter(([, d]) => d.weight != null).sort((a, b) => a[0] < b[0] ? 1 : -1); return all[0]?.[1].weight ?? null; }
let VH_KS = 0.045; // +1 krok ≈ +0,03–0,06 kg/týden (adaptace, NEAT); střed 0,045
function vhSim(w0, kgW, months, adj) {
  const f = F(); const [lo, hi] = PH().pasmo_procent_hmotnosti_za_2_tydny || [0.3, 0.5]; const KG_STEP = VH_KS;
  const end = addMo(today(), months); const cal = dkey(addDays(pdate(F().calStart || today()), 28)); const objem = F().calStart || today();
  let step = today() < STEP0 ? 0 : f.step; let pace = kgW + (adj ? (step - f.step) * KG_STEP : 0); let w = w0; const rows = []; let prevZ = null;
  for (let d = dkey(addDays(pdate(today()), 1)); d <= end; d = dkey(addDays(pdate(d), 1))) {
    w += pace / 7;
    if (d >= cal && daysBetween(cal, d) % 14 === 0) { const pct = pace * 2 / w * 100; let ch = 0; const m2 = addMo(objem, 1) <= d;
      const z = pct < 0.1 ? 'stoji' : pct < lo ? 'pod' : pct > 1 && m2 ? 'vysoko' : pct > hi ? 'nad' : 'v';
      if (z === 'stoji') ch = 1; else if (z === 'vysoko') ch = -1; else if (z === 'pod' && prevZ === 'pod') ch = 1; else if (z === 'nad' && ['nad', 'vysoko'].includes(prevZ)) ch = -1;
      const ns = Math.max(stepMin(), Math.min(stepMax(), step + ch)); pace += (ns - step) * KG_STEP; step = ns; prevZ = ch ? null : z;
      rows.push({ d, w, step, kcal: stepAvg(step), pct, ch }); } }
  return { w, step, kcal: stepAvg(step), rows, end };
}
function vyhledHTML() {
  const w0 = vhBase(); if (w0 == null) return '';
  const pc = vhPace(); const [lo, hi] = PH().pasmo_procent_hmotnosti_za_2_tydny || [0.3, 0.5];
  const mode = vhT || (pc ? 'akt' : 'plan'); const planKgW = w0 * ((lo + hi) / 2) / 100 / 2;
  const kgW = mode === 'akt' && pc ? pc.kgW : planKgW; const adj = mode === 'akt' && !!pc && today() < STEP0 && F().step !== 0; vhM = Math.min(vhM, 3); const se = pc?.se || 0;
  VH_KS = 0.03; const Slo = vhSim(w0, kgW - se, vhM, adj); VH_KS = 0.06; const Shi = vhSim(w0, kgW + se, vhM, adj); VH_KS = 0.045; const S = vhSim(w0, kgW, vhM, adj);
  const wLo = Math.min(Slo.w, Shi.w), wHi = Math.max(Slo.w, Shi.w); const f = F(); const nowStep = today() < STEP0 ? 0 : f.step;
  const kgS = x => `${x >= 0 ? '+' : '−'}${nf(Math.abs(x), 2)}`;
  const chips = (a, list, cur) => list.map(([v, l]) => `<button class="chip ${cur === v ? 'on' : ''}" data-a="${a}" data-v="${v}">${l}</button>`).join('');
  return `<section class="vhl"><div class="lbl" style="margin:0 2px 10px">Výhled</div>
    <div class="chips">${chips('vh-m', [[1, '4 týdny'], [2, '8 týdnů'], [3, '12 týdnů']], vhM)}</div>
    <div class="chips" style="margin-top:8px">${chips('vh-t', [['akt', 'Aktuální tempo'], ['plan', 'Tempo podle plánu']], mode)}</div>
    <div class="vhbig"><div><span>Váha ${fday(S.end)}</span><b>~${nf(S.w, 1)} kg</b><small>spíš ${nf(wLo, 1)}–${nf(wHi, 1)} kg · teď ${nf(w0, 1)} kg</small></div>
      <div><span>Jídlo ${fday(S.end)}</span><b>~${thou(S.kcal)} kcal</b><small>krok ${sgn(S.step)}${S.step !== nowStep ? ` · teď krok ${sgn(nowStep)} (${thou(stepAvg(nowStep))})` : ' · beze změny'}</small></div></div>
    <p class="vhn">${mode === 'akt' && pc ? `Aktuální tempo ${kgS(pc.kgW)} kg/týden (${nf(pc.kgW * 2 / w0 * 100, 2)} % za 2 týdny) podle ${pc.n} vážení za ${pc.days} dní${adj ? `, změřené na kroku ${sgn(F().step)}. Od 3. 12. je krok 0 (+${thou(stepAvg(0) - stepAvg(F().step))} kcal), proto počítám s tempem ${kgS(kgW + (0 - F().step) * 100 / 1100)} kg/týden` : ''}.` : mode === 'akt' ? 'Na aktuální tempo je málo vážení (aspoň 6 za 2 týdny) – počítám tempem podle plánu.' : `Tempo podle plánu: střed pásma ${nf((lo + hi) / 2, 1)} % za 2 týdny ≈ ${kgS(planKgW)} kg/týden.`}
      Krok mění pravidla hodnocení (po kalibraci každé 2 týdny); 1 krok navíc počítám jako +0,03 až 0,06 kg/týden, protože tělo část kalorií navíc spálí pohybem a adaptací. Rozmezí ukazuje, kam to nejspíš dopadne, rozhoduje skutečný trend.</p>
    ${S.rows.length ? `<div class="vht"><div class="vhr h"><span>Hodnocení</span><span>Váha</span><span>Krok</span><span>kcal</span></div>${S.rows.map(r => `<div class="vhr ${r.ch ? 'chg' : ''}"><span>${fday(r.d)}</span><span>${nf(r.w, 1)}</span><span>${sgn(r.step)}${r.ch ? ` <i>${r.ch > 0 ? '↑' : '↓'}</i>` : ''}</span><span>${thou(r.kcal)}</span></div>`).join('')}</div>` : `<p class="vhn">Do ${fday(S.end)} ještě neproběhne žádné hodnocení (kalibrace do ${fday(dkey(addDays(pdate(F().calStart || today()), 28)))}).</p>`}
  </section>`;
}
A['vh-m'] = b => { vhM = +b.dataset.v; const y = $('#app').scrollTop; render(); $('#app').scrollTop = y; };
A['vh-t'] = b => { vhT = b.dataset.v; const y = $('#app').scrollTop; render(); $('#app').scrollTop = y; };
const _70vy = XV['f-vyvoj'];
XV['f-vyvoj'] = function () {
  const h = _70vy(); const box = vyhledHTML(); if (!box) return h;
  const i = h.indexOf('<div class="pokplan">'); if (i >= 0) return h.slice(0, i) + box + h.slice(i);
  const j = h.lastIndexOf('</div>' + tabs()); return j < 0 ? h : h.slice(0, j) + box + h.slice(j);
};
