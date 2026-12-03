// ===================== v2.45: rotace podle pořadí + volno navíc · Upper 2 nově · objem a grafy v Tréninkových plánech · karta Dnešek =====================

// ---------- 1) jednorázově: Upper 2 podle zadání 30. 11., pec deck obouruč ----------
(function () {
  if (S.settings.migU2b) return;
  const lc = s => String(s || '').toLowerCase(); const by = n => S.exercises.find(e => lc(e.name) === lc(n));
  const pec = by('Pec deck') || by('Pec deck obouruč'); if (pec) { pec.name = 'Pec deck obouruč'; pec.uni = false; }
  const shOld = by('Tlaky na ramena na stroji, širší úchop'); const sm = by('Banded Smith shoulder press') || by('Tlak na ramena vsedě v multipressu');
  let shN = sm;
  if (!shN) { shN = { id: uid(), name: '', muscle: 'Přední delty', secondary: 'Triceps, boční delty', uni: false, inc: 2.5, sets: [], cues: [], tempo: '2-0-X-0', partials: false, note: '' }; S.exercises.push(shN); }
  shN.name = 'Tlak na ramena vsedě v multipressu'; shN.cues = ['Vsedě, opěrka kolmo', 'Bez odporových gum (výchozí)', 'Zpevněný trup, bez záklonu'];
  if (shOld) shN.sets = shOld.sets.map(c => ({ ...c })); else if (!shN.sets.length) shN.sets = [{ min: 5, max: 7, fail: false }, { min: 7, max: 9, fail: false }];
  const trOld = by('Tricepsová extenze nad hlavou na kladce jednoruč'); const db = by('One hand triceps DB overhead extensions') || by('Tricepsová extenze nad hlavou s jednoručkou jednoruč');
  let trN = db;
  if (!trN) { trN = { id: uid(), name: '', muscle: 'Triceps', secondary: '', uni: true, inc: 1, sets: [], cues: [], tempo: '2-0-X-0', partials: false, note: '' }; S.exercises.push(trN); }
  trN.name = 'Tricepsová extenze nad hlavou s jednoručkou jednoruč'; trN.muscle = 'Triceps'; trN.cues = ['Loket míří nahoru', 'Hluboké protažení za hlavou'];
  if (!S.sessions.some(s => s.end && s.entries.some(x => x.exId === trN.id))) trN.uni = true;
  if (trOld) trN.sets = trOld.sets.map(c => ({ ...c })); else if (!trN.sets.length) trN.sets = [{ min: 5, max: 7, fail: false }, { min: 7, max: 9, fail: false }];
  const t = S.templates.find(x => x.name === 'Upper 2');
  const ids = ['Rovný tlak v multipressu', 'T-bar s oporou hrudníku, úzký neutrální úchop', 'Upažování na stroji', 'Pullover na stroji', 'Tlak na ramena vsedě v multipressu', 'Pec deck obouruč', 'Incline curl', 'Tricepsová extenze nad hlavou s jednoručkou jednoruč', 'Reverse pec deck jednoruč'].map(n => by(n));
  if (t && ids.every(Boolean)) { t.ex = ids.map(e => e.id); t.n = {}; ids.forEach((e, i) => { t.n[e.id] = i === 8 ? 1 : 2; }); }
  S.settings.migU2b = 1; save(true);
})();

