// ===================== v2.55: data 3.4 – páté jídlo v krocích, „zároveň“, pravidla stojí/vysoko, jídlo mimo plán, kreatin + Dark Knight =====================
const P5_SLOT = ['pate_jidlo', 'Páté jídlo', '21:00'];
const SLOT_NM = { snidane: 'snídaně', obed: 'oběd', svacina: 'svačina', vecere: 'večeře', pate_jidlo: 'páté jídlo' };
const p5Idx = () => (JD.urovne_prijmu?.poradi_nahoru || []).findIndex(m => m.slot === 'pate_jidlo' && m.typ === 'jidlo');
const p5On = step => { const i = p5Idx(); return i >= 0 && step > i; };
const p5List = () => (JD.urovne_prijmu?.pate_jidlo?.recepty || JD.urovne_prijmu?.poradi_nahoru?.[p5Idx()]?.recepty || []).filter(k => RX()[k]);
const p5Kod = () => { const L = p5List(); const v = F().p5; return L.includes(v) ? v : L[0]; };
function syncSlots() { const on = p5On(F().step) && p5Kod(); const i = SLOTS.findIndex(s => s[0] === 'pate_jidlo'); if (on && i < 0) SLOTS.push(P5_SLOT.slice()); if (!on && i >= 0) SLOTS.splice(i, 1); }

// ---------- den: páté jídlo + jídla mimo plán ----------
const _69pd = planDayF;
planDayF = function (w, di, k) {
  const d = _69pd.apply(this, arguments); if (!d) return d; const R = RX();
  if (p5On(F().step)) { const kod = p5Kod(); if (kod && R[kod]) { d.jidla.pate_jidlo = kod; addN(d.soucet_dne, R[kod].hodnoty_porce); } }
  const O = k && (F().offplan || {})[k];
  if (O) Object.entries(O).forEach(([s, o]) => { const r = R[d.jidla[s]]; if (!r) return; addN(d.soucet_dne, r.hodnoty_porce, -1); addN(d.soucet_dne, { kcal: o.kcal || 0, bilkoviny_g: o.b || 0 });
    d.off = d.off || {}; d.off[s] = { ...o, was: r.nazev, kod: r.kod }; delete d.jidla[s]; if (d.upMeal) d.upMeal = d.upMeal.filter(m => m.slot !== s); if (d.z_varky) d.z_varky = d.z_varky.filter(x => x !== s); });
  return d;
};

// ---------- kroky nahoru: páté jídlo, moduly pátého jídla, „zároven“ ----------
// volá ji základní stepMods (v33) pro kroky nad 0
function stepModsUp(step, day) {
  const U = JD.urovne_prijmu, R = RX(); const out = { snidane: [], obed: [], svacina: [], vecere: [], pate_jidlo: [] };
  const apply = (m, k) => {
    const rec = R[day.jidla[m.slot]]; if (!rec || m.typ === 'jidlo') return;
    if (m.typ === 'priloha' && rec.modul_prilohy) out[m.slot].push({ surovina: rec.modul_prilohy.surovina, g: k * rec.modul_prilohy.g, typ: 'příloha' });
    if (m.typ === 'tuk') { const t = m.slot === 'snidane' ? U.modul_tuku.snidane : U.modul_tuku.obed_vecere; if (t) out[m.slot].push({ surovina: t.surovina, g: k * t.g, typ: 'tuk' }); }
  };
  U.poradi_nahoru.slice(0, step).forEach(m => { apply(m, 1); (m.zaroven || []).forEach(z => apply(z, z.moduly ?? 1)); });
  // sloučit stejné suroviny ve slotu, nuly pryč (oběd +1 a −1 modul = beze změny)
  Object.keys(out).forEach(s => { const M = {}; out[s].forEach(x => { const key = x.surovina + '|' + x.typ; M[key] = M[key] ? { ...M[key], g: M[key].g + x.g } : { ...x }; });
    out[s] = Object.values(M).filter(x => Math.abs(x.g) > 0.01); });
  return out;
}
stepWhat = function (s) {
  if (!s) return `<p class="mut" style="font-size:13px;margin:8px 2px 0">Krok ${sgn(0)} = jídelníček přesně podle cyklu.</p>`;
  const U = JD.urovne_prijmu; const list = s > 0 ? U.poradi_nahoru.slice(0, s) : U.poradi_dolu.slice(0, -s);
  const tuk = slot => { const t = slot === 'snidane' ? U.modul_tuku.snidane : U.modul_tuku.obed_vecere; return t ? `${t.g} g ${(SUR(t.surovina).nazev || '').split(' (')[0].toLowerCase()}` : 'modul tuku'; };
  const one = (m, sign) => m.typ === 'jidlo' ? `${sign} páté jídlo (${esc(RX()[p5Kod()]?.nazev || 'P5')})` : m.typ === 'orechy' ? `${sign} ořechy – ${SLOT_NM[m.slot]}` : `${sign} ${m.typ === 'tuk' ? tuk(m.slot) : 'modul přílohy'} – ${SLOT_NM[m.slot]}`;
  return `<ol class="fsteps">${list.map(m => `<li>${one(m, s > 0 ? '+' : '−')}${(m.zaroven || []).length ? `<small>zároveň ${m.zaroven.map(z => `${z.moduly > 0 ? '+' : '−'}${Math.abs(z.moduly)} ${Math.abs(z.moduly) === 1 ? 'modul' : 'moduly'} – ${SLOT_NM[z.slot]}`).join(', ')}</small>` : ''}</li>`).join('')}</ol>`;
};

