// ===================== v2.63: hodnocení dne na jeden zápis, připravenost s dopadem na trénink, signály z hodnocení a měr =====================
const avgN = a => { const L = a.filter(x => x != null && !isNaN(x)); return L.length ? L.reduce((s, x) => s + x, 0) / L.length : null; };
const lastDays = (n, k = today()) => [...Array(n)].map((_, i) => dkey(addDays(pdate(k), -i)));

// ---------- připravenost 0–100 ----------
function ready(k = today()) {
  const d = BD().days[k] || {}; const w = wDay(k) || {}; const P = [];
  const sl = d.sleep ?? w.sleepH; if (sl != null) P.push([Math.max(0, Math.min(100, (sl - 5) / 3.5 * 100)), 25, 'spánek']);
  if (w.rec != null) P.push([w.rec, 20, 'WHOOP']);
  if (d.fatigue) P.push([(5 - d.fatigue) / 4 * 100, 20, 'únava']);
  if (d.sore?.v != null) P.push([(10 - d.sore.v) * 10, 15, 'svaly']);
  if (d.joint?.v != null) P.push([(10 - d.joint.v) * 10, 10, 'klouby']);
  if (d.sleepQ) P.push([(d.sleepQ - 1) / 4 * 100, 10, 'kvalita spánku']);
  if (P.length < 2) return null;
  let sc = Math.round(P.reduce((s, p) => s + p[0] * p[1], 0) / P.reduce((s, p) => s + p[1], 0));
  const jv = d.joint?.v || 0; if (jv >= 5) sc = Math.min(sc, 50);
  const lvl = sc >= 75 ? 'go' : sc >= 55 ? 'ok' : sc >= 40 ? 'cut' : 'rest';
  const T = { go: ['Plný trénink', 'Jeď podle plánu, top sety naplno.'], ok: ['Normální trénink', 'Podle plánu, ale selhání jen tam, kde je v plánu F.'], cut: ['Ubrat', 'O sérii méně u každého cviku a bez selhání. Váhy klidně stejné.'], rest: ['Lehký den', 'Zvaž volno navíc nebo jen lehký pohyb. Trénink se posune na zítra.'] }[lvl];
  const extra = jv >= 4 ? `Bolí ${d.joint.place || 'kloub'} (${jv}/10): cviky, které ho zatěžují, vynech nebo uber váhu.` : '';
  return { sc, lvl, t: T[0], b: T[1], extra, n: P.length };
}
const readyChip = r => r ? `<span class="rdy ${r.lvl}"><b>${r.sc}</b>${r.t}</span>` : '';