// ---------- 2) rotace podle pořadí: další trénink = po posledním dokončeném; volno navíc posune pořadí ----------
// p.seq = true · p.rest = { 'YYYY-MM-DD': 1 } (volno navíc)
(function () { const p = S.program; if (p && Array.isArray(p.cycle) && p.cycle.length && !p.seqSet) { p.seq = true; p.rest = p.rest || {}; p.seqSet = 1; save(true); } })();
let _seqMemo = { key: '', map: null };
function seqMap() {
  const p = prog(); const t = today(); const fin = finished(); const key = [t, p.start, fin.length, fin[0]?.id, Object.keys(p.rest || {}).join(','), p.cycle.map(c => c && c.tid).join(',')].join('|');
  if (_seqMemo.key === key) return _seqMemo.map;
  const L = p.cycle.length, map = {}; let pos = 0; const end = dkey(addDays(pdate(t), 60));
  const done = {}; fin.forEach(s => { if (!done[s.date]) done[s.date] = s; });
  for (let k = p.start; k <= end; k = dkey(addDays(pdate(k), 1))) {
    if ((p.rest || {})[k]) { map[k] = null; continue; }
    const e = p.cycle[pos % L];
    if (k < t || (k === t && done[k])) {
      const s = done[k]; const idx = s ? p.cycle.findIndex((c, i) => c && c.tid === s.tid && i >= 0) : -1;
      if (s && idx >= 0) { let j = pos % L; for (let n = 0; n < L; n++) { if (p.cycle[(j + n) % L]?.tid === s.tid) { pos += n + 1; break; } } map[k] = p.cycle[(pos - 1) % L]; continue; }
      if (!e) { map[k] = null; pos++; continue; }          // volno v pořadí uběhne samo
      map[k] = null; continue;                              // trénink nedokončen → zůstává na řadě
    }
    map[k] = e && e.tid && tplById(e.tid) ? e : null; pos++;  // dnes a dál: plán
  }
  _seqMemo = { key, map }; return map;
}
const _59pd = planDay;
planDay = function (k) { const p = prog(); if (!p || !p.seq || !isCyc(p)) return _59pd(k); if (k < p.start) return null; const m = seqMap(); return k in m ? m[k] : null; };
A['rest-today'] = () => { const p = S.program; p.rest = p.rest || {}; const t = today(); if (p.rest[t]) delete p.rest[t]; else p.rest[t] = 1; _seqMemo.key = ''; save(true); render(); toast(p.rest[t] ? 'Dnes volno, trénink se posunul na zítra' : 'Volno zrušeno'); };

// ---------- 3) svalové skupiny: přímo vs. nepřímo ----------
const MG = [['Hrudník', /hrudn/], ['Široký sval zádový', /široký|latiss/], ['Horní záda', /horní záda|trapéz|kosočtv|vršek zad/], ['Přední ramena', /přední delt|přední ramen/], ['Boční ramena', /boční delt|boční ramen|střed ramen/], ['Zadní ramena', /zadní delt|zadní ramen/],
  ['Biceps', /biceps|brachialis(?!.*radial)/], ['Triceps', /triceps/], ['Předloktí', /předloktí|flexor|zápěst|brachiorad/], ['Kvadricepsy', /kvadr/], ['Hamstringy', /hamstr/], ['Hýždě', /hýžď|hyzd/], ['Adduktory', /addukt/], ['Lýtka', /lýtk/], ['Břicho', /břich|core/], ['Spodní záda', /vzpřim|spodní záda/]];
const mgOf = s => { s = String(s || '').toLowerCase(); const f = MG.find(([, rx]) => rx.test(s)); return f ? f[0] : null; };
function exGroups(ex) {
  const d = mgOf(ex.muscle); const ind = String(ex.secondary || '').split(/,|\sa\s/).map(mgOf).filter(g => g && g !== d);
  return { d, ind: [...new Set(ind)] };
}
const MULTI = { 'Rovný tlak v multipressu': 'Tlak vleže: přímo hrudník, nepřímo přední ramena a triceps.', 'Šikmý tlak na stroji, úzký úchop': 'Šikmý tlak: přímo hrudník (horní část), nepřímo přední ramena a triceps.', 'Tlak na ramena vsedě v multipressu': 'Tlak nad hlavu: přímo přední ramena, nepřímo triceps a boční ramena.', 'Stahování horní kladky širokým nadhmatem': 'Stahování: přímo široký sval zádový, nepřímo horní záda a biceps.', 'T-bar s oporou hrudníku, široký úchop + kelso': 'T-bar široce: přímo horní záda (kelso je doplněk po poslední sérii, nepočítá se), nepřímo široký sval a zadní ramena.', 'T-bar s oporou hrudníku, úzký neutrální úchop': 'T-bar úzce: přímo horní záda, nepřímo široký sval zádový.', 'Pullover na stroji': 'Pullover: přímo široký sval zádový, nepřímo hrudník a triceps.', 'Pendulum dřep': 'Dřep: přímo kvadricepsy, nepřímo hýždě a adduktory.', 'Rumunský mrtvý tah (RDL)': 'RDL: přímo hamstringy, nepřímo hýždě a spodní záda.', 'Hyperextenze 45°': 'Hyperextenze: přímo hýždě, nepřímo hamstringy a spodní záda.' };

