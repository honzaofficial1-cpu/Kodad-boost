// ===================== v2.68: vyhlazený trend váhy, krok po stabilní odchylce, adaptivní výdej, mikroživiny ze snědeného, sodík, box =====================
// ---------- trend váhy: exponenciální průměr (α 0,1 ≈ posledních 10–20 dní) ----------
function wTrend(upTo = today()) {
  const W = Object.entries(BD().days).filter(([k, d]) => d.weight != null && k <= upTo).sort((a, b) => a[0] < b[0] ? -1 : 1); if (!W.length) return {};
  const T = {}; let t = W[0][1].weight; let i = 0;
  for (let k = W[0][0]; k <= upTo; k = dkey(addDays(pdate(k), 1))) { if (i < W.length && W[i][0] === k) { t += 0.1 * (W[i][1].weight - t); i++; } T[k] = t; }
  return T;
}
// sklon trendu za posledních n dní (kg/týden) lineární regresí
function trendPace(n = 28) {
  const T = wTrend(); const P = []; for (let i = 0; i < n; i++) { const k = dkey(addDays(pdate(today()), -i)); if (T[k] != null) P.push([-i, T[k]]); }
  const raw = lastDays(n).filter(k => BD().days[k]?.weight != null).length; if (P.length < 14 || raw < 8) return null;
  const m = P.length, mx = P.reduce((a, p) => a + p[0], 0) / m, my = P.reduce((a, p) => a + p[1], 0) / m;
  const sl = P.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / P.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  return { kgW: sl * 7, now: T[today()] ?? P[0][1], days: P.length, raw };
}

// ---------- hodnocení po 2 týdnech z trendu; krok jen při stabilní odchylce (obě poloviny stejným směrem) ----------
const _86ev = evalData;
evalData = function () {
  const E = _86ev(); if (!E || !E.evals.length) return E; const T = wTrend(); const end = m => T[dkey(addDays(pdate(m), 6))];
  const [plo, phi] = PH().pasmo_procent_hmotnosti_za_2_tydny || [0.3, 0.5];
  E.evals.forEach(x => {
    const a = end(x.from), b = end(x.mon), mid = end(dkey(addDays(pdate(x.mon), -7))); if (a == null || b == null) return;
    x.raw = x.ch; x.ch = b - a; x.lo = b * plo / 100; x.hi = b * phi / 100; x.z = x.ch < x.lo ? 'pod' : x.ch > x.hi ? 'nad' : 'v';
    x.pct = x.ch / b * 100; x.z2 = x.pct < 0.1 ? 'stoji' : x.pct > 1 ? 'vysoko' : null;
    if (mid != null) { const zh = d => d < x.lo / 2 ? 'pod' : d > x.hi / 2 ? 'nad' : 'v'; x.stable = zh(mid - a) === x.z && zh(b - mid) === x.z; } else x.stable = false;
    x.trend = 1;
  });
  return E;
};
const _86rec = recommend;
recommend = function (E) {
  let out = _86rec(E); if (!E || !E.evals.length || isCalib()) return out; out = Array.isArray(out) ? out : [out];
  const L = E.evals[E.evals.length - 1]; if (!L.trend) return out; const big = out.filter(x => x.k === 'big');
  const pc = `${sgn(Math.round(L.pct * 100) / 100).replace('.', ',')} % za 2 týdny podle vyhlazeného trendu`;
  if (L.z === 'v') return [...big, ...out.filter(x => x.k === 'ok' || x.k === 'check'), ...(out.some(x => x.k === 'ok' || x.k === 'check') ? [] : [{ t: 'Beze změny, jde to dobře', d: `Trend ${pc}, v cílovém pásmu.`, k: 'ok' }])];
  if (!L.stable) return [...big, { t: 'Zatím beze změny', d: `Trend ${pc}, ale v jednom z obou týdnů šel jinak. Krok měním, až odchylka vydrží celé 2 týdny.`, k: 'idle' }];
  const up = L.z === 'pod'; const s = up ? 1 : -1; const key = L.mon + ':trend';
  return [...big, { t: up ? 'Přidej 1 krok (+100 kcal)' : 'Uber 1 krok (−100 kcal)', d: `Trend ${pc}, oba týdny ${up ? 'pod' : 'nad'} pásmem ${nf(PH().pasmo_procent_hmotnosti_za_2_tydny?.[0] ?? 0.3, 1)}–${nf(PH().pasmo_procent_hmotnosti_za_2_tydny?.[1] ?? 0.5, 1)} %.`, k: up ? 'up' : 'down', steps: [s], rec: key, ok: (F().recOk || {})[key] }];
};

