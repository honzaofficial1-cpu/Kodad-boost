// ===================== v2.69: silové kotvy, RIR u top setu, dočasná náhrada cviku, efektivní série, pas vs. váha, fotky postavy, krátký týdenní souhrn =====================

// ---------- 1) Silové kotvy: e1RM 4–6 klíčových cviků místo Strength Score ----------
function anchorIds() {
  const own = (S.settings.anchors || []).filter(id => exById(id)); if (own.length) return own;
  const p = S.program; const T = (p?.cycle || []).map(c => c && tplById(c.tid)).filter(Boolean); const out = [];
  T.forEach(t => { if (t.ex[0]) out.push(t.ex[0]); }); T.forEach(t => { if (/upper/i.test(t.name) && t.ex[1]) out.push(t.ex[1]); });
  return [...new Set(out)].slice(0, 6);
}
function anchorsHTML(R) {
  const L = anchorIds().map(id => { const ex = exById(id); const ser = exSeries(id).filter(p => p.d >= (S.settings.statsFrom || '0')); const now = ser[ser.length - 1];
    const base = ser.find(p => p.d >= R.from) || ser[0]; const pct = now && base && now !== base ? (now.v - base.v) / base.v * 100 : null; return { ex, ser, now, pct }; });
  const rows = L.map(x => `<button class="anr" data-a="prog-ex" data-id="${x.ex.id}"><span class="t"><b>${esc(x.ex.name)}</b><small>${x.now ? `${kg(x.now.w)} kg nejtěžší · ${fday(x.now.d)}` : 'zatím bez záznamu'}</small></span>${spark(x.ser)}
    <span class="v"><b>${x.now ? r0(x.now.v) : '–'}<small> kg</small></b>${x.pct != null ? `<em class="${x.pct > 0.5 ? 'g' : x.pct < -0.5 ? 'b' : ''}">${x.pct > 0 ? '+' : x.pct < 0 ? '−' : '±'}${nf(Math.abs(x.pct), 1)} %</em>` : '<em></em>'}</span></button>`).join('');
  return `<div class="stcard anc"><div class="sthd"><b>Silové kotvy</b><button class="lnk" data-a="anc-ed">Upravit</button></div>${rows}
    <p class="stnote">Odhad maximálky (e1RM) z nejlepší série. Počítá se jen home gym, změna proti začátku období.</p></div>`;
}
const _87prog = vProg;
vProg = function () {
  let h = _87prog(); if ((view.tab || 'p') !== 'p' || !finished().filter(s => !S.settings.statsFrom || s.date >= S.settings.statsFrom).length) return h; const R = periodRange();
  const i = h.indexOf('<div class="stcard"><div class="sthd"><b>Strength score</b>'); const j = h.indexOf('<div class="stcnt">', i);
  h = i >= 0 && j > i ? h.slice(0, i) + anchorsHTML(R) + h.slice(j) : h;
  const k = h.indexOf('<div class="sthd" style="margin-top:22px"><b>Partie</b>'); return k < 0 ? h + '' : h.slice(0, k) + effHTML(R) + h.slice(k);
};
A['anc-ed'] = () => { const cur = new Set(anchorIds()); const ids = [...new Set((S.program?.cycle || []).flatMap(c => (c && tplById(c.tid)?.ex) || []))];
  sheet(`<h2>Silové kotvy</h2><p class="mut" style="margin:4px 0 12px">Vyber 4–6 cviků, podle kterých sleduješ sílu.</p><div class="chips ancp">${ids.map(id => `<button class="chip ${cur.has(id) ? 'on' : ''}" data-a="anc-t" data-v="${id}">${esc(exById(id)?.name.split(',')[0] || '?')}</button>`).join('')}</div>
    <div class="actions"><button class="btn" data-a="close">Zrušit</button><button class="btn white" data-a="anc-ok">Uložit</button></div>`); };
A['anc-t'] = b => { const on = $$('.ancp .chip.on').length; if (!b.classList.contains('on') && on >= 6) return toast('Nejvíc 6 cviků'); b.classList.toggle('on'); };
A['anc-ok'] = () => { const L = $$('.ancp .chip.on').map(x => x.dataset.v); if (L.length < 1) return toast('Vyber aspoň jeden cvik'); S.settings.anchors = L; save(true); closeSheet(); render(); };