// plánované série tréninku (bez izometrie krku)
function tplSets(t) {
  const out = { total: 0, time: 0, G: {}, I: {}, ex: [] };
  t.ex.map(exById).filter(Boolean).forEach(ex => {
    if (ex.hold) return; const n = (t.n && t.n[ex.id]) || ex.sets.length; const g = exGroups(ex);
    out.total += n; out.time += ex.uni ? n * 2 : n; if (g.d) out.G[g.d] = (out.G[g.d] || 0) + n; g.ind.forEach(x => { out.I[x] = (out.I[x] || 0) + n; }); out.ex.push(ex);
  });
  return out;
}
const sumG = (a, b) => { const o = { ...a }; Object.entries(b).forEach(([k, v]) => { o[k] = (o[k] || 0) + v; }); return o; };
// skutečně odcvičené pracovní série v rozmezí dnů
function doneSets(from, to) {
  const G = {}, I = {}; let n = 0, plan = 0; const ses = finished().filter(s => s.date >= from && s.date <= to);
  ses.forEach(s => { s.entries.forEach(e => { const ex = exE(e); if (!ex || ex.hold) return; const c = usedSets(e, ex).filter(st => hasData(st, ex)).length; const g = exGroups(ex); n += c; if (g.d) G[g.d] = (G[g.d] || 0) + c; g.ind.forEach(x => { I[x] = (I[x] || 0) + c; }); });
    const tp = s.tid && tplById(s.tid); plan += tp ? tplSets(tp).total : s.entries.reduce((a, e) => { const ex = exE(e); return a + (ex && !ex.hold ? ex.sets.length : 0); }, 0); });
  return { G, I, n, plan, ses: ses.length };
}
function barsHTML(G, I, max) {
  const keys = MG.map(m => m[0]).filter(k => (G[k] || 0) + (I[k] || 0) > 0).sort((a, b) => (G[b] || 0) - (G[a] || 0) || (I[b] || 0) - (I[a] || 0));
  if (!keys.length) return '<p class="mut" style="font-size:13px">Zatím nic.</p>';
  const w = v => `${Math.max(0, v / max * 100).toFixed(1)}%`;
  return `<div class="vbars">${keys.map(k => `<div class="vb"><span class="vbn">${k}</span><span class="vbt"><i class="d" style="width:${w(G[k] || 0)}"></i><i class="n" style="width:${w(I[k] || 0)}"></i></span><span class="vbv">${G[k] ? nf(G[k], G[k] % 1 ? 1 : 0) : '–'}${I[k] ? `<small> +${nf(I[k], I[k] % 1 ? 1 : 0)}</small>` : ''}</span></div>`).join('')}</div>`;
}
const LEG = '<p class="vleg"><i class="d"></i>přímá práce <i class="n"></i>nepřímé zapojení (nesčítá se)</p>';

