// ===================== v2.68: hodnocení dne – jedna škála pocitu, čipy pro svaly, klouby a stolici; připravenost bez zdvojení spánku =====================
// ---------- převod: únava + energie + nálada → pocit 1–5 (5 = nabitý), původní hodnoty zůstávají v old3 ----------
(function () {
  if (S.settings.mig3feel) return; const D = BD().days || {};
  Object.values(D).forEach(d => { const v = [d.fatigue ? 6 - d.fatigue : null, d.energy, d.mood].filter(x => x != null); if (!v.length) return;
    d.old3 = { fatigue: d.fatigue, energy: d.energy, mood: d.mood }; d.feel = Math.round(v.reduce((a, b) => a + b, 0) / v.length); delete d.fatigue; delete d.energy; delete d.mood; });
  S.settings.mig3feel = 1; save(true);
})();

// ---------- připravenost: systémová (WHOOP nebo spánek + pocit), bolest je lokální ----------
ready = function (k = today()) {
  const d = BD().days[k] || {}; const w = (typeof wDay === 'function' ? wDay(k) : null) || {}; const P = [];
  if (w.rec != null) P.push([w.rec, 60, 'WHOOP']);   // recovery už v sobě má spánek a HRV
  else { const sl = d.sleep ?? w.sleepH; if (sl != null) P.push([Math.max(0, Math.min(100, (sl - 5) / 3.5 * 100)), 40, 'spánek']); if (d.sleepQ) P.push([(d.sleepQ - 1) / 4 * 100, 20, 'kvalita spánku']); }
  if (d.feel) P.push([(d.feel - 1) / 4 * 100, 40, 'pocit']);
  if (!P.length || (P.length < 2 && w.rec == null)) return null;
  const sc = Math.round(P.reduce((s, p) => s + p[0] * p[1], 0) / P.reduce((s, p) => s + p[1], 0));
  const lvl = sc >= 75 ? 'go' : sc >= 55 ? 'ok' : sc >= 40 ? 'cut' : 'rest';
  const T = { go: ['Plný trénink', 'Jeď podle plánu, top sety naplno.'], ok: ['Normální trénink', 'Podle plánu, selhání jen tam, kde ho plán má.'], cut: ['Bez selhání', 'Série i váhy podle plánu, ale u každé série nech 2 opakování v rezervě.'], rest: ['Lehký den', 'Zvaž volno navíc nebo jen lehký pohyb. Trénink se posune na zítra.'] }[lvl];
  const jv = d.joint?.v || 0, sv = d.sore?.v || 0; const ex = [];
  if (jv >= 5) ex.push(`Bolí ${d.joint.place || 'kloub'} (${jv}/10): u všech cviků 2 opakování v rezervě, cviky, které ho zatěžují, lehčí váhou nebo vyměň.`);
  else if (jv >= 3) ex.push(`${d.joint.place || 'Kloub'} ${jv}/10: cviky, které ho zatěžují, bez selhání.`);
  if (sv >= 6) ex.push(`Svaly ${sv}/10${d.sore.part ? ` (${d.sore.part})` : ''}: tyhle partie dnes bez selhání.`);
  return { sc, lvl, t: T[0], b: T[1], extra: ex.join(' '), n: P.length, src: P.map(p => p[2]) };
};
// cviky zatěžující bolavý kloub podle místa
const JOINT_RX = [[/loket|lokt/i, /triceps|biceps|curl|brachio|tlak|extenze|stlačov/i], [/rame/i, /tlak|delt|ramen|upažov|předpaž|pullover|pec deck|stahov/i], [/zápěst/i, /zápěst|předloktí|curl|tlak/i],
  [/kolen|koleno/i, /dřep|předkop|kvadri|zakopáv|zákop|leg press|lýtka ve stoji/i], [/bedr|kříž|záda|páteř/i, /mrtvý|rdl|hyperext|t-bar|dřep/i], [/kyčel|tříslo/i, /dřep|addukt|abdukt|mrtvý|rdl|hyperext/i], [/krk|šíj/i, /krk|shrug|tlak na ramena/i]];