// render: sloty podle kroku
const _69render = render; render = function () { syncSlots(); return _69render.apply(this, arguments); };
syncSlots();

// ---------- výběr pátého jídla ----------
A['p5-pick'] = () => { const R = RX(); const cur = p5Kod();
  sheet(`<h2>Páté jídlo</h2><p class="mut" style="margin:4px 0 12px">Vyber podle chuti, aplikace si to pamatuje. Do součtu a nákupu se počítá vybrané.</p>
    <div class="p5list">${p5List().map(k => `<button class="p5o ${k === cur ? 'on' : ''}" data-a="p5-set" data-v="${k}"><b>${esc(R[k].nazev)}</b><small>${thou(r0(R[k].hodnoty_porce.kcal))} kcal · B ${r0(R[k].hodnoty_porce.bilkoviny_g)} g</small></button>`).join('')}</div>
    <div class="actions"><button class="btn white" data-a="close">Hotovo</button></div>`); };
A['p5-set'] = b => { F().p5 = b.dataset.v; save(true); $$('#sheet .p5o').forEach(x => x.classList.toggle('on', x === b)); render(); };

// ---------- Dnes: řádky mimo plán + volba pátého jídla ----------
const _69den = XV['f-den'];
XV['f-den'] = function () {
  let h = _69den(); const k = view.d || today(); const c = cyc(k); if (!c || c.before) return h;
  const day = planDayF(c.w, c.di, k); const order = SLOTS.map(s => s[0]);
  Object.entries(day.off || {}).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).forEach(([s, o]) => {
    const sl = SLOTS.find(x => x[0] === s) || [s, s, ''];
    const row = `<button class="fmeal off" data-a="op-ed" data-s="${s}" data-k="${k}"><span class="feat jinak" aria-hidden="true"></span><span class="fmt"><i>${sl[1]}</i><small>${sl[2]}</small></span><span class="fmn"><b>${esc(o.n || 'Jídlo mimo plán')}</b><small><em class="tag op">mimo plán</em> místo: ${esc(o.was)}</small></span><span class="fmk"><span>${thou(r0(o.kcal || 0))}<small> kcal</small></span><em>B ${r0(o.b || 0)} g</em></span></button>`;
    const later = order.slice(order.indexOf(s) + 1); let at = -1;
    for (const x of later) { at = h.indexOf(`<button class="fmeal" data-a="f-meal" data-id="`); const m = new RegExp(`<button class="fmeal[^"]*" data-a="f-meal" data-id="[^"]*" data-s="${x}"`).exec(h); if (m) { at = m.index; break; } at = -1; }
    if (at < 0) { const st = h.indexOf('<div class="fmeals">'); at = st < 0 ? -1 : h.indexOf('</div>', st); }
    if (at >= 0) h = h.slice(0, at) + row + h.slice(at);
  });
  if (day.jidla.pate_jidlo) h = h.replace(/(<button class="fmeal" data-a="f-meal" data-id="[^"]*" data-s="pate_jidlo"[\s\S]*?<\/button>)/, `$1<button class="p5ch" data-a="p5-pick">Vybrat jiné páté jídlo</button>`);
  return h;
};