// ---------- kolik kcal reálně snědeno ----------
function stepAt(k) { const f = F(); const L = (f.stepLog || []).filter(x => x.d <= k); return L.length ? L[L.length - 1].to : (f.stepLog?.[0]?.from ?? f.step); }
function eatenKcal(k) {
  const c = cyc(k); if (!c || c.before) return null; const e = FX().eaten[k] || {}; if (!Object.values(e).some(Boolean)) return null;
  const day = planDayF(c.w, c.di, k); if (!day) return null; const st = stepAt(k); const tot = dayTotals(day, st).kcal; const M = stepMods(st, day); const R = RX(); let miss = 0;
  SLOTS.forEach(([s]) => { const r = R[day.jidla[s]]; if (!r || e[s] === 'ok') return; miss += r.hodnoty_porce.kcal + (M[s] || []).reduce((a, m) => a + nutOf(m.surovina, m.g).kcal, 0); });
  return Math.round(tot - miss);
}
// ---------- adaptivní výdej (TDEE): příjem − změna trendu × 7 700 kcal/kg ----------
function tdee(n = 28) {
  const T = wTrend(); const K = lastDays(n + 1).slice(1); const I = K.map(eatenKcal).filter(x => x != null);
  const a = T[K[K.length - 1]], b = T[K[0]]; if (I.length < 10 || a == null || b == null) return null;
  const raw = K.filter(k => BD().days[k]?.weight != null).length; if (raw < 8) return null;
  const inK = I.reduce((s, x) => s + x, 0) / I.length; const dKg = (b - a) / (n - 1); const out = inK - dKg * 7700;
  return { out: Math.round(out / 10) * 10, inK: Math.round(inK), kgW: dKg * 7, nI: I.length, n };
}
function trendHTML() {
  const p = trendPace(28); const t = tdee(28); if (!p && !t) return '';
  const kgS = x => `${x >= 0 ? '+' : '−'}${nf(Math.abs(x), 2)}`;
  return `<section class="trd"><div class="lbl" style="margin:0 2px 10px">Trend a výdej</div><div class="trdg">
    ${p ? `<div><span>Trend váhy</span><b>${nf(p.now, 1)} kg</b><small>${kgS(p.kgW)} kg/týden za ${p.days} dní</small></div>` : '<div><span>Trend váhy</span><b>–</b><small>aspoň 8 vážení za 4 týdny</small></div>'}
    ${t ? `<div><span>Skutečný výdej</span><b>~${thou(t.out)} kcal</b><small>jíš Ø ${thou(t.inK)} kcal (${t.nI} dní)</small></div>` : '<div><span>Skutečný výdej</span><b>–</b><small>odškrtávej jídla aspoň 10 dní</small></div>'}</div>
    <p class="mut" style="font-size:12.5px;margin:10px 2px 0;line-height:1.4">Trend vyhlazuje denní výkyvy (voda, sůl, stolice). Výdej počítám z toho, co jsi opravdu odškrtl, včetně jídel mimo plán, a z toho, jak se hýbe trend. Neodškrtnuté jídlo beru jako nesnědené.</p></section>`;
}
const _86vy = XV['f-vyvoj'];
XV['f-vyvoj'] = function () { const h = _86vy(); const box = trendHTML(); if (!box) return h; const i = h.indexOf('<section class="vhl">'); const j = i >= 0 ? i : h.indexOf('<div class="pokplan">'); return j < 0 ? h : h.slice(0, j) + box + h.slice(j); };

// ---------- mikroživiny ze snědeného: minulé dny jen odškrtnutá jídla, dnes odškrtnutá + zbytek plánu ----------
const _86mf = microFood;
microFood = function (k) {
  const t = _86mf(k); if (!t) return t; const e = FX().eaten[k] || {}; const any = Object.values(e).some(Boolean); if (!any && k < today()) return null;
  const c = cyc(k); const day = planDayF(c.w, c.di, k); const R = RX(); const M = stepMods(F().step, day); const sub = SUBS();
  SLOTS.forEach(([s]) => { const r = R[day.jidla[s]]; if (!r) return; const skip = k < today() ? e[s] !== 'ok' : e[s] === 'jinak'; if (!skip) return;
    r.suroviny.forEach(i => { const sw = sub[`${k}|${s}|${i.surovina}`]; if (sw) micAdd(t, sw.to, -sw.g); else micAdd(t, i.surovina, -(i.g || 0)); }); (M[s] || []).forEach(m => micAdd(t, m.surovina, -m.g)); });
  Object.keys(t).forEach(x => { if (t[x] < 0) t[x] = 0; }); return t;
};
// box ani sodík se nepřepočítávají: jídlo jde jen podle plánu
(function () { const f = F(); if (f.boxBuf) { delete f.boxBuf; save(true); } })();