function jointEx(s) {
  const d = BD().days[s.date] || {}; if (!(d.joint?.v >= 3) || !d.joint.place) return [];
  const rx = JOINT_RX.filter(([p]) => p.test(d.joint.place)).map(x => x[1]); if (!rx.length) return [];
  return s.entries.map(e => exById(e.exId)).filter(Boolean).filter(ex => rx.some(r => r.test(`${ex.name} ${ex.muscle || ''}`))).map(ex => ex.name.split(',')[0]);
}
// v zápisu tréninku: štítek u cviku, který zatěžuje bolavý kloub
const _84body = exBody;
exBody = function (s, e, ex) { const h = _84body(s, e, ex); if (s.end || s.date !== today() || !ex) return h; const L = jointEx(s); if (!L.includes(ex.name.split(',')[0])) return h;
  const d = BD().days[s.date]; return `<p class="jwarn">Zatěžuje ${esc(d.joint.place)} (${d.joint.v}/10): lehčí váha, 2 opakování v rezervě, nebo cvik vyměň.</p>` + h; };

// ---------- signály: pocit místo únavy, energie a nálady ----------
const _84sig = daySignals;
daySignals = function () {
  const S2 = _84sig(); const D = lastDays(7).map(k => BD().days[k] || {}); const f = avgN(D.map(x => x.feel)); const n = D.filter(x => x.feel).length;
  if (f != null && n >= 3 && f <= 2.3) S2.push({ pr: 82, t: 'Dlouhodobě bez energie', b: `Pocit v průměru ${nf(f, 1)}/5 za 7 dní. Zvaž volno navíc nebo týden bez selhání, spánek 8+ h a zkontroluj, jestli jíš celý plán.` });
  return S2.sort((a, b) => b.pr - a.pr);
};

