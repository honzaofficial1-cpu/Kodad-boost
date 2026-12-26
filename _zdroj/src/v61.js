// ===================== v2.47: Dnes bez zbytečností – odškrtávat jen to, co je ten den navíc; tipy podle tvých dat; lišta přes celou šířku =====================

// ---------- sloučit stejné úpravy kroku v jídle (-30 g bulgur, -30 g bulgur → -60 g bulgur) ----------
function mergeMods(txt) {
  const parts = txt.split(', '); const out = []; const idx = {};
  parts.forEach(p => { const m = /^([+-]?\d+) g (.+)$/.exec(p.trim()); if (!m) { out.push(p); return; } const n = m[2]; if (n in idx) { out[idx[n]].g += +m[1]; } else { idx[n] = out.length; out.push({ g: +m[1], n }); } });
  return out.filter(x => typeof x === 'string' || x.g).map(x => typeof x === 'string' ? x : `${x.g > 0 ? '+' : ''}${x.g} g ${x.n}`).join(', ');
}

// ---------- „Navíc k dnešku“: jen přidané věci (kefír, ořechy…), každá k odškrtnutí ----------
const XOK = () => { const f = F(); f.extraOk = f.extraOk || {}; return f.extraOk; };
function extrasHTML(k) {
  const c = cyc(k); if (!c || c.before) return ''; const day = planDayF(c.w, c.di, k);
  const L = (day.upravy || []).filter(u => u.surovina && u.g > 0); if (!L.length) return '';
  const ok = XOK()[k] || {};
  return `<div class="fsec xtr"><div class="lbl">Navíc k dnešku</div>${L.map(u => { const id = u.surovina + ':' + u.g; const on = ok[id];
    const t = (u.text || `${rName(u.surovina)} ${u.g} g`).replace(/^\+\s*/, '');
    return `<button class="xrow ${on ? 'on' : ''}" data-a="x-ok" data-k="${k}" data-v="${esc(id)}"><i class="cbx"></i><span>${esc(t.charAt(0).toUpperCase() + t.slice(1))}</span></button>`; }).join('')}</div>`;
}
A['x-ok'] = b => { const O = XOK(); const k = b.dataset.k; O[k] = O[k] || {}; O[k][b.dataset.v] = !O[k][b.dataset.v]; if (!O[k][b.dataset.v]) delete O[k][b.dataset.v]; save(); const y = $('#app').scrollTop; render(); $('#app').scrollTop = y; };