// ---------- jídlo mimo plán: zápis z receptu ----------
const _69fm = A['f-meal'];
A['f-meal'] = function (b) {
  _69fm.apply(this, arguments); const k = b.dataset.k, s = b.dataset.s; if (!k || !s) return;
  const act = $('#sheet .actions'); const btn = `<button class="btn" data-a="op-ed" data-s="${s}" data-k="${k}">Mimo plán</button>`;
  if (act) act.insertAdjacentHTML('afterbegin', btn); else $('#sheet .pn, #sheet')?.insertAdjacentHTML('beforeend', `<div class="actions">${btn}</div>`);
};
A['op-ed'] = b => {
  const k = b.dataset.k, s = b.dataset.s; const o = ((F().offplan || {})[k] || {})[s] || {}; const c = cyc(k);
  const was = (() => { if (o.kod) return RX()[o.kod]?.nazev; const base = c && !c.before ? _69pd(c.w, c.di, k) : null; return base && RX()[base.jidla[s]]?.nazev; })() || '';
  sheet(`<h2>Jídlo mimo plán</h2><p class="mut" style="margin:4px 0 12px">${esc(SLOT_NM[s] || s)} · ${fday(k)}${was ? ` · místo: ${esc(was)}` : ''}<br>Nahradí plánované jídlo v denním součtu i v hodnocení dne.</p>
    <div class="form"><label class="f">Co jsi jedl<input id="op-n" value="${esc(o.n || '')}" placeholder="např. burger s hranolky"></label>
    <div class="two"><label class="f">Odhad kcal<input id="op-k" inputmode="numeric" value="${o.kcal ?? ''}" placeholder="900"></label><label class="f">Bílkoviny (g)<input id="op-b" inputmode="numeric" value="${o.b ?? ''}" placeholder="40"></label></div></div>
    <div class="actions">${o.kcal != null ? `<button class="btn" data-a="op-del" data-s="${s}" data-k="${k}">Zpět na plán</button>` : `<button class="btn" data-a="close">Zrušit</button>`}<button class="btn white" data-a="op-save" data-s="${s}" data-k="${k}">Uložit</button></div>`);
};
A['op-save'] = b => {
  const k = b.dataset.k, s = b.dataset.s; const kc = num($('#op-k').value), bb = num($('#op-b').value); if (kc == null) return toast('Zadej aspoň odhad kcal');
  const f = F(); f.offplan = f.offplan || {}; (f.offplan[k] = f.offplan[k] || {})[s] = { n: $('#op-n').value.trim(), kcal: Math.round(kc), b: bb != null ? Math.round(bb) : 0 };
  const e = FX().eaten; (e[k] = e[k] || {})[s] = 'jinak'; save(true); closeSheet(); render(); toast('Zapsáno mimo plán');
};
A['op-del'] = b => {
  const k = b.dataset.k, s = b.dataset.s; const f = F(); if (f.offplan?.[k]) { delete f.offplan[k][s]; if (!Object.keys(f.offplan[k]).length) delete f.offplan[k]; }
  const e = FX().eaten[k]; if (e && e[s] === 'jinak') delete e[s]; save(true); closeSheet(); render(); toast('Zpět na plán');
};

