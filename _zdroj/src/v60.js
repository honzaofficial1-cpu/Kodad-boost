// ===================== v2.46: plán 3.3 – doporučení ⭐, ferment v Dnes, hodnocení chuti, váha + WHOOP, mikroživiny jako pruhy, náhrada s přepočtem =====================

// ---------- den si pamatuje datum (kvůli doplňkům a náhradám v součtech) ----------
const _60pd = planDayF;
planDayF = function (w, di, k) { const d = _60pd.apply(this, arguments); if (d) Object.defineProperty(d, '_k', { value: k, enumerable: false, configurable: true }); return d; };
const SUBS = () => { const f = F(); f.subs = f.subs || {}; return f.subs; };          // 'k|slot|surovina' → { to, g }
const FEX = () => { const f = F(); f.fermEx = f.fermEx || {}; f.fermOk = f.fermOk || {}; return f; };
const _60dt = dayTotals;
dayTotals = function (day, step) {
  const t = _60dt.apply(this, arguments); const k = day && day._k; if (!k) return t;
  Object.entries(SUBS()).forEach(([key, v]) => { const [kk, s, sur] = key.split('|'); if (kk !== k) return; const r = RX()[day.jidla[s]]; const i = r && r.suroviny.find(x => x.surovina === sur); if (!i) return; addN(t, nutOf(sur, i.g), -1); addN(t, nutOf(v.to, v.g)); });
  const V = PN().ferment?.volitelne; if (V && FEX().fermEx[k]) addN(t, nutOf(V.surovina, V.g));
  return t;
};
// mikroživiny dne: náhrady a kysané zelí navíc
const _60mf = microFood;
microFood = function (k) {
  const t = _60mf(k); if (!t) return t; const c = cyc(k); const day = c && !c.before ? planDayF(c.w, c.di, k) : null;
  Object.entries(SUBS()).forEach(([key, v]) => { const [kk, s, sur] = key.split('|'); if (kk !== k || !day) return; const r = RX()[day.jidla[s]]; const i = r && r.suroviny.find(x => x.surovina === sur); if (!i) return; micAdd(t, sur, -i.g); micAdd(t, v.to, v.g); });
  const V = PN().ferment?.volitelne; if (V && FEX().fermEx[k]) micAdd(t, V.surovina, V.g);
  return t;
};