// ---------- 4) Tréninkové plány: objem, grafy, srovnání, výkon cviků ----------
const _59tpls = vTpls;
vTpls = function () {
  let h = _59tpls(); const { main } = plTpls(); if (!main.length) return h;
  const T = main.map(m => ({ m, s: tplSets(m.t) }));
  const max = Math.max(1, ...T.flatMap(x => Object.values(x.s.G).concat(Object.values(x.s.I))));
  // graf u každého tréninku
  T.forEach(({ m, s }) => {
    const multi = s.ex.filter(e => MULTI[e.name]).map(e => MULTI[e.name]);
    const box = `<details class="vsec"><summary><span>Série podle partií</span><b>${s.total}${s.time !== s.total ? `<small> · ${s.time} na čas</small>` : ''}</b>${ico('chevd')}</summary>${LEG}${barsHTML(s.G, s.I, max)}${multi.length ? `<div class="vmul">${multi.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}${s.time !== s.total ? '<p class="vnote">Jednostranné cviky: série platí pro každou stranu. Do času se počítají obě strany.</p>' : ''}</details>`;
    h = h.replace(new RegExp(`(<button class="btn sm" data-a="pl-tpl" data-id="${m.t.id}">[\\s\\S]*?</button></div>)(\\s*<div class="plxs">)`), `$1${box}$2`);
  });
  // rotace a posledních 7 dní
  const p = prog(); const L = p && isCyc(p) ? p.cycle.length : 6;
  const RG = T.reduce((a, x) => sumG(a, x.s.G), {}), RI = T.reduce((a, x) => sumG(a, x.s.I), {}); const tot = T.reduce((a, x) => a + x.s.total, 0);
  const to = today(), from = dkey(addDays(pdate(to), -6)); const D = doneSets(from, to);
  const pct = D.plan ? Math.round(D.n / D.plan * 100) : null; const maxR = Math.max(1, ...Object.values(RG), ...Object.values(RI), ...Object.values(D.G), ...Object.values(D.I));
  const neck = main.reduce((a, m) => a + m.t.ex.map(exById).filter(e => e && e.hold).length, 0);
  const thai = S.activities.filter(a => a.type === 'thai' && (a.date || dkey(new Date(a.ts))) >= from); const thaiMin = thai.reduce((a, x) => a + (num(x.min) || num(x.dur) || 0), 0);
  const ov = `<section class="vov">
    <div class="vovh"><div><p class="vk">Celá rotace · ${L} dní</p><p class="vbig">${tot} <small>pracovních sérií</small></p><p class="vsub">≈ ${nf(tot * 7 / L, 1)} série za 7 dní · ${T.map(x => `${esc(x.m.t.name)} ${x.s.total}`).join(' · ')}${neck ? ` · izometrie krku zvlášť (${neck}×)` : ''}</p></div></div>
    <div class="seg vseg"><button class="on" data-a="v-tab" data-v="rot">Rotace</button><button data-a="v-tab" data-v="d7">Posledních 7 dní</button></div>
    <div class="vpane" data-p="rot">${LEG}${barsHTML(RG, RI, maxR)}</div>
    <div class="vpane" data-p="d7" hidden>
      <div class="vcmp"><div><p class="vk">Hotovo</p><p class="vbig">${D.n}<small> / ${D.plan} předepsaných</small></p></div><div class="vpct"><b>${pct == null ? '–' : pct + ' %'}</b><span>dokončených sérií</span></div></div>
      <div class="vbar1"><i style="width:${pct == null ? 0 : Math.min(100, pct)}%"></i></div>
      <p class="vsub">${D.ses} ${D.ses === 1 ? 'trénink' : D.ses < 5 ? 'tréninky' : 'tréninků'} od ${fday(from)} Procento = odcvičené série z předepsaných v těch trénincích.</p>
      ${LEG}${barsHTML(D.G, D.I, maxR)}
      <p class="vk" style="margin-top:16px">Zátěž mimo posilovnu</p><p class="vsub">Thajský box: ${thai.length ? `${thai.length}× · ${thaiMin || '?'} min${thai.some(a => a.rpe) ? ` · náročnost Ø ${nf(avgOf(thai.map(a => a.rpe).filter(Boolean)), 1)}/10` : ''}` : 'nic'} (ukazuje se zvlášť, se sériemi se nesčítá)</p>
    </div></section>`;
  const i = h.indexOf('<section class="plt">'); return i < 0 ? h : h.slice(0, i) + ov + h.slice(i);
};
A['v-tab'] = b => { $$('.vseg button').forEach(x => x.classList.toggle('on', x === b)); $$('.vpane').forEach(x => { x.hidden = x.dataset.p !== b.dataset.v; }); };
// výkon cviku v editoru série/rozsah: graf odhadu 1RM po trénincích
function exPerf(ex) {
  const pts = finished().slice().reverse().map(s => { const e = s.entries.find(x => x.exId === ex.id); if (!e) return null; let best = 0; usedSets(e, ex).forEach(st => { if (!hasData(st, ex)) return; const w = num(st.w) || 0, r = repsOf(st, ex) || 0; best = Math.max(best, w * (1 + r / 30)); }); return best ? { d: s.date, v: best, top: usedSets(e, ex).filter(st => hasData(st, ex)).map(st => `${kg(num(st.w))}×${repsOf(st, ex)}`).join(', ') } : null; }).filter(Boolean).slice(-12);
  if (!pts.length) return '<p class="mut" style="font-size:13px;margin:16px 2px 0">Výkon se ukáže po prvním zapsaném tréninku.</p>';
  const W = 320, H = 110, lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)); const rg = Math.max(1, hi - lo);
  const X = i => pts.length === 1 ? W / 2 : 10 + i * (W - 20) / (pts.length - 1), Y = v => 14 + (H - 30) * (1 - (v - lo) / rg);
  const last = pts[pts.length - 1], first = pts[0]; const ch = first !== last ? (last.v - first.v) / first.v * 100 : 0;
  return `<div class="vperf"><p class="vk">Výkon · odhad maxima (Epley)</p><p class="vsub">${pts.length} ${pts.length < 5 ? 'tréninky' : 'tréninků'}${first !== last ? ` · ${ch >= 0 ? '+' : ''}${nf(ch, 1)} %` : ''} · naposledy ${esc(last.top)}</p>
    <svg viewBox="0 0 ${W} ${H}" class="vps"><polyline points="${pts.map((p, i) => `${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--hot)" stroke-width="2" stroke-linejoin="round"/>${pts.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="3" fill="var(--hot)"/>`).join('')}
    <text x="0" y="${H - 2}" class="vt">${fday(first.d)}</text><text x="${W}" y="${H - 2}" text-anchor="end" class="vt">${fday(last.d)}</text><text x="${W}" y="10" text-anchor="end" class="vt">${kg(Math.round(hi))} kg</text></svg></div>`;
}
const _59plDraw = plDraw;
plDraw = function () { _59plDraw(); const ex = exById(plDraft.id); const a = $('#sheet .actions'); if (ex && a && !ex.hold) a.insertAdjacentHTML('beforebegin', exPerf(ex)); };

// ---------- 5) úvod: volno navíc ----------
const _59home = vHome;
vHome = function () {
  let h = _59home(); const p = prog(); if (!p || !p.seq) return h; const t = today(); const rest = (p.rest || {})[t]; const pd = planDay(t);
  if (sessionOn(t) && !rest) return h;
  const btn = rest ? `<button class="restx on" data-a="rest-today">Dnes volno navíc · zrušit</button>` : pd ? `<button class="restx" data-a="rest-today">Dnes volno navíc (trénink se posune)</button>` : '';
  return btn ? h.replace('<div class="hlinks">', btn + '<div class="hlinks">') : h;
};

// ---------- 6) karta Dnešek ----------
const DG = () => ({ step: S.settings.stepGoal || 10000, fluid: S.settings.fluidGoal || 3 });
function dnesHTML() {
  const k = today(); const d = BD().days[k] || {}; const G = DG();
  const sleepH = d.sleep ?? d.sleepH; const e = (typeof FX === 'function' ? FX().eaten[k] : null) || {}; const ok = Object.values(e).filter(v => v === 'ok').length, jn = Object.values(e).filter(v => v === 'jinak').length;
  const thai = S.activities.filter(a => a.type === 'thai' && (a.date || dkey(new Date(a.ts))) === k);
  const regen = S.activities.filter(a => ['sauna', 'cold', 'yoga', 'stretch'].includes(a.type) && (a.date || dkey(new Date(a.ts))) === k);
  const row = (id, l, v, sub) => `<button class="dnr" data-a="dn-ed" data-v="${id}"><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  return `<section class="dnes"><div class="dnh"><b>Dnešek</b><small>${fday(k)}</small></div>
    ${row('sleep', 'Spánek', sleepH != null ? `${nf(sleepH, 1)} h${d.sleepQ ? ` · ${d.sleepQ}/5` : ''}` : '–', 'cíl 8–9 h')}
    ${row('steps', 'Kroky', d.steps != null ? thou(d.steps) : '–', `cíl ${thou(G.step)}`)}
    ${row('fluid', 'Tekutiny', d.fluidOk ? `${kg(G.fluid)} l ✓` : `${kg(G.fluid)} l`, d.fluidOk ? 'splněno' : 'klepni, až vypiješ')}
    ${row('food', 'Jídelníček', ok + jn ? `${ok}/${SLOTS.length} podle plánu${jn ? ` · ${jn} jinak` : ''}` : '–', d.foodNote ? esc(d.foodNote) : 'z odškrtnutých jídel')}
    ${row('fat', 'Únava', d.fatigue ? `${d.fatigue}/5` : '–', '1 svěží · 5 vyřízený')}
    ${row('sore', 'Bolest svalů', d.sore && d.sore.v != null ? `${esc(d.sore.part || '')} ${d.sore.v}/10` : '–', '')}
    ${row('joint', 'Klouby, šlachy', d.joint && d.joint.v != null ? `${esc(d.joint.place || '')} ${d.joint.v}/10` : '–', '')}
    ${row('thai', 'Thajský box', thai.length ? thai.map(a => `${num(a.min) || '?'} min${a.rpe ? ` · ${a.rpe}/10` : ''}`).join(', ') : '–', thai.length ? 'z WHOOPu / aktivit' : 'propíše se z WHOOPu')}
    ${row('regen', 'Regenerace', d.regen ? `${esc(d.regen.m)}${d.regen.min ? ` ${d.regen.min} min` : ''}${d.regen.eff ? ` · účinek ${d.regen.eff}/5` : ''}` : regen.length ? regen.map(a => ACT_TYPES[a.type]?.name || a.type).join(', ') : '–', '')}
  </section>`;
}
const scale = (id, n, from, cur) => `<div class="dsc" data-f="${id}">${[...Array(n)].map((_, i) => { const v = from + i; return `<button class="${cur === v ? 'on' : ''}" data-a="dn-sc" data-f="${id}" data-v="${v}">${v}</button>`; }).join('')}</div>`;
let dnK = null;
A['dn-ed'] = b => {
  const k = today(); const d = BD().days[k] = BD().days[k] || {}; const G = DG(); const v = b.dataset.v; dnK = v; let body = '';
  if (v === 'sleep') body = `<h2>Spánek</h2><div class="form"><label class="f">Délka (h)<input id="dn-a" inputmode="decimal" value="${kg(d.sleep ?? d.sleepH)}" placeholder="8,5"></label></div><p class="lbl" style="margin:14px 2px 6px">Kvalita</p>${scale('sleepQ', 5, 1, d.sleepQ)}<p class="mut" style="font-size:13px;margin-top:10px">Orientační cíl 8–9 hodin.</p>`;
  if (v === 'steps') body = `<h2>Kroky</h2><div class="form"><label class="f">Dnes<input id="dn-a" inputmode="numeric" value="${d.steps ?? ''}" placeholder="10000"></label><label class="f">Můj cíl<input id="dn-b" inputmode="numeric" value="${G.step}"></label></div><p class="mut" style="font-size:13px;margin-top:10px">Orientačně 8–12 tisíc denně.</p>`;
  if (v === 'fluid') body = `<h2>Tekutiny</h2><button class="btn block ${d.fluidOk ? 'white' : ''}" data-a="dn-fl" style="margin-top:12px">${d.fluidOk ? `Vypito ${kg(G.fluid)} l ✓` : `Vypito ${kg(G.fluid)} l`}</button>
    <p class="lbl" style="margin:16px 2px 6px">Můj cíl</p><div class="seg">${[3, 4.5].map(x => `<button class="${G.fluid === x ? 'on' : ''}" data-a="dn-fg" data-v="${x}">${kg(x)} l</button>`).join('')}</div>
    <div class="form" style="margin-top:8px"><label class="f">Vlastní (l)<input id="dn-b" inputmode="decimal" value="${[3, 4.5].includes(G.fluid) ? '' : kg(G.fluid)}" placeholder="např. 3,5"></label></div>
    <p class="mut" style="font-size:13px;margin-top:10px">Potřeba tekutin je individuální. Víc při pocení, tréninku a v teple. Pij rozloženě během dne, ne naráz.</p>`;
  if (v === 'food') body = `<h2>Jídelníček</h2><p class="mut" style="margin-top:6px">Dodržení se počítá z jídel odškrtnutých v Jídle.</p><div class="form" style="margin-top:12px"><label class="f">Poznámka (nepovinné)<input id="dn-a" value="${esc(d.foodNote || '')}" placeholder="např. oběd venku"></label></div>`;
  if (v === 'fat') body = `<h2>Celková únava</h2>${scale('fatigue', 5, 1, d.fatigue)}<p class="mut" style="font-size:13px;margin-top:10px">1 svěží · 5 úplně vyřízený</p>`;
  if (v === 'sore') body = `<h2>Bolest svalů</h2><div class="form"><label class="f">Partie<input id="dn-a" value="${esc(d.sore?.part || '')}" placeholder="např. hamstringy"></label></div><p class="lbl" style="margin:14px 2px 6px">Intenzita 0–10</p>${scale('sore', 11, 0, d.sore?.v)}`;
  if (v === 'joint') body = `<h2>Klouby a šlachy</h2><div class="form"><label class="f">Místo<input id="dn-a" value="${esc(d.joint?.place || '')}" placeholder="např. pravý loket"></label></div><p class="lbl" style="margin:14px 2px 6px">Intenzita 0–10</p>${scale('joint', 11, 0, d.joint?.v)}`;
  if (v === 'thai') { const a = S.activities.filter(x => x.type === 'thai' && (x.date || dkey(new Date(x.ts))) === k)[0]; body = a ? `<h2>Thajský box</h2><p class="mut">${num(a.min) || '?'} min, propsáno z WHOOPu nebo aktivit.</p><p class="lbl" style="margin:14px 2px 6px">Náročnost 1–10</p>${scale('rpe', 10, 1, a.rpe)}` : `<h2>Thajský box</h2><p class="mut" style="margin-top:6px">Dnes zatím nic. Box se propíše z WHOOPu, nebo ho zapiš v Aktivitách.</p>`; }
  if (v === 'regen') body = `<h2>Regenerace</h2><div class="chips" style="margin-top:10px">${['Sauna', 'Otužování', 'Masáž', 'Protažení', 'Válec', 'Procházka'].map(m => `<button class="chip ${d.regen?.m === m ? 'on' : ''}" data-a="dn-rm" data-v="${m}">${m}</button>`).join('')}</div><div class="form" style="margin-top:10px"><label class="f">Délka (min)<input id="dn-a" inputmode="numeric" value="${d.regen?.min ?? ''}" placeholder="20"></label></div><p class="lbl" style="margin:14px 2px 6px">Účinek 1–5</p>${scale('eff', 5, 1, d.regen?.eff)}`;
  sheet(`${body}<div class="actions"><button class="btn" data-a="close">Zavřít</button><button class="btn white" data-a="dn-save">Uložit</button></div>`);
};
A['dn-sc'] = b => { $$(`.dsc[data-f="${b.dataset.f}"] button`).forEach(x => x.classList.toggle('on', x === b)); };
A['dn-fl'] = b => { const d = BD().days[today()] = BD().days[today()] || {}; d.fluidOk = !d.fluidOk; save(true); closeSheet(); render(); };
A['dn-fg'] = b => { S.settings.fluidGoal = +b.dataset.v; save(true); A['dn-ed']({ dataset: { v: 'fluid' } }); };
A['dn-rm'] = b => { $$('[data-a="dn-rm"]').forEach(x => x.classList.toggle('on', x === b)); };
A['dn-save'] = () => {
  const k = today(); const d = BD().days[k] = BD().days[k] || {}; const a = $('#dn-a')?.value, bb = $('#dn-b')?.value; const sc = f => { const x = $(`.dsc[data-f="${f}"] button.on`); return x ? +x.dataset.v : undefined; };
  if (dnK === 'sleep') { if (num(a) != null) d.sleep = num(a); const q = sc('sleepQ'); if (q) d.sleepQ = q; }
  if (dnK === 'steps') { if (num(a) != null) d.steps = num(a); if (num(bb)) S.settings.stepGoal = num(bb); }
  if (dnK === 'fluid') { if (num(bb)) S.settings.fluidGoal = num(bb); }
  if (dnK === 'food') d.foodNote = (a || '').trim();
  if (dnK === 'fat') { const q = sc('fatigue'); if (q) d.fatigue = q; }
  if (dnK === 'sore') { d.sore = { part: (a || '').trim(), v: sc('sore') ?? d.sore?.v }; }
  if (dnK === 'joint') { d.joint = { place: (a || '').trim(), v: sc('joint') ?? d.joint?.v }; }
  if (dnK === 'thai') { const t = S.activities.filter(x => x.type === 'thai' && (x.date || dkey(new Date(x.ts))) === k)[0]; const q = sc('rpe'); if (t && q) t.rpe = q; }
  if (dnK === 'regen') { const m = $('[data-a="dn-rm"].on')?.dataset.v; if (m) d.regen = { m, min: num(a), eff: sc('eff') }; }
  save(true); closeSheet(); render();
};
const _59home2 = vHome;
vHome = function () { const h = _59home2(); const i = h.indexOf('<div class="hlinks">'); if (i < 0) return h; const j = h.indexOf('</div>', i) + 6; return h.slice(0, j) + dnesHTML() + h.slice(j); };