// ---------- signály z posledních 7 dní (hodnocení) a z měr ----------
function measSig() {
  const M = BD().meas || {}; const L = Object.keys(M).filter(k => M[k].waist != null).sort(); if (L.length < 2) return null;
  const last = L[L.length - 1]; const prevs = L.filter(k => daysBetween(k, last) >= 21); const first = prevs.length ? prevs[prevs.length - 1] : L[0];
  const wAt = k => avgN([-3, -2, -1, 0, 1, 2, 3].map(i => BD().days[dkey(addDays(pdate(k), i))]?.weight));
  const w1 = wAt(first), w2 = wAt(last); if (w1 == null || w2 == null) return null;
  const dW = w2 - w1, dP = M[last].waist - M[first].waist; const days = daysBetween(first, last);
  const base = `Od ${fday(first)} (${days} dní): váha ${dW >= 0 ? '+' : '−'}${nf(Math.abs(dW), 1)} kg, pas ${dP >= 0 ? '+' : '−'}${nf(Math.abs(dP), 1)} cm.`;
  if (dW >= 0.5) { const r = dP / dW; if (r > 1) return { pr: 88, k: 'warn', t: 'Pas roste rychle vůči váze', b: `${base} Víc než 1 cm na kilo znamená spíš tuk. Při dalším hodnocení zvaž krok −1 a hlídej kroky.` };
    if (r <= 0.5) return { pr: 45, k: 'good', t: 'Nabíráš kvalitně', b: `${base} Pas roste pomalu, váha jde nahoru – tak to má být.` };
    return { pr: 35, k: 'ok', t: 'Poměr pas a váha v pořádku', b: base }; }
  if (dW < 0.3 && dP >= 1) return { pr: 80, k: 'warn', t: 'Pas roste, váha stojí', b: `${base} Zkontroluj, jestli měříš stejně (ráno, po výdechu, ve výši pupku).` };
  return { pr: 20, k: 'ok', t: 'Míry beze změny', b: base };
}
function daySignals() {
  const K = lastDays(7); const D = K.map(k => BD().days[k] || {}); const S2 = [];
  const cnt = f => D.filter(f).length;
  const hu = avgN(D.map(x => x.hunger)), en = avgN(D.map(x => x.energy)), fa = avgN(D.map(x => x.fatigue)), mo = avgN(D.map(x => x.mood));
  if (hu != null && cnt(x => x.hunger) >= 3) { if (hu >= 4) S2.push({ pr: 72, t: 'Hlad drží vysoko', b: `Průměr ${nf(hu, 1)}/5 za 7 dní. Když se váha zároveň hýbe pomalu, je při dalším hodnocení krok +1 na místě. Do té doby víc zeleniny a bílkovin ke každému jídlu.` });
    if (hu <= 1.8) S2.push({ pr: 55, t: 'Skoro žádný hlad', b: `Průměr ${nf(hu, 1)}/5. Jídla rozlož pravidelně a tekuté kalorie (kefír, smoothie) ber jako pomoc, ne jako navíc.` }); }
  if (fa != null && cnt(x => x.fatigue) >= 3 && fa >= 3.5) S2.push({ pr: 82, t: 'Únava drží vysoko', b: `Průměr ${nf(fa, 1)}/5 za 7 dní. Zvaž volno navíc nebo lehčí týden (o sérii méně) a spánek 8+ h.` });
  if (en != null && cnt(x => x.energy) >= 3 && en <= 2.3) S2.push({ pr: 65, t: 'Málo energie', b: `Průměr ${nf(en, 1)}/5. Hlídej sacharidy před tréninkem a spánek, zkontroluj, jestli jíš celý plán.` });
  if (mo != null && cnt(x => x.mood) >= 3 && mo <= 2.3) S2.push({ pr: 60, t: 'Nálada je dlouhodobě dole', b: `Průměr ${nf(mo, 1)}/5 za 7 dní. Stojí za to to s někým probrat – a nepřitlačovat v tréninku.` });
  const J = {}; D.forEach(x => { if (x.joint?.v >= 4) { const p = (x.joint.place || 'kloub').toLowerCase(); J[p] = (J[p] || 0) + 1; } });
  Object.entries(J).filter(([, n]) => n >= 2).forEach(([p, n]) => S2.push({ pr: 86, t: `Opakovaně bolí: ${p}`, b: `${n}× za 7 dní na 4/10 a víc. Uprav nebo vyměň cviky, které to zatěžují. Když to neustupuje, ozvi se fyzioterapeutovi.` }));
  const m = measSig(); if (m && m.k !== 'ok') S2.push(m);
  return S2.sort((a, b) => b.pr - a.pr);
}
// signály i do tipů v Jídle
const _78tips = tipsFor; tipsFor = function (k) { const T = _78tips(k); if (k !== today()) return T; const seen = new Set(T.map(x => x.t)); return [...T, ...daySignals().filter(x => !seen.has(x.t))].sort((a, b) => b.pr - a.pr); };

// ---------- jeden zápis hodnocení dne ----------
const EVF = [
  ['fatigue', 'Únava', 1, 5, '1 svěží', '5 vyřízený'], ['sore', 'Bolest svalů', 0, 10, '0 nic', '10 nejde to'], ['joint', 'Klouby, šlachy', 0, 10, '0 nic', '10 ostrá bolest'],
  ['energy', 'Energie', 1, 5, '1 žádná', '5 nabitý'], ['hunger', 'Hlad', 1, 5, '1 žádný', '5 pořád'], ['mood', 'Nálada', 1, 5, '1 špatná', '5 výborná'], ['dayRate', 'Jak šel den', 1, 5, '1 špatně', '5 skvěle']];
const PARTS = ['hrudník', 'záda', 'ramena', 'biceps', 'triceps', 'předloktí', 'stehna', 'hamstringy', 'hýždě', 'lýtka', 'břicho'];
const evVal = (d, f) => f === 'sore' || f === 'joint' ? d[f]?.v : d[f];
A['ev-open'] = () => {
  const k = today(); const d = BD().days[k] || {}; const sp = new Set((d.sore?.part || '').split(',').map(x => x.trim()).filter(Boolean));
  const sc = ([f, l, a, b, la, lb]) => `<div class="evr"><div class="evh"><b>${l}</b><small>${la} · ${lb}</small></div><div class="evs ${b - a > 5 ? 'many' : ''}" data-f="${f}">${[...Array(b - a + 1)].map((_, i) => { const v = a + i; return `<button class="${evVal(d, f) === v ? 'on' : ''}" data-a="ev-sc" data-f="${f}" data-v="${v}">${v}</button>`; }).join('')}</div></div>`;
  sheet(`<h2>Hodnocení dne</h2><p class="mut" style="margin:4px 0 14px">${flong(k)} · klepni, co sedí. Nemusíš vyplnit všechno.</p>
    ${sc(EVF[0])}${sc(EVF[1])}<div class="chips evp" ${evVal(d, 'sore') ? '' : 'hidden'}>${PARTS.map(p => `<button class="chip ${sp.has(p) ? 'on' : ''}" data-a="ev-part" data-v="${p}">${p}</button>`).join('')}</div>
    ${sc(EVF[2])}<div class="form evj" ${evVal(d, 'joint') ? '' : 'hidden'}><label class="f">Kde<input id="ev-jp" value="${esc(d.joint?.place || '')}" placeholder="např. pravý loket"></label></div>
    ${sc(EVF[3])}${sc(EVF[4])}${sc(EVF[5])}${sc(EVF[6])}
    <div class="form"><label class="f">Poznámka ke dni<input id="ev-note" value="${esc(d.dayNote || '')}" placeholder="co se povedlo, co ne"></label></div>
    <div class="actions"><button class="btn" data-a="close">Zavřít</button><button class="btn white" data-a="ev-save">Uložit</button></div>`);
};
A['ev-sc'] = b => { const f = b.dataset.f; const on = !b.classList.contains('on'); $$(`.evs[data-f="${f}"] button`).forEach(x => x.classList.toggle('on', on && x === b));
  if (f === 'sore') $('.evp').hidden = !(on && +b.dataset.v > 0); if (f === 'joint') $('.evj').hidden = !(on && +b.dataset.v > 0); };