// ---------- A) doporučení ⭐ ----------
const DOP = () => JD.doporuceni || [];
const dopFor = (r, i) => DOP().filter(d => { const p = d.plati_pro || {}; if (i) return (p.suroviny || []).includes(i.surovina) || (p.skupina && p.skupina === i.skupina); return (p.recepty || []).includes(r.kod) && !(p.suroviny || []).some(s => r.suroviny.some(x => x.surovina === s)); });
const dopHTML = d => `<div class="dop"><p class="dopt">⭐ ${esc(d.nazev)}</p><p>${esc(d.co)}</p><p><b>Proč:</b> ${esc(d.proc)}</p>${(d.benefity || []).length ? `<p><b>Benefity:</b></p><ul>${d.benefity.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${d.jak ? `<p><b>Jak:</b> ${esc(d.jak)}</p>` : ''}</div>`;
A['r-dop'] = b => { const el = document.getElementById('rd-' + b.dataset.v); if (el) el.hidden = !el.hidden; };
// v detailu jídla: ⭐ u suroviny / u receptu, „Použít“ u náhrady, průměr chuti
const _60rcp = rcpHTML;
rcpHTML = function () {
  let h = _60rcp(); const r = RX()[rcp.id]; if (!r) return h;
  const T = (F().taste || {})[r.kod] || []; if (T.length) h = h.replace('<p class="rk">', `<p class="rtaste">Chuť ${nf(T.reduce((a, x) => a + x.v, 0) / T.length, 1)}/5 · ${T.length}× hodnoceno</p><p class="rk">`);
  const RD = dopFor(r); if (RD.length) h = h.replace('<div class="rsh">', `<div class="rdops">${RD.map(d => `<button class="rdopb" data-a="r-dop" data-v="R${d.id}">⭐ ${esc(d.nazev)}</button><div id="rd-R${d.id}" hidden>${dopHTML(d)}</div>`).join('')}</div><div class="rsh">`);
  // ⭐ u surovin
  r.suroviny.forEach((i, idx) => {
    const D = dopFor(r, i); const key = ingSorted(r).find(x => x.i === i)?.n; if (key == null) return; const kk = String(key);
    if (D.length) {
      h = h.replace(new RegExp(`(<button class="rinf" data-a="r-why" data-v="${kk}"[^>]*>i</button>)`), `$1<button class="rstar" data-a="r-dop" data-v="${kk}" aria-label="Doporučení">⭐</button>`);
      h = h.replace(`<div class="rwhy" id="rw-${kk}" hidden>`, `<div class="rwhy rdopw" id="rd-${kk}" hidden>${D.map(dopHTML).join('')}</div><div class="rwhy" id="rw-${kk}" hidden>`);
    }
    // náhrada s přepočtem: tlačítko Použít u „Když nemáš“
    if (rcp.k && rcp.s) {
      const sub = SUBS()[`${rcp.k}|${rcp.s}|${i.surovina}`];
      h = h.replace(new RegExp(`(<div class="rwhy" id="rw-${kk}" hidden>[\\s\\S]*?<div class="fsw2"><p class="t">Když nemáš</p>)([\\s\\S]*?)(</div>)`), (m, a, rows, z) => a + rows.replace(/<p class="r"><span>([^<]*)<\/span><span class="g">(\d+) (g|ml)<\/span><\/p>/g, (mm, nm, g) => {
        const to = Object.keys(JD.suroviny).find(x => SUR(x).nazev.split(' (')[0].replace(/,\s*syrov[éá]$/, '') === nm); if (!to) return mm;
        const on = sub && sub.to === to; return `<p class="r"><span>${nm}</span><span class="g">${g} g</span><button class="ruse ${on ? 'on' : ''}" data-a="r-use" data-s="${esc(i.surovina)}" data-to="${to}" data-g="${g}">${on ? 'Použito' : 'Použít'}</button></p>`;
      }) + z);
      if (sub) h = h.replace(new RegExp(`(<div class="rr" data-ck="${kk}">[\\s\\S]*?<span class="nm">)([^<]*)(</span>)`), `$1${esc(rName(sub.to))}$3`).replace(new RegExp(`(<div class="rr" data-ck="${kk}">[\\s\\S]*?<b>)([^<]*)(</b></div>)`), `$1${Math.round(sub.g * rcp.n)} g$3`);
    }
  });
  return h;
};
A['r-use'] = b => { const key = `${rcp.k}|${rcp.s}|${b.dataset.s}`; const S2 = SUBS(); if (S2[key] && S2[key].to === b.dataset.to) delete S2[key]; else S2[key] = { to: b.dataset.to, g: +b.dataset.g }; save(true); rcpDraw(true); toast(S2[key] ? 'Náhrada použita, jídlo přepočítané' : 'Zpět na původní'); };
// kalorie v hlavičce receptu s náhradou
const _60rd = rcpData;
rcpData = function (r, k, s) { const d = _60rd.apply(this, arguments); if (!k || !s) return d; Object.entries(SUBS()).forEach(([key, v]) => { const [kk, ss, sur] = key.split('|'); if (kk !== k || ss !== s) return; const i = r.suroviny.find(x => x.surovina === sur); if (!i) return; addN(d.tot, nutOf(sur, i.g), -1); addN(d.tot, nutOf(v.to, v.g)); }); return d; };

// ---------- B) ferment v Dnes + C) hodnocení chuti + tip dne ----------
function fermSources(k) {
  const c = cyc(k); if (!c || c.before) return []; const day = planDayF(c.w, c.di, k); const R = RX(); const out = [];
  SLOTS.forEach(([s, l]) => { const r = R[day.jidla[s]]; const i = r && r.suroviny.find(x => FERM.includes(x.surovina)); if (i) out.push({ s, l, nazev: rName(i.surovina).toLowerCase() }); });
  (day.upravy || []).filter(u => FERM.includes(u.surovina) && u.g > 0).forEach(u => out.push({ s: 'obed', l: 'Oběd', nazev: `${rName(u.surovina).toLowerCase()} ${u.g} ml (úprava dne)` }));
  return out;
}
function fermRow(k) {
  const src = fermSources(k); if (!src.length) return ''; const e = (FX().eaten[k] || {}); const f = FEX();
  const ok = src.find(x => e[x.s] === 'ok'); const miss = src.every(x => e[x.s] === 'jinak'); const man = f.fermOk[k];
  const done = !!ok || man; const V = PN().ferment?.volitelne; const ex = f.fermEx[k];
  const txt = ok ? `Ferment ✓ – ${ok.nazev} (${ok.l.toLowerCase()})` : man ? 'Ferment ✓ – doplněno ručně' : miss ? 'Ferment – jídlo s ním jsi nesnědl' : `Ferment – ${src.map(x => `${x.nazev} (${x.l.toLowerCase()})`).join(', ')}`;
  return `<div class="ferm"><button class="fermr ${done ? 'on' : ''}" data-a="ferm-ok" data-k="${k}" ${ok ? 'disabled' : ''}><i class="cbx"></i><span>${esc(txt)}</span></button>
    ${miss && !man ? '<p class="fermt">Doplň: kefír 100 ml nebo kysané zelí 75 g, pak klepni na kolečko.</p>' : ''}
    ${V ? `<button class="fermx ${ex ? 'on' : ''}" data-a="ferm-ex" data-k="${k}">⭐ ${ex ? 'Snědeno' : 'Navíc'}: ${esc(rName(V.surovina).toLowerCase())} ${V.g} g${ex ? ` · +${r0(nutOf(V.surovina, V.g).kcal)} kcal` : ' (nepasterované, volitelné)'}</button>` : ''}</div>`;
}
A['ferm-ok'] = b => { const f = FEX(); f.fermOk[b.dataset.k] = !f.fermOk[b.dataset.k]; if (!f.fermOk[b.dataset.k]) delete f.fermOk[b.dataset.k]; save(); render(); };
A['ferm-ex'] = b => { const f = FEX(); f.fermEx[b.dataset.k] = !f.fermEx[b.dataset.k]; if (!f.fermEx[b.dataset.k]) delete f.fermEx[b.dataset.k]; save(); render(); };
function tipDne(k) { const L = DOP().filter(d => d.plati_pro && d.plati_pro.vse); if (!L.length) return ''; const d = L[Math.floor(toU(k) / 864e5) % L.length]; return `<details class="tipd"><summary>⭐ Tip dne: ${esc(d.nazev)}</summary>${dopHTML(d)}</details>`; }
const _60den = XV['f-den'];
XV['f-den'] = function () {
  let h = _60den(); const k = view.d || today(); const c = cyc(k); if (!c || c.before) return h;
  const add = fermRow(k) + tipDne(k);
  const i = h.indexOf('<div class="fsec"><div class="lbl fsuph">'); return i < 0 ? h.replace('</div>' + tabs(), add + '</div>' + tabs()) : h.slice(0, i) + add + h.slice(i);
};
// hodnocení chuti po ✓ (nepovinné)
const TASTE = () => { const f = F(); f.taste = f.taste || {}; f.tasteDay = f.tasteDay || {}; return f; };
function tastePaint() {
  if (view.n !== 'f-den') return; const k = view.d || today(); const e = FX().eaten[k] || {}; const T = TASTE();
  $$('.fmeal[data-s]').forEach(m => {
    const s = m.dataset.s; if (e[s] !== 'ok' || m.nextElementSibling?.classList.contains('tst')) return; const id = m.dataset.id; const v = T.tasteDay[`${k}|${s}`];
    if (v === 0) return; // přeskočeno
    m.insertAdjacentHTML('afterend', `<div class="tst" data-s="${s}"><span>${v ? 'Chuť' : 'Jak chutnalo?'}</span>${[1, 2, 3, 4, 5].map(n => `<button class="${v === n ? 'on' : ''}" data-a="taste" data-id="${id}" data-s="${s}" data-v="${n}">${n}</button>`).join('')}${v ? '' : `<button class="sk" data-a="taste" data-id="${id}" data-s="${s}" data-v="0">přeskočit</button>`}</div>`);
  });
}
A.taste = b => { const k = view.d || today(); const T = TASTE(); const v = +b.dataset.v; const key = `${k}|${b.dataset.s}`; const id = b.dataset.id;
  const L = T.taste[id] = (T.taste[id] || []).filter(x => !(x.d === k && x.s === b.dataset.s)); if (v) L.push({ d: k, s: b.dataset.s, v }); if (!L.length) delete T.taste[id];
  T.tasteDay[key] = v; save(); const y = $('#app').scrollTop; render(); $('#app').scrollTop = y; };
const _60render = render;
render = function () { _60render.apply(this, arguments); tastePaint(); };

// ---------- D) report: regenerace a chuť ----------
const _60rep = XV['f-report'];
XV['f-report'] = function () {
  let h = _60rep(); const mon = repMon(); const ks = [...Array(7)].map((_, i) => dkey(addDays(pdate(mon), i)));
  const W7 = ks.map(wDay).filter(Boolean); const sl = avgOf(W7.map(x => x.sleepH)), rc = avgOf(W7.map(x => x.rec)); const low = W7.filter(x => x.rec != null && x.rec < 33).length;
  let run = 0, run3 = false; ks.forEach(k => { const w = wDay(k); if (w && w.rec != null && w.rec < 33) { run++; if (run >= 3) run3 = true; } else run = 0; });
  const warn = (sl != null && sl < 7) || run3;
  const reg = `<div class="rsec"><div class="rlbl">Regenerace · WHOOP</div><div class="r3"><div><span>Spánek Ø</span><b>${sl != null ? nf(sl, 1) + ' h' : '–'}</b></div><div><span>Recovery Ø</span><b>${rc != null ? r0(rc) + ' %' : '–'}</b></div><div><span>Dny pod 33 %</span><b>${W7.length ? low : '–'}</b></div></div>${warn ? '<p class="rwarn">Regenerace nízká – nehodnoť tento týden tempo nabírání podle váhy samotné.</p>' : ''}</div>`;
  const T = TASTE().taste; const bad = Object.entries(T).map(([id, L]) => ({ id, n: L.length, a: L.reduce((s, x) => s + x.v, 0) / L.length })).filter(x => x.n >= 2 && x.a < 3.5).sort((a, b) => a.a - b.a).slice(0, 3);
  const ch = `<div class="rsec"><div class="rlbl">Chuť</div>${bad.length ? bad.map(x => `<div class="rkv"><span>${esc(RX()[x.id]?.nazev || x.id)}</span><b>${nf(x.a, 1)}/5</b><small>${x.n}× hodnoceno · probrat s Claudem</small></div>`).join('') : '<p class="rmut">Žádné jídlo pod 3,5 (aspoň 2 hodnocení).</p>'}</div>`;
  const i = h.lastIndexOf('<button class="rnote"'); return i < 0 ? h : h.slice(0, i) + reg + ch + h.slice(i);
};

// ---------- D) Pokrok: Váha a regenerace ----------
function vahaRegen() {
  const days = [...Array(42)].map((_, i) => dkey(addDays(new Date(), i - 41))); const BDd = (BD().days || {});
  const ma = days.map((k, i) => { const v = days.slice(Math.max(0, i - 6), i + 1).map(x => BDd[x]?.weight).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; });
  if (ma.every(v => v == null)) return '';
  const W = 330, H = 120, H2 = 70, P = 6; const vs = ma.filter(v => v != null); const lo = Math.min(...vs) - .2, hi = Math.max(...vs) + .2;
  const X = i => P + i * (W - 2 * P) / (days.length - 1), Y = v => 8 + (H - 22) * (1 - (v - lo) / (hi - lo));
  const pts = ma.map((v, i) => v == null ? null : `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).filter(Boolean).join(' ');
  const bw = (W - 2 * P) / days.length * .38;
  const bars = days.map((k, i) => { const w = wDay(k); if (!w) return ''; const s = w.sleepH != null ? Math.min(10, w.sleepH) / 10 * (H2 - 14) : 0, r = w.rec != null ? w.rec / 100 * (H2 - 14) : 0;
    return `${s ? `<rect x="${(X(i) - bw).toFixed(1)}" y="${(H2 - 12 - s).toFixed(1)}" width="${bw.toFixed(1)}" height="${s.toFixed(1)}" class="bs"/>` : ''}${r ? `<rect x="${X(i).toFixed(1)}" y="${(H2 - 12 - r).toFixed(1)}" width="${bw.toFixed(1)}" height="${r.toFixed(1)}" class="${w.rec < 33 ? 'br lo' : 'br'}"/>` : ''}`; }).join('');
  const last = vs[vs.length - 1];
  return `<section class="vreg"><div class="lbl" style="margin:26px 2px 8px">Váha a regenerace · 6 týdnů</div>
    <p class="vsub">Čára = 7denní průměr ranní váhy${last ? ` · teď ${nf(last, 2)} kg` : ''}</p>
    <svg viewBox="0 0 ${W} ${H}" class="vrs"><polyline points="${pts}" fill="none" stroke="var(--hot)" stroke-width="2" stroke-linejoin="round"/><text x="${W}" y="10" text-anchor="end" class="vt">${nf(hi - .2, 1)} kg</text><text x="${W}" y="${H - 4}" text-anchor="end" class="vt">${nf(lo + .2, 1)} kg</text></svg>
    <svg viewBox="0 0 ${W} ${H2}" class="vrs">${bars}<text x="0" y="${H2 - 1}" class="vt">${fday(days[0]).replace(/^\S+ /, '')}</text><text x="${W}" y="${H2 - 1}" text-anchor="end" class="vt">dnes</text></svg>
    <p class="vleg2"><i class="bs"></i>spánek (h, max 10) <i class="br"></i>recovery (%) <i class="br lo"></i>pod 33 %</p></section>`;
}