// ---------- tip dne podle tvých dat (co ti teď chybí, co dnes jíš, regenerace) ----------
const MIC_FOOD = {
  vit_d_ug: ['Vitamin D je nízko', 'Odškrtávej D3 a dej si 2× týdně tučnou rybu (losos, makrela, sardinky). V zimě se ze slunce skoro nevytvoří.'],
  jod_ug: ['Jód je nízko', 'Sol jodizovanou solí, 1–2× týdně ryba nebo mořské plody, mléčné výrobky.'],
  epa_dha_g: ['Omega-3 (EPA + DHA) je nízko', 'Tučná ryba 2× týdně: losos, makrela, sleď, sardinky.'],
  selen_ug: ['Selen je nízko', 'Ryby, vejce, 1–2 para ořechy týdně.'], zinek_mg: ['Zinek je nízko', 'Hovězí, dýňová semínka, luštěniny.'],
  vapnik_mg: ['Vápník je nízko', 'Řecký jogurt, kefír, sýr, sardinky s kostmi.'], horcik_mg: ['Hořčík je nízko', 'Ořechy a semínka, luštěniny, celozrnné přílohy, kakao.'],
  zelezo_mg: ['Železo je nízko', 'Hovězí, luštěniny se zeleninou s vitaminem C (paprika, citron).'], draslik_mg: ['Draslík je nízko', 'Brambory, banán, luštěniny, zelenina.'],
  vit_c_mg: ['Vitamin C je nízko', 'Paprika, kiwi, citrusy, brokolice – syrové nebo krátce tepelně upravené.'], folat_ug: ['Folát je nízko', 'Listová zelenina, luštěniny, brokolice.'],
  vit_e_mg: ['Vitamin E je nízko', 'Mandle, slunečnicová semínka, olivový olej.'], vit_k_ug: ['Vitamin K je nízko', 'Listová zelenina, brokolice, kysané zelí.'], b12_ug: ['B12 je nízko', 'Maso, ryby, vejce, mléčné.'], vit_a_ug: ['Vitamin A je nízko', 'Mrkev, sladké brambory, špenát, vejce.'],
};
function tipsFor(k) {
  const T = []; const t = today(); const C = CIL && CIL();
  // 1) co ti za 7 dní chybí / přebývá (nejsilnější signál)
  if (C) { const D = microDays([...Array(7)].map((_, i) => dkey(addDays(pdate(t), i - 6)))); if (D) {
    MIC_ORDER.filter(x => x !== '|' && C[x]).forEach(x => { const f = D.food[x] || 0, s = D.supp[x] || 0; const [st] = micStat(x, f, s, C[x]); const p = Math.round((f + s) / C[x].doporuceno * 100);
      if (x === 'sodik_mg' && st !== 'ok') T.push({ pr: st === 'bad' ? 90 : 60, t: 'Soli je víc, než je potřeba', b: `Sodík ${p} % za 7 dní. Nesol navíc, oplachuj luštěniny z konzervy, sójovou omáčku dávej se sníženým obsahem soli.` });
      else if (x !== 'sodik_mg' && (st === 'bad' || st === 'warn') && /mezera|těsně/.test(micStat(x, f, s, C[x])[1]) && MIC_FOOD[x]) T.push({ pr: st === 'bad' ? 100 - p / 2 : 50, t: MIC_FOOD[x][0], b: `${p} % doporučení za posledních 7 dní. ${MIC_FOOD[x][1]}` });
      else if (st !== 'ok' && /limit/.test(micStat(x, f, s, C[x])[1])) T.push({ pr: 80, t: `${MIC_NM[x]} je blízko horního limitu`, b: 'Nepřidávej doplňky ani multivitamin s touto látkou.' }); }); } }
  // 2) regenerace z WHOOPu
  const w = wDay(k) || wDay(dkey(addDays(pdate(k), -1)));
  if (w && w.rec != null && w.rec < 33) T.push({ pr: 85, t: 'Nízká regenerace', b: `Recovery ${w.rec} %. Drž plán jídla (hlavně sacharidy kolem tréninku), pij a jdi dnes spát dřív. Trénink klidně o sérii lehčí.` });
  const sl = avgOf([...Array(7)].map((_, i) => wDay(dkey(addDays(pdate(t), -i)))?.sleepH ?? BD().days[dkey(addDays(pdate(t), -i))]?.sleep));
  if (sl != null && sl < 7) T.push({ pr: 70, t: 'Spíš málo', b: `Průměr ${nf(sl, 1)} h za 7 dní. Cíl 8–9 h – spánek dělá na nabírání víc než cokoli z talíře.` });
  // 3) vážení
  if (k === t && BD().days[t]?.weight == null && new Date().getHours() < 12) T.push({ pr: 65, t: 'Ranní vážení', b: 'Nalačno po záchodě, ještě před pitím. Stačí aspoň 3× týdně, ideálně každý den.' });
  // 4) doporučení k tomu, co dnes jíš
  const c = cyc(k); if (c && !c.before) { const day = planDayF(c.w, c.di, k); const R = RX(); SLOTS.forEach(([s]) => { const r = R[day.jidla[s]]; if (!r) return;
    DOP().filter(d => d.plati_pro && !d.plati_pro.vse && ((d.plati_pro.recepty || []).includes(r.kod) || (d.plati_pro.suroviny || []).some(x => r.suroviny.some(i => i.surovina === x)))).forEach(d => T.push({ pr: 40, t: d.nazev, b: `${d.co} ${d.proc}`, d: d.id + s })); }); }
  // 5) chuť: jídlo, které ti nechutná, je dnes v plánu
  const TS = (F().taste || {}); if (c && !c.before) { const day = planDayF(c.w, c.di, k); Object.values(day.jidla).forEach(id => { const L = TS[id]; if (L && L.length >= 2) { const a = L.reduce((x, y) => x + y.v, 0) / L.length; if (a < 3.5) T.push({ pr: 55, t: `${RX()[id]?.nazev || id} ti nechutná`, b: `Průměr ${nf(a, 1)}/5. Zkus koření nebo náhradu suroviny, nebo to vezmi do chatu s Claudem.` }); } }); }
  // 6) obecné (koření) – jen když nic jiného
  DOP().filter(d => d.plati_pro && d.plati_pro.vse).forEach(d => T.push({ pr: 10, t: d.nazev, b: `${d.co} ${d.proc}` }));
  const seen = new Set(); return T.filter(x => !seen.has(x.t) && seen.add(x.t)).sort((a, b) => b.pr - a.pr);
}
function tipHTML(k) {
  const L = tipsFor(k); if (!L.length) return ''; const top = L[0].pr; const pool = L.filter(x => x.pr >= top - 15); const n = Math.floor(toU(k) / 864e5);
  const a = pool[n % pool.length]; const b = L.find(x => x !== a && x.pr >= 40);
  const one = x => `<div class="dtip"><b>${esc(x.t)}</b><p>${esc(x.b)}</p></div>`;
  return `<div class="dtips"><div class="lbl">Na co se dnes zaměřit</div>${one(a)}${b ? one(b) : ''}</div>`;
}

// ---------- Dnes: nahradit ferment řádek + tip dne, sloučit úpravy ----------
fermRow = function () { return ''; };
tipDne = function (k) { return tipHTML(k); };
const _61den = XV['f-den'];
XV['f-den'] = function () {
  let h = _61den(); const k = view.d || today();
  h = h.replace(/<em class="tag o">([^<]*)<\/em>/g, (m, t) => `<em class="tag o">${esc(mergeMods(t.replace(/&amp;/g, '&')))}</em>`);
  const x = extrasHTML(k);
  h = h.replace(/<div class="fsec"><div class="lbl">Navíc k dnešku<\/div><ul class="fup">[\s\S]*?<\/ul><\/div>/, '');
  if (x) { const i = h.indexOf('<div class="dtips">'); h = i >= 0 ? h.slice(0, i) + x + h.slice(i) : (h.includes('<div class="fsec"><div class="lbl fsuph">') ? h.replace('<div class="fsec"><div class="lbl fsuph">', x + '<div class="fsec"><div class="lbl fsuph">') : h.replace(/(<div class="fmeals">[\s\S]*?<\/div>)/, '$1' + x)); }
  return h;
};
