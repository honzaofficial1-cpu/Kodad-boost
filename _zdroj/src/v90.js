// ===================== v2.72: Motivace v Progresu, plánování tréninků a aktivit v kalendáři =====================
// ---------- Motivace jako záložka Progresu ----------
PG_SUB.splice(3, 0, ['motiv', 'Motivace']);
const _90render = render;
render = function () {
  _90render(); const w = $('#app > .wrap'); if (!w) return; const hd = w.querySelector(':scope > header');
  if (view.n === 'motiv') { if (!w.querySelector('.pgsub')) (hd || w.firstElementChild)?.insertAdjacentHTML(hd ? 'afterend' : 'beforebegin', pgSub()); hd?.querySelectorAll(':scope > button[data-a="tab"]').forEach(b => b.replaceWith(document.createElement('span'))); }
  if (view.n === 'cal') calMarks();
};

// ---------- plán: volno místo tréninku, trénink navíc, naplánované aktivity ----------
const PLANS = () => (S.plans = S.plans || []);
const plansOn = k => PLANS().filter(x => x.date === k).sort((a, b) => (a.time || '99') < (b.time || '99') ? -1 : 1);
const planDone = x => S.activities.some(a => a.type === x.type && (a.date || dkey(new Date(a.ts))) === x.date);
// trénink navíc: v den, kdy má rotace volno, se vezme další trénink z pořadí
seqMap = function () {
  const p = prog(); const t = today(); const fin = finished(); const ex = p.extra || {};
  const key = [t, p.start, fin.length, fin[0]?.id, Object.keys(p.rest || {}).join(','), Object.keys(ex).join(','), p.cycle.map(c => c && c.tid).join(',')].join('|');
  if (_seqMemo.key === key) return _seqMemo.map;
  const L = p.cycle.length, map = {}; let pos = 0; const end = dkey(addDays(pdate(t), 60)); const done = {}; fin.forEach(s => { if (!done[s.date]) done[s.date] = s; });
  for (let k = p.start; k <= end; k = dkey(addDays(pdate(k), 1))) {
    if ((p.rest || {})[k]) { map[k] = null; continue; }
    const e = p.cycle[pos % L];
    if (k < t || (k === t && done[k])) {
      const s = done[k]; const idx = s ? p.cycle.findIndex(c => c && c.tid === s.tid) : -1;
      if (s && idx >= 0) { const j = pos % L; for (let n = 0; n < L; n++) { if (p.cycle[(j + n) % L]?.tid === s.tid) { pos += n + 1; break; } } map[k] = p.cycle[(pos - 1) % L]; continue; }
      if (!e) { map[k] = null; pos++; continue; }
      map[k] = null; continue;
    }
    if (!e && ex[k]) { let n = 1; while (n < L && !p.cycle[(pos + n) % L]) n++; const f = p.cycle[(pos + n) % L]; if (f && tplById(f.tid)) { map[k] = f; pos += n + 1; continue; } }
    map[k] = e && e.tid && tplById(e.tid) ? e : null; pos++;
  }
  _seqMemo = { key, map }; return map;
};
const rotHas = k => { const p = prog(); if (!p || !p.seq) return null; const o = { rest: (p.rest || {})[k], extra: (p.extra || {})[k] }; return o; };