// ---------- E) Mikroživiny: pruhy, 7 dní | Dnes ----------
const MIC_ORDER = ['vit_d_ug', 'jod_ug', 'selen_ug', 'zinek_mg', '|', 'vapnik_mg', 'horcik_mg', 'zelezo_mg', 'draslik_mg', '|', 'vit_a_ug', 'vit_c_mg', 'vit_e_mg', 'vit_k_ug', 'b12_ug', 'folat_ug', '|', 'epa_dha_g', '|', 'sodik_mg'];
const MIC_NM = { vit_d_ug: 'Vitamin D', jod_ug: 'Jód', selen_ug: 'Selen', zinek_mg: 'Zinek', vapnik_mg: 'Vápník', horcik_mg: 'Hořčík', zelezo_mg: 'Železo', draslik_mg: 'Draslík', vit_a_ug: 'Vitamin A', vit_c_mg: 'Vitamin C', vit_e_mg: 'Vitamin E', vit_k_ug: 'Vitamin K', b12_ug: 'Vitamin B12', folat_ug: 'Folát', epa_dha_g: 'EPA + DHA', sodik_mg: 'Sodík' };
const unitTx = u => u === 'ug' ? 'µg' : u;
function micStat(x, f, s, c) {
  const v = f + s, p = c.doporuceno ? v / c.doporuceno * 100 : 0;
  if (x === 'sodik_mg') return p <= 100 ? ['ok', 'ok'] : p <= 150 ? ['warn', 'mírně nad'] : ['bad', 'hodně nad'];
  if (c.horni_limit != null && !['vit_a_ug', 'folat_ug'].includes(x)) { const lv = x === 'horcik_mg' ? s : v; if (lv > c.horni_limit) return ['bad', 'nad limitem']; if (lv > c.horni_limit * .8) return ['warn', 'blízko limitu']; }
  return p < 70 ? ['bad', 'mezera'] : p < 100 ? ['warn', 'těsně pod'] : ['ok', 'ok'];
}
let micMode = '7';
function micCard() {
  const C = CIL(); if (!C) return ''; const t = today(); const keys = micMode === '1' ? [t] : [...Array(7)].map((_, i) => dkey(addDays(pdate(t), i - 6)));
  const D = microDays(keys); if (!D) return '';
  const K = (JD.kontrola_tydne || {}); const kt = z => [...(K.slabe || []), ...(K.preb || [])].find(x => x.zivina === z);
  const rows = MIC_ORDER.map(x => {
    if (x === '|') return '<div class="mcs"></div>'; const c = C[x]; if (!c) return ''; const f = D.food[x] || 0, s = D.supp[x] || 0; const pf = f / c.doporuceno * 100, ps = s / c.doporuceno * 100, p = Math.round(pf + ps);
    const [st, lab] = micStat(x, f, s, c); const cap = v => Math.max(0, Math.min(100, v / 2));
    const u = unitTx(c.jednotka); const fmt = v => micFmt(v, c.jednotka);
    return `<button class="mcr ${st}" data-a="mc-x" data-v="${x}"><span class="mcn">${MIC_NM[x] || x}</span><span class="mct"><i class="f" style="width:${cap(pf)}%"></i><i class="s" style="width:${Math.min(cap(ps), 100 - cap(pf))}%"></i><em></em></span><span class="mcp">${p} %<small>${lab}</small></span></button>
      <div class="mcd" id="mc-${x}" hidden>${fmt(f)} ${u} strava${s ? ` + ${fmt(s)} ${u} doplněk` : ''} / cíl ${fmt(c.doporuceno)} ${u}${c.horni_limit != null ? ` / limit ${fmt(c.horni_limit)} ${u}` : ''}${c.poznamka ? `<br><span class="mut">${esc(c.poznamka)}</span>` : ''}${kt(x) ? `<br>${esc(kt(x).reseni || '')}` : ''}</div>`;
  }).join('');
  return `<section class="micc" id="micc"><div class="mch"><b>Mikroživiny</b><div class="seg mseg"><button class="${micMode === '7' ? 'on' : ''}" data-a="mc-m" data-v="7">7 dní</button><button class="${micMode === '1' ? 'on' : ''}" data-a="mc-m" data-v="1">Dnes</button></div></div>
    ${rows}<p class="mcf">Odhad z databázových hodnot surovin. Doporučení EFSA jsou dlouhodobý průměr – sleduj hlavně 7 dní.</p></section>`;
}
A['mc-m'] = b => { micMode = b.dataset.v; const el = $('#micc'); if (el) el.outerHTML = micCard(); fixLight($('#app')); };
A['mc-x'] = b => { const el = document.getElementById('mc-' + b.dataset.v); if (el) el.hidden = !el.hidden; };
// Pokrok: váha + regenerace a mikroživiny nahoru pod souhrn; v Týdnu a Dnes už starý graf ne
const _60vy = XV['f-vyvoj'];
XV['f-vyvoj'] = function () { const h = _60vy(); const add = vahaRegen() + micCard(); const i = h.indexOf('<div class="pokplan">'); return i < 0 ? h : h.slice(0, i) + add + h.slice(i); };
microHTML = function () { return kontrolaHTML(); };
const _60den2 = XV['f-den'];
XV['f-den'] = function () { return _60den2().replace(/<details class="micday">[\s\S]*?Rozhoduje průměr týdne v Týdnu\.<\/p><\/details>/, ''); };
// Plán: přehled doporučení
const _60plan = XV['f-plan'];
XV['f-plan'] = function () { const h = _60plan(); const L = DOP(); if (!L.length) return h; const box = `<details class="micd"><summary>Doporučení ⭐<span class="chev">${ico('chevd')}</span></summary>${L.map(dopHTML).join('')}</details>`; const i = h.lastIndexOf('</div>' + tabs()); return i < 0 ? h : h.slice(0, i) + box + h.slice(i); };