// ---------- hodnocení: stojí (+1 hned), vysoko (−1 hned od 2. měsíce) ----------
const _69ev = evalData;
evalData = function () {
  const E = _69ev(); if (!E) return E;
  E.evals.forEach(x => { const base = x.hi / ((PH().pasmo_procent_hmotnosti_za_2_tydny || [0.3, 0.5])[1] / 100); x.pct = base ? x.ch / base * 100 : null;
    x.z2 = x.pct == null ? null : x.pct < 0.1 ? 'stoji' : x.pct > 1 ? 'vysoko' : null; });
  return E;
};
const _69rec = recommend;
recommend = function (E) {
  const out = _69rec(E); if (isCalib() || !E || !E.evals.length) return out;
  const L = E.evals[E.evals.length - 1]; const P = phase(); const f = F();
  const month2 = P.from && addMo(P.from, 1) <= dkey(addDays(pdate(L.mon), 6));
  const id = L.z2 === 'stoji' ? 'stoji' : L.z2 === 'vysoko' && month2 ? 'vysoko' : null; if (!id) return out;
  const r = rule(id); const key = L.mon + ':' + id;
  const card = { t: r.doporuceni, d: (r.kdyz ? 'Pravidlo: ' + r.kdyz + '. ' : '') + `Změna ${sgn(Math.round(L.pct * 100) / 100).replace('.', ',')} % za 2 týdny.`, k: id === 'stoji' ? 'up' : 'down', rec: key, steps: ruleSteps(r), ok: (f.recOk || {})[key] };
  return [...out.filter(x => x.k === 'big'), card];
};

// ---------- suplementy z plánu 3.4: kreatin, Dark Knight ----------
supHint = function (s) { const o = planSup(s); if (!o) return '';
  const ob = Object.entries(o.obsah || {}).map(([n, v]) => `${micFmt(v, CIL()?.[n]?.jednotka || '')} ${unitTx(CIL()?.[n]?.jednotka || '')} ${MIC_NM[n] ? MIC_NM[n].replace('Vitamin ', '') : n}`).join(', ');
  return `Plán: ${esc(o.davka)}${ob ? ' → ' + ob : ''}${o.poznamka ? `<br>${esc(o.poznamka)}` : ''}`; };
const SUP34 = { kre: { dose: 7, unit: 'g', when: [] }, prot: { dose: 19, unit: 'g', when: [], note: 'v receptech, průměr plánu ~19 g/den' } };
const _69sup = XV['f-sup'];
XV['f-sup'] = function () {
  const h = _69sup(); const have = new Set((F().sup || []).map(s => supKey(s.name)));
  const miss = (JD.suplementy_obsah || []).filter(o => !have.has(supKey(o.nazev))); if (!miss.length) return h;
  const box = `<div class="fsec sup34"><div class="lbl">Z jídelníčku – zatím nemáš v zásobách</div>${miss.map((o, i) => `<div class="s34"><div><b>${esc(o.nazev)}</b><small>${esc(o.davka)}</small>${o.poznamka ? `<p>${esc(o.poznamka)}</p>` : ''}</div><button class="btn" data-a="sup34-add" data-v="${esc(o.nazev)}">Přidat</button></div>`).join('')}</div>`;
  const i = h.lastIndexOf('</div>' + tabs()); return i < 0 ? h : h.slice(0, i) + box + h.slice(i);
};
A['sup34-add'] = b => {
  const o = (JD.suplementy_obsah || []).find(x => x.nazev === b.dataset.v); if (!o) return; A['f-supedit']({ dataset: { i: '-1' } });
  const k = supKey(o.nazev); const d = SUP34[k] || { dose: planCount(o) || '', unit: /kap(ek|ky|ka)/.test(o.davka) ? 'kapek' : /kaps|tob|tbl/.test(o.davka) ? 'ks' : 'g' };
  const set = (id, v) => { const el = $('#' + id); if (el) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } };
  set('su-n', o.nazev); if (d.dose) set('su-d', kg(d.dose)); if (d.note) set('su-o', d.note);
  $$('#sheet [data-seg=unit] button').forEach(x => x.classList.toggle('on', x.dataset.v === d.unit));
  setTimeout(() => $('#su-q')?.focus(), 50);
};