A['ev-part'] = b => b.classList.toggle('on');
A['ev-save'] = () => {
  const k = today(); const d = BD().days[k] = BD().days[k] || {}; const g = f => { const x = $(`.evs[data-f="${f}"] button.on`); return x ? +x.dataset.v : null; };
  ['fatigue', 'energy', 'hunger', 'mood', 'dayRate'].forEach(f => { const v = g(f); if (v == null) delete d[f]; else d[f] = v; });
  const sv = g('sore'); d.sore = sv == null ? undefined : { v: sv, part: $$('.evp .chip.on').map(x => x.dataset.v).join(', ') }; if (!d.sore) delete d.sore;
  const jv = g('joint'); d.joint = jv == null ? undefined : { v: jv, place: ($('#ev-jp').value || '').trim() }; if (!d.joint) delete d.joint;
  const nt = ($('#ev-note').value || '').trim(); if (nt) d.dayNote = nt; else delete d.dayNote;
  d.evAt = Date.now(); save(true); render(); evResult();
};
function evResult() {
  const r = ready(); const S2 = daySignals().slice(0, 3);
  sheet(`<h2>Co z toho plyne</h2>
    ${r ? `<div class="rdbig ${r.lvl}"><div class="rdn"><b>${r.sc}</b><small>připravenost</small></div><div><b>${r.t}</b><p>${esc(r.b)}</p>${r.extra ? `<p class="rdx">${esc(r.extra)}</p>` : ''}</div></div>` : '<p class="mut" style="margin:8px 0">Na připravenost zadej aspoň spánek a únavu.</p>'}
    ${S2.length ? `<p class="lbl" style="margin:16px 2px 8px">Za posledních 7 dní</p>${S2.map(x => `<div class="sig ${x.k || ''}"><b>${esc(x.t)}</b><p>${esc(x.b)}</p></div>`).join('')}` : '<p class="mut" style="margin:14px 2px 0;font-size:13px">Za posledních 7 dní nic, co by chtělo změnu.</p>'}
    <p class="mut" style="font-size:12px;margin:12px 2px 0">Připravenost počítám ze spánku, WHOOPu, únavy, bolesti svalů a kloubů. Promítá se do tréninku dole v kartě a v zápisu tréninku.</p>
    <div class="actions"><button class="btn white" data-a="close">Hotovo</button></div>`);
}
A['ev-res'] = () => evResult();

// ---------- karta Dnešek: jeden řádek hodnocení + připravenost v hlavičce ----------
const _78dn = dnesHTML;
dnesHTML = function () {
  let h = _78dn(); const d = BD().days[today()] || {}; const r = ready();
  h = h.replace(/<button class="dnr" data-a="dn-ed" data-v="(fat|sore|joint|mood|day)">[\s\S]*?<\/button>/g, '');
  const parts = [d.fatigue && `únava ${d.fatigue}`, d.sore?.v != null && `svaly ${d.sore.v}`, d.joint?.v && `klouby ${d.joint.v}`, d.energy && `energie ${d.energy}`, d.mood && `nálada ${d.mood}`, d.dayRate && `den ${d.dayRate}`].filter(Boolean);
  const row = `<button class="dnr evrow" data-a="ev-open"><span>Hodnocení dne</span><b>${parts.length ? 'upravit' : 'vyplnit'}</b><small>${parts.length ? parts.join(' · ') : 'únava, svaly, klouby, energie, hlad, nálada – 20 vteřin'}</small></button>`;
  const fi = h.indexOf('data-v="food"'); const at = fi < 0 ? -1 : h.indexOf('</button>', fi) + 9; h = at > 8 ? h.slice(0, at) + row + h.slice(at) : h.replace(/<\/section>\s*$/, row + '</section>');
  if (r) h = h.replace(/(<div class="dnh"><b>Dnešek<\/b>)/, `$1<button class="rdyb" data-a="ev-res">${readyChip(r)}</button>`);
  return h;
};