// ---------- 2) RIR u první (top) série ----------
const _87body = exBody;
exBody = function (s, e, ex) {
  const h = _87body(s, e, ex); if (!ex || ex.hold) return h; const i = s.entries.indexOf(e); const v = e.rir;
  const box = `<div class="rir"><span>Rezerva v 1. sérii</span><div class="seg rirs">${[[0, '0'], [1, '1'], [2, '2'], [3, '3+']].map(([x, l]) => `<button class="${v === x ? 'on' : ''}" data-a="ex-rir" data-i="${i}" data-v="${x}">${l}</button>`).join('')}</div></div>`;
  const j = h.indexOf('<div class="tmp">'); return j < 0 ? h + box : h.slice(0, j) + box + h.slice(j);
};
A['ex-rir'] = b => { const s = sesById(view.id); const e = s && s.entries[+b.dataset.i]; if (!e) return; const v = +b.dataset.v; if (e.rir === v) delete e.rir; else e.rir = v; save();
  b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', +x.dataset.v === e.rir)); };

// ---------- 3) Efektivní série: přímé a nepřímé, jen blízko selhání ----------
function effHTML(R) {
  const G = ['Hrudník', 'Záda', 'Ramena', 'Ruce', 'Nohy', 'Core']; const D = {}, N = {}; G.forEach(g => { D[g] = 0; N[g] = 0; });
  const wk = Math.max(1, R.len / 7);
  finished().filter(s => inR(s.date, R.from, R.to) && !(s.tags || []).length).forEach(s => s.entries.forEach(e => { const ex = exE(e); if (!ex) return; const base = exById(e.exId) || ex;
    const n = usedSets(e, ex).filter(st => hasData(st, ex)).length; if (!n) return; const eff = e.rir != null && e.rir >= 3 ? Math.max(0, n - 1) : n; // top set se 3+ v rezervě se nepočítá
    const g = GRP[muscleGroup(base.muscle)]; if (g) D[g] += eff;
    const sec = new Set(String(base.secondary || '').split(',').map(x => GRP[muscleGroup(x.trim())]).filter(x => x && x !== g)); sec.forEach(x => { N[x] += eff * 0.5; }); }));
  const mx = Math.max(1, ...G.map(g => (D[g] + N[g]) / wk));
  return `<div class="sthd" style="margin-top:22px"><b>Efektivní série</b><small>za týden, průměr</small></div><div class="stcard eff">
    ${G.map(g => { const d = D[g] / wk, n = N[g] / wk; return `<div class="efr"><span>${g}</span><div class="efb"><i class="d" style="width:${d / mx * 100}%"></i><i class="n" style="width:${n / mx * 100}%"></i></div><b>${nf(d + n, 1)}</b></div>`; }).join('')}
    <div class="efl"><span><i class="d"></i>přímé</span><span><i class="n"></i>nepřímé (×0,5)</span></div>
    <p class="stnote">Počítá pracovní série blízko selhání. Když u 1. série zadáš rezervu 3 a víc, ta se nepočítá. Nepřímé = vedlejší partie cviku, napůl.</p></div>`;
}

// ---------- 4) Dočasná náhrada cviku (jen dnes, historie původního cviku zůstává) ----------
const _87exm = A['ex-menu'];
A['ex-menu'] = function (b) {
  const idx = +b.closest('.ex').dataset.idx; _87exm.apply(this, arguments); const s = sesById(view.id); const e = s?.entries[idx]; const list = $('#sheet .list'); if (!list || !e) return;
  list.insertAdjacentHTML('afterbegin', e.subFor ? `<button class="li" data-a="sub-back" data-i="${idx}"><div class="t"><b>Vrátit ${esc(exById(e.subFor)?.name.split(',')[0] || 'původní cvik')}</b><small>Zrušit dnešní náhradu</small></div></button>`
    : `<button class="li" data-a="sub-open" data-i="${idx}"><div class="t"><b>Dočasně nahradit</b><small>Obsazený stroj nebo bolest. Jen dnes, plán zůstává.</small></div></button>`);
};
A['sub-open'] = b => { const i = +b.dataset.i; const s = sesById(view.id); const e = s.entries[i]; const cur = exById(e.exId); const g = muscleGroup(cur?.muscle);
  const L = S.exercises.filter(x => x.id !== e.exId && !s.entries.some(y => y.exId === x.id)).sort((a, b) => (muscleGroup(b.muscle) === g) - (muscleGroup(a.muscle) === g) || (b.muscle === cur?.muscle) - (a.muscle === cur?.muscle) || a.name.localeCompare(b.name, 'cs'));
  sheet(`<h2>Nahradit ${esc(cur?.name.split(',')[0] || '')}</h2><div class="form" style="margin-top:10px"><label class="f">Hledat<input id="sub-q" placeholder="název nebo partie" autocomplete="off"></label></div>
    <div class="list subl" style="margin-top:10px">${L.map(x => `<button class="li" data-a="sub-pick" data-i="${i}" data-v="${x.id}" data-q="${esc((x.name + ' ' + (x.muscle || '')).toLowerCase())}"><div class="t"><b>${esc(x.name)}</b><small>${esc(x.muscle || '')}</small></div></button>`).join('')}</div>`,
    el => { const q = el.querySelector('#sub-q'); q?.addEventListener('input', () => { const v = q.value.toLowerCase().trim(); el.querySelectorAll('.subl .li').forEach(x => { x.hidden = v && !x.dataset.q.includes(v); }); }); });
};
A['sub-pick'] = b => { const s = sesById(view.id); const e = s.entries[+b.dataset.i]; const ex = exById(b.dataset.v); if (!e || !ex) return;
  if (!e.subFor) { e.subFor = e.exId; e.subSets = e.sets; } e.exId = ex.id; e.sets = ex.sets.map(() => ({ w: null, reps: null, l: null, r: null })); delete e.rir; save(true); closeSheet(); render(); toast(`Dnes ${ex.name.split(',')[0]}`); };
A['sub-back'] = b => { const s = sesById(view.id); const e = s.entries[+b.dataset.i]; if (!e?.subFor) return; e.exId = e.subFor; e.sets = e.subSets || exById(e.subFor).sets.map(() => ({ w: null, reps: null, l: null, r: null })); delete e.subFor; delete e.subSets; save(true); closeSheet(); render(); };
const _87body2 = exBody;
exBody = function (s, e, ex) { const h = _87body2(s, e, ex); if (!e.subFor) return h; return `<p class="subn">Dnes místo: ${esc(exById(e.subFor)?.name.split(',')[0] || '')}</p>` + h; };
// náhrada nemění sestavu → nenabízet „Uložit pro příště“
const _87td = tplDiff;
tplDiff = function (s) { const sw = s.entries.filter(e => e.subFor); sw.forEach(e => { e._x = e.exId; e.exId = e.subFor; }); try { return _87td(s); } finally { sw.forEach(e => { e.exId = e._x; delete e._x; }); } };

// ---------- 5) Pas vs. váha na jedné ose ----------
function waistChart() {
  const M = Object.entries(BD().meas || {}).filter(([, m]) => m.waist != null).sort((a, b) => a[0] < b[0] ? -1 : 1); const T = typeof wTrend === 'function' ? wTrend() : {};
  const from = M.length ? dkey(addDays(pdate(M[0][0]), -14)) : dkey(addDays(new Date(), -90)); const K = Object.keys(T).filter(k => k >= from); if (K.length < 7) return '';
  const W = 340, H = 150, L = 34, Rr = 34, Tp = 12, B = 22; const t0 = toU(K[0]), t1 = toU(today()); const x = k => L + (toU(k) - t0) / Math.max(1, t1 - t0) * (W - L - Rr);
  const wv = K.map(k => T[k]); const wmn = Math.floor(Math.min(...wv) - 0.3), wmx = Math.ceil(Math.max(...wv) + 0.3); const yw = v => Tp + (wmx - v) / (wmx - wmn) * (H - Tp - B);
  const pv = M.map(m => m[1].waist); const pmn = pv.length ? Math.floor(Math.min(...pv) - 1) : 0, pmx = pv.length ? Math.ceil(Math.max(...pv) + 1) : 1; const yp = v => Tp + (pmx - v) / (pmx - pmn) * (H - Tp - B);
  const line = K.map((k, i) => `${i ? 'L' : 'M'}${x(k).toFixed(1)},${yw(T[k]).toFixed(1)}`).join('');
  const pts = M.filter(([k]) => k >= K[0]); const pl = pts.map(([k, m], i) => `${i ? 'L' : 'M'}${x(k).toFixed(1)},${yp(m.waist).toFixed(1)}`).join('');
  const sig = typeof measSig === 'function' ? measSig() : null;
  return `<section class="pvw"><div class="lbl" style="margin:0 2px 8px">Pas a váha</div><svg viewBox="0 0 ${W} ${H}" class="pvsvg" role="img" aria-label="Trend váhy a pas">
    <text x="2" y="${Tp + 4}" class="ax w">${wmx}</text><text x="2" y="${H - B}" class="ax w">${wmn} kg</text><text x="${W - 2}" y="${Tp + 4}" class="ax p" text-anchor="end">${pmx}</text><text x="${W - 2}" y="${H - B}" class="ax p" text-anchor="end">${pmn} cm</text>
    <path d="${line}" class="lw"/>${pts.length > 1 ? `<path d="${pl}" class="lp"/>` : ''}${pts.map(([k, m]) => `<circle cx="${x(k).toFixed(1)}" cy="${yp(m.waist).toFixed(1)}" r="3.5" class="cp"/>`).join('')}
    <text x="${L}" y="${H - 4}" class="ax">${fday(K[0]).replace(/^\S+ /, '')}</text><text x="${W - Rr}" y="${H - 4}" class="ax" text-anchor="end">dnes</text></svg>
    <div class="pvl"><span><i class="w"></i>trend váhy</span><span><i class="p"></i>pas</span></div>
    <p class="mut" style="font-size:12.5px;margin:8px 2px 0;line-height:1.4">${sig && M.length >= 2 ? esc(sig.b) + ' ' : ''}Poměr pas/váha hodnotím až ze 2 měření pasu nalačno aspoň 3 týdny od sebe. Víc než 1 cm na kilo znamená spíš tuk.</p></section>`;
}

// ---------- 6) Fotky postavy: srovnání před/po s průhledným překryvem ----------
const BPH = () => (BD().photos = BD().photos || []);
const _bpUrl = {};
async function bpUrl(id) { if (_bpUrl[id]) return _bpUrl[id]; const v = await idbDo('readonly', s => s.get(id)); if (!v) return ''; return (_bpUrl[id] = URL.createObjectURL(v.blob)); }
function photosHTML() {
  const L = [...BPH()].sort((a, b) => a.d < b.d ? -1 : 1); const a = L.find(x => x.id === S.settings.phA) || L[0], b = L.find(x => x.id === S.settings.phB) || L[L.length - 1];
  return `<section class="bph"><div class="lbl" style="margin:0 2px 8px">Fotky postavy</div>
    ${L.length >= 2 ? `<div class="bpc" data-a1="${a.id}" data-b1="${b.id}"><img class="bpa" alt="Před ${fday(a.d)}"><img class="bpb" alt="Teď ${fday(b.d)}"></div>
      <input type="range" class="bpr" min="0" max="100" value="50" aria-label="Průhlednost novější fotky">
      <div class="bpd"><button class="chip" data-a="bp-pick" data-v="A">Před: ${fday(a.d)}</button><button class="chip" data-a="bp-pick" data-v="B">Po: ${fday(b.d)}</button></div>`
      : `<p class="mut" style="font-size:13px;margin:0 2px 10px">${L.length ? 'Jedna fotka uložená. S druhou uvidíš srovnání přes sebe.' : 'Fotky zůstávají jen v telefonu. Foť vždy stejně: ráno, stejné světlo, stejná vzdálenost.'}</p>`}
    <label class="btn block bpadd">${ico('plus')} Přidat fotku<input type="file" accept="image/*" id="bp-in" hidden></label></section>`;
}
async function bpMount() {
  const c = $('.bpc'); if (c) { const [ua, ub] = await Promise.all([bpUrl(c.dataset.a1), bpUrl(c.dataset.b1)]); c.querySelector('.bpa').src = ua; c.querySelector('.bpb').src = ub;
    const r = $('.bpr'); const set = () => { c.querySelector('.bpb').style.opacity = r.value / 100; }; r.oninput = set; set(); }
  const inp = $('#bp-in'); if (inp && !inp._on) { inp._on = 1; inp.onchange = async () => { const f = inp.files[0]; if (!f) return; const bl = await shrink(f, 1400, .85); const id = 'b' + uid();
    await fPut(id, { name: f.name, type: 'image/jpeg', blob: bl }); BPH().push({ id, d: today() }); S.settings.phB = id; save(true); render(); toast('Fotka uložená'); }; }
}
A['bp-pick'] = b => { const L = [...BPH()].sort((a, c) => a.d < c.d ? 1 : -1); const w = b.dataset.v;
  sheet(`<h2>${w === 'A' ? 'Fotka před' : 'Fotka po'}</h2><div class="list" style="margin-top:12px">${L.map(x => `<button class="li" data-a="bp-set" data-w="${w}" data-v="${x.id}"><div class="t"><b>${flong(x.d)}</b></div></button>`).join('')}</div>`); };
A['bp-set'] = b => { S.settings[b.dataset.w === 'A' ? 'phA' : 'phB'] = b.dataset.v; save(); closeSheet(); render(); };
// do Progresu → Přehled
const _87render = render;
render = function () { _87render(); if (view.n !== 'mery') return; const w = $('#app > .wrap'); if (!w || w.querySelector('.pvw, .bph')) return;
  const at = w.querySelector('.mtiles'); const html = waistChart() + photosHTML(); if (at) at.insertAdjacentHTML('afterend', html); else w.insertAdjacentHTML('beforeend', html); bpMount(); };

// ---------- 7) Týdenní souhrn: 1 věta + 3 mikrotrendy, podrobnosti rozbalovací ----------
const _87ws = weekSheet;
weekSheet = function (monK) {
  let html = '', mount = null; const _s = sheet; sheet = (h, m) => { html = h; mount = m; }; try { _87ws(monK); } finally { sheet = _s; }
  const mon = pdate(monK); const ks = [...Array(7)].map((_, i) => dkey(addDays(mon, i))); const pk = ks.map(k => dkey(addDays(pdate(k), -7)));
  const ses = ks.map(sessionOn).filter(s => s && s.end); const pses = pk.map(sessionOn).filter(s => s && s.end); const goal = S.settings.weekGoal || 4;
  const prs = ses.flatMap(s => sessionPRs(s)).length; const bd = BD().days; const av = (L, f) => avgN(L.map(k => f(bd[k] || {})));
  const w = av(ks, d => d.weight), pw = av(pk, d => d.weight); const slp = L => avgN(L.map(k => bd[k]?.sleep ?? wDay(k)?.sleepH)); const sl = slp(ks), psl = slp(pk); const fe = av(ks, d => d.feel), pfe = av(pk, d => d.feel);
  const head = `${ses.length}/${goal} tréninků${prs ? `, ${prs} ${prs === 1 ? 'rekord' : prs < 5 ? 'rekordy' : 'rekordů'}` : ''}${w != null && pw != null ? `, váha ${w - pw >= 0 ? '+' : '−'}${nf(Math.abs(w - pw), 2)} kg` : ''}.`;
  const T = [];
  const up = ses.reduce((a, s) => a + stats(s).up, 0), pup = pses.reduce((a, s) => a + stats(s).up, 0); T.push(['Síla', `${up} zlepšení v sériích`, up > pup ? 'g' : up < pup ? 'b' : '', pses.length ? `minule ${pup}` : '']);
  if (sl != null) T.push(['Spánek', `${nf(sl, 1)} h průměr`, psl != null ? (sl - psl > 0.2 ? 'g' : sl - psl < -0.2 ? 'b' : '') : '', psl != null ? `minule ${nf(psl, 1)} h` : '']);
  if (fe != null) T.push(['Pocit', `${nf(fe, 1)} z 5`, pfe != null ? (fe - pfe > 0.3 ? 'g' : fe - pfe < -0.3 ? 'b' : '') : '', pfe != null ? `minule ${nf(pfe, 1)}` : '']);
  if (T.length < 3 && w != null) T.push(['Váha', `${nf(w, 1)} kg průměr`, '', pw != null ? `minule ${nf(pw, 1)}` : '']);
  sheet(`<div class="wks"><h2>Týden ${isoWeek(mon)}</h2><p class="wkh">${esc(head)}</p>
    <div class="wkt">${T.slice(0, 3).map(([l, v, c, p]) => `<div class="${c}"><span>${l}</span><b>${v}</b><small>${p}</small></div>`).join('')}</div>
    <details class="wkd"><summary>Podrobnosti</summary>${html}</details></div>`, mount);
};