const _90ds = daySheet;
daySheet = function (k) {
  _90ds(k); const pn = $('#sheet .pn') || $('#sheet'); if (!pn || k < today()) return; const p = prog(); const pd = planDay(k); const rh = rotHas(k) || {};
  const done = sessionOn(k)?.end; const L = plansOn(k);
  const rot = !p?.seq || done ? '' : rh.rest ? `<button class="li" data-a="pl-rest" data-k="${k}"><span class="ic">${ico('dumbbell')}</span><div class="t"><b>Vrátit trénink</b><small>Teď volno navíc, další dny se posunuly</small></div></button>`
    : pd ? `<button class="li" data-a="pl-rest" data-k="${k}"><span class="ic">${ico('dumbbell')}</span><div class="t"><b>Dát si volno</b><small>${esc(tplById(pd.tid)?.name || '')} se posune na další den</small></div></button>`
    : `<button class="li" data-a="pl-extra" data-k="${k}"><span class="ic">${ico('dumbbell')}</span><div class="t"><b>${rh.extra ? 'Zrušit trénink navíc' : 'Trénink místo volna'}</b><small>${rh.extra ? 'Den bude zase volný' : 'Vezme se další trénink z pořadí, ostatní se posunou'}</small></div></button>`;
  const acts = L.map(x => `<div class="li plr ${planDone(x) ? 'done' : ''}"><span class="ic">${ico(ACT_TYPES[x.type]?.icon || 'plus')}</span><div class="t"><b>${esc(x.type === 'other' ? (x.label || 'Jiné') : ACT_TYPES[x.type]?.name || x.type)}${x.time ? ` · ${x.time}` : ''}</b><small>${planDone(x) ? 'hotovo' : x.note ? esc(x.note) : 'naplánováno'}</small></div><button class="round ghost" data-a="pl-del" data-id="${x.id}" data-k="${k}" aria-label="Smazat">${ico('x')}</button></div>`).join('');
  pn.querySelector('.actions')?.insertAdjacentHTML('beforebegin', `<div class="plan9"><p class="lbl" style="margin:16px 2px 6px">Plán dne</p><div class="list">${rot}${acts}
    <button class="li" data-a="pl-new" data-k="${k}"><span class="ic">${ico('plus')}</span><div class="t"><b>Naplánovat aktivitu</b><small>box, kolo, sauna, otužování…</small></div></button></div></div>`);
  if (k > today()) pn.querySelectorAll('[data-a="act-new"]').forEach(b => b.remove());
};
A['pl-rest'] = b => { const p = S.program; const k = b.dataset.k; p.rest = p.rest || {}; if (p.rest[k]) delete p.rest[k]; else { p.rest[k] = 1; if (p.extra) delete p.extra[k]; } _seqMemo.key = ''; save(true); render(); daySheet(k); };
A['pl-extra'] = b => { const p = S.program; const k = b.dataset.k; p.extra = p.extra || {}; if (p.extra[k]) delete p.extra[k]; else p.extra[k] = 1; _seqMemo.key = ''; save(true); render(); daySheet(k); };
A['pl-del'] = b => { S.plans = PLANS().filter(x => x.id !== b.dataset.id); save(true); render(); daySheet(b.dataset.k); };
A['pl-new'] = b => { const k = b.dataset.k;
  sheet(`<h2>Naplánovat aktivitu</h2><p class="mut" style="margin:4px 0 12px">${flong(k)}</p><div class="chips plt">${Object.entries(ACT_TYPES).map(([v, t]) => `<button class="chip ${v === 'thai' ? 'on' : ''}" data-a="pl-type" data-v="${v}">${esc(t.name)}</button>`).join('')}</div>
    <div class="form" style="margin-top:12px"><label class="f">Čas<input id="pl-time" type="time"></label><label class="f">Poznámka<input id="pl-note" placeholder="např. sparing, s Petrem"></label></div>
    <div class="actions"><button class="btn" data-a="pl-back" data-k="${k}">Zpět</button><button class="btn white" data-a="pl-save" data-k="${k}">Uložit</button></div>`); };
A['pl-type'] = b => $$('.plt .chip').forEach(x => x.classList.toggle('on', x === b));
A['pl-back'] = b => daySheet(b.dataset.k);
A['pl-save'] = b => { const k = b.dataset.k; const type = $('.plt .chip.on')?.dataset.v || 'other';
  PLANS().push({ id: uid(), date: k, type, time: $('#pl-time').value || '', note: ($('#pl-note').value || '').trim() }); save(true); render(); daySheet(k); toast('Naplánováno'); };
// v minulosti nepotřebné plány po 60 dnech pryč
(function () { const lim = dkey(addDays(new Date(), -60)); if (S.plans?.some(x => x.date < lim)) { S.plans = S.plans.filter(x => x.date >= lim); save(true); } })();

// ---------- kalendář: kroužek u dne s naplánovanou aktivitou, změněné dny rotace ----------
function calMarks() {
  $$('#app .cd[data-k]').forEach(c => { const k = c.dataset.k; const L = plansOn(k).filter(x => !planDone(x)); const r = rotHas(k) || {};
    if (L.length && !c.querySelector('.dot-plan')) c.querySelector('.ds')?.insertAdjacentHTML('beforeend', '<u class="dot-plan"></u>'.repeat(Math.min(2, L.length)));
    if (k >= today() && (r.rest || r.extra)) c.classList.add('rmod'); });
}
// ---------- Dnes a Trénink: co je naplánované ----------
const planLine = k => plansOn(k).filter(x => !planDone(x)).map(x => `${x.type === 'other' ? (x.label || 'Jiné') : ACT_TYPES[x.type]?.name || x.type}${x.time ? ' ' + x.time : ''}`).join(', ');
const _90home = vHome;
vHome = function () { const h = _90home(); const t = planLine(today()); if (!t) return h; return h.replace(/(<div class="hdate">[\s\S]*?<\/div>)/, `$1<button class="plnd" data-a="day" data-k="${today()}"><span>Dnes v plánu</span><b>${esc(t)}</b></button>`); };
const _90trn = XV.trn;
XV.trn = function () {
  const h = _90trn(); const D = [...Array(7)].map((_, i) => dkey(addDays(new Date(), i))).map(k => [k, planLine(k), planDay(k)]).filter(x => x[1] || x[2]);
  const rows = D.map(([k, t, pd]) => `<button class="wkp" data-a="day" data-k="${k}"><span>${k === today() ? 'Dnes' : DOW[pdate(k).getDay()]} ${pdate(k).getDate()}. ${pdate(k).getMonth() + 1}.</span><b>${pd ? esc(tplById(pd.tid)?.name || '') : '<i>volno</i>'}</b><small>${esc(t || '')}</small></button>`).join('');
  const box = `<section class="wkplan"><div class="lbl" style="margin:18px 2px 8px;display:flex;justify-content:space-between"><span>Příštích 7 dní</span><button class="lnk" data-a="tab" data-v="cal">Kalendář</button></div>${rows || '<p class="mut">Nic naplánováno.</p>'}</section>`;
  return h.replace(/<\/div>(<nav class="tabs)/, box + '</div>$1');
};