// ---------- jeden zápis večer ----------
const FEEL5 = [[1, 'Vyřízený'], [2, 'Unavený'], [3, 'Normál'], [4, 'Dobrý'], [5, 'Nabitý']];
A['ev-open'] = () => {
  const k = today(); const d = BD().days[k] || {}; const sp = new Set((d.sore?.part || '').split(',').map(x => x.trim()).filter(Boolean));
  const scale = (f, a, b, v, la, lb) => `<div class="evs ${b - a > 5 ? 'many' : ''}" data-f="${f}">${[...Array(b - a + 1)].map((_, i) => { const x = a + i; return `<button class="${v === x ? 'on' : ''}" data-a="ev-sc" data-f="${f}" data-v="${x}">${x}</button>`; }).join('')}</div><div class="evl"><small>${la}</small><small>${lb}</small></div>`;
  const tog = (f, bad, lab) => `<div class="evt" data-f="${f}"><button class="chip ${bad ? '' : 'on'}" data-a="ev-tog" data-f="${f}" data-v="0">V pohodě</button><button class="chip ${bad ? 'on' : ''}" data-a="ev-tog" data-f="${f}" data-v="1">${lab}</button></div>`;
  const soreBad = d.sore?.v > 0, jointBad = d.joint?.v > 0, stoolBad = d.stool && d.stool !== 'ok';
  sheet(`<h2>Hodnocení dne</h2><p class="mut" style="margin:4px 0 16px">${flong(k)}</p>
    <div class="evr"><div class="evh"><b>Jak se cítíš</b><small>únava, energie a nálada dohromady</small></div><div class="evfeel">${FEEL5.map(([v, l]) => `<button class="${d.feel === v ? 'on' : ''}" data-a="ev-sc" data-f="feel" data-v="${v}"><b>${v}</b><small>${l}</small></button>`).join('')}</div></div>
    <div class="evr"><div class="evh"><b>Hlad</b></div>${scale('hunger', 1, 5, d.hunger, '1 žádný', '5 pořád')}</div>
    <div class="evr"><div class="evh"><b>Jak šel den</b></div>${scale('dayRate', 1, 5, d.dayRate, '1 špatně', '5 skvěle')}</div>
    <div class="evr"><div class="evh"><b>Svaly</b></div>${tog('sore', soreBad, 'Bolí')}<div class="evx" data-x="sore" ${soreBad ? '' : 'hidden'}>${scale('sore', 1, 10, d.sore?.v, '1 lehce', '10 nejde to')}<div class="chips evp">${PARTS.map(p => `<button class="chip ${sp.has(p) ? 'on' : ''}" data-a="ev-part" data-v="${p}">${p}</button>`).join('')}</div></div></div>
    <div class="evr"><div class="evh"><b>Klouby a šlachy</b></div>${tog('joint', jointBad, 'Bolí')}<div class="evx" data-x="joint" ${jointBad ? '' : 'hidden'}>${scale('joint', 1, 10, d.joint?.v, '1 lehce', '10 ostrá bolest')}<div class="form"><label class="f">Kde<input id="ev-jp" value="${esc(d.joint?.place || '')}" placeholder="např. pravý loket"></label></div></div></div>
    <div class="evr"><div class="evh"><b>Stolice</b></div>${tog('stool', stoolBad, 'Jinak')}<div class="evx" data-x="stool" ${stoolBad ? '' : 'hidden'}><div class="chips evst">${STOOL.filter(x => x[0] !== 'ok').map(([v, l]) => `<button class="chip ${d.stool === v ? 'on' : ''}" data-a="ev-stool" data-v="${v}">${l}</button>`).join('')}</div></div></div>
    <div class="form"><label class="f">Poznámka ke dni<input id="ev-note" value="${esc(d.dayNote || '')}" placeholder="co se povedlo, co ne"></label></div>
    <div class="actions"><button class="btn" data-a="close">Zavřít</button><button class="btn white" data-a="ev-save">Uložit</button></div>`);
};
A['ev-sc'] = b => { const f = b.dataset.f; const on = !b.classList.contains('on'); $$(`[data-a="ev-sc"][data-f="${f}"]`).forEach(x => x.classList.toggle('on', on && x === b)); };
A['ev-tog'] = b => { const f = b.dataset.f; $$(`.evt[data-f="${f}"] .chip`).forEach(x => x.classList.toggle('on', x === b)); const x = $(`.evx[data-x="${f}"]`); if (x) x.hidden = b.dataset.v !== '1'; };
A['ev-save'] = () => {
  const k = today(); const d = BD().days[k] = BD().days[k] || {}; const g = f => { const x = $(`[data-a="ev-sc"][data-f="${f}"].on`); return x ? +x.dataset.v : null; };
  const bad = f => $(`.evt[data-f="${f}"] .chip.on`)?.dataset.v === '1';
  ['feel', 'hunger', 'dayRate'].forEach(f => { const v = g(f); if (v == null) delete d[f]; else d[f] = v; });
  d.sore = bad('sore') ? { v: g('sore') || 3, part: $$('.evp .chip.on').map(x => x.dataset.v).join(', ') } : { v: 0 };
  d.joint = bad('joint') ? { v: g('joint') || 3, place: ($('#ev-jp').value || '').trim() } : { v: 0 };
  d.stool = bad('stool') ? ($('.evst .chip.on')?.dataset.v || (d.stool !== 'ok' && d.stool) || 'mekka') : 'ok';
  const nt = ($('#ev-note').value || '').trim(); if (nt) d.dayNote = nt; else delete d.dayNote;
  d.evAt = Date.now(); save(true); render(); evResult();
};
// souhrn v Dnes
const _84dn = dnesHTML;
dnesHTML = function () {
  const h = _84dn(); const d = BD().days[today()] || {}; const fl = FEEL5.find(x => x[0] === d.feel);
  const parts = [fl && `cítíš se: ${fl[1].toLowerCase()}`, d.sore?.v > 0 && `svaly ${d.sore.v}`, d.joint?.v > 0 && `${d.joint.place || 'klouby'} ${d.joint.v}`, d.stool && d.stool !== 'ok' && `stolice ${(STOOL.find(x => x[0] === d.stool) || [, ''])[1].toLowerCase()}`].filter(Boolean);
  const done = d.evAt && new Date(d.evAt).toDateString() === new Date().toDateString() || parts.length;
  return h.replace(/<button class="dnr evrow" data-a="ev-open">[\s\S]*?<\/button>/, `<button class="dnr evrow" data-a="ev-open"><span>Večerní hodnocení</span><b>${done ? 'upravit' : 'vyplnit'}</b><small>${parts.length ? parts.join(' · ') : done ? 'všechno v pohodě' : 'jak se cítíš, svaly, klouby – 15 vteřin'}</small></button>`);
};