// ---------- trénink: připravenost nahoře, při „ubrat“ jedním klepnutím o sérii méně ----------
const _78wk = vWorkout;
vWorkout = function () {
  const h = _78wk(); const s = sesById(view.id); if (!s || s.end || s.date !== today()) return h; const r = ready(); if (!r) return h;
  const cut = (r.lvl === 'cut' || r.lvl === 'rest') && !s.cut;
  const box = `<div class="rdw ${r.lvl}"><div class="rdn"><b>${r.sc}</b><small>připravenost</small></div><div><b>${r.t}</b><p>${esc(r.b)}${r.extra ? ' ' + esc(r.extra) : ''}</p>${cut ? '<button class="btn" data-a="rd-cut">O sérii méně u všech cviků</button>' : s.cut ? '<p class="rdx">Série ubrané.</p>' : ''}</div></div>`;
  const e0 = s.entries[0] ? exCard(s, s.entries[0], 0).slice(0, 60) : ''; const i = e0 ? h.indexOf(e0) : -1; return i < 0 ? h : h.slice(0, i) + box + h.slice(i);
};
A['rd-cut'] = () => { const s = sesById(view.id); if (!s) return; s.entries.forEach(e => { const L = e.sets || []; if (L.length >= 2) { const z = L[L.length - 1]; if (!z || z.reps == null) { L.pop(); e.n = L.length; } } }); s.cut = 1; save(true); render(); toast('U každého cviku o sérii méně'); };

// ---------- Pokrok: signály z hodnocení a měr ----------
const _78vy = XV['f-vyvoj'];
XV['f-vyvoj'] = function () { const h = _78vy(); const S2 = daySignals(); const m = measSig(); const L = [...S2]; if (m && m.k === 'ok' || m && m.k === 'good') { if (!L.includes(m)) L.push(m); }
  if (!L.length) return h; const box = `<section class="sigs"><div class="lbl" style="margin:0 2px 10px">Signály z hodnocení a měr</div>${L.map(x => `<div class="sig ${x.k || ''}"><b>${esc(x.t)}</b><p>${esc(x.b)}</p></div>`).join('')}</section>`;
  const i = h.indexOf('<section class="vhl">'); return i >= 0 ? h.slice(0, i) + box + h.slice(i) : h.replace('<div class="pokplan">', box + '<div class="pokplan">'); };

// ---------- míry: po uložení přehled změn a co z nich plyne ----------
const _78ms = A['b-save-meas'];
A['b-save-meas'] = b => {
  const k = $('#m-date')?.value || today(); const before = JSON.stringify(BD().meas[k] || null); _78ms(b); const now = BD().meas[k]; if (!now || JSON.stringify(now) === before) return;
  const prevK = Object.keys(BD().meas).filter(x => x < k).sort().pop(); const P = prevK ? BD().meas[prevK] : null;
  const rows = MEAS.filter(([f]) => now[f] != null).map(([f, l]) => { const dv = P && P[f] != null ? now[f] - P[f] : null;
    return `<div class="mrw"><span>${l}</span><b>${kg(now[f])} cm</b><em class="${dv == null ? '' : (f === 'waist' ? -dv : dv) > 0.2 ? 'up' : (f === 'waist' ? -dv : dv) < -0.2 ? 'dn' : ''}">${dv == null ? '–' : `${dv > 0 ? '+' : dv < 0 ? '−' : '±'}${nf(Math.abs(dv), 1)}`}</em></div>`; }).join('');
  const m = measSig();
  sheet(`<h2>Míry uložené</h2><p class="mut" style="margin:4px 0 12px">${fday(k)}${prevK ? ` · změna proti ${fday(prevK)}` : ' · první měření, příště uvidíš změny'}</p>
    <div class="mrws">${rows}${now.bf != null ? `<div class="mrw"><span>Tuk (InBody)</span><b>${kg(now.bf)} %</b><em>${P && P.bf != null ? `${now.bf - P.bf >= 0 ? '+' : '−'}${nf(Math.abs(now.bf - P.bf), 1)}` : '–'}</em></div>` : ''}</div>
    ${m ? `<div class="sig ${m.k}" style="margin-top:14px"><b>${esc(m.t)}</b><p>${esc(m.b)}</p></div>` : ''}
    <div class="actions"><button class="btn white" data-a="close">Hotovo</button></div>`);
};
