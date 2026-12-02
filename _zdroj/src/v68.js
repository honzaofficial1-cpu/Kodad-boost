// ===================== v2.54: Upper 1 / Upper 2 přesně podle zadání (pořadí, série, rozsahy) =====================
// rozsahy jen pro jeden trénink (t.rg) – při startu tréninku se použijí pro daný cvik
const _68add = addEntry;
addEntry = function (s, exId, n) {
  const tp = s && s.tid && tplById(s.tid); const rg = tp && tp.rg && tp.rg[exId];
  if (!rg || !rg.length) return _68add(s, exId, n);
  const r = _68add(s, exId, rg.length); const e = s.entries[s.entries.length - 1];
  if (e && e.exId === exId) { e.rg = rg.map(c => ({ ...c })); e.n = rg.length; rgApplyEntry(e, e.rg); e.sets.length = rg.length; }
  return r;
};
const _68rgs = A['rg-save'];
A['rg-save'] = b => {
  const s = sesById(view.id); const e = s && s.entries[rgDraft.idx]; const tp = s && s.tid && tplById(s.tid);
  if (!e || !tp || !tp.rg || !tp.rg[e.exId]) return _68rgs(b);
  if (!rgValid()) return; tp.rg[e.exId] = rgDraft.sets.map(c => ({ ...c })); tp.n = tp.n || {}; tp.n[e.exId] = tp.rg[e.exId].length;
  e.rg = tp.rg[e.exId].map(c => ({ ...c })); e.n = e.rg.length; rgApplyEntry(e, e.rg); refillWeights(s); save(true); closeSheet(); render(); toast('Uloženo pro ' + tp.name);
};
(function () {
  if (S.settings.migUpp5) return;
  const R = (a, b, f) => ({ min: a, max: b, fail: !!f });
  const U1 = [['T-bar s oporou hrudníku, široký úchop', [R(5, 7), R(7, 9)]], ['Šikmý tlak na stroji, úzký úchop', [R(5, 7), R(7, 9)]], ['Stahování horní kladky širokým nadhmatem', [R(5, 7)]],
    ['Upažování na stroji', [R(5, 7), R(6, 9)]], ['Pullover na stroji', [R(5, 8)]], ['Pec deck obouruč', [R(5, 7), R(6, 9)]], ['Tricepsové stlačování lana jednoruč', [R(5, 7), R(7, 9)]],
    ['Tricepsová extenze nad hlavou s jednoručkou jednoruč', [R(5, 8)]], ['Preacher curl jednoruč', [R(5, 7), R(7, 9)]], ['Upažování na kladce jednoruč', [R(7, 9)]],
    ['Reverse pec deck delt flys', [R(5, 8, 1)]], ['Bicepsový zdvih na kladce nadhmatem', [R(5, 7)]]];
  const U2 = [['Rovný tlak v multipressu', [R(5, 7), R(6, 8)]], ['T-bar s oporou hrudníku, úzký neutrální úchop', [R(5, 7), R(6, 9)]], ['Upažování na kladce jednoruč', [R(6, 8), R(7, 10)]],
    ['Pullover na stroji', [R(5, 8)]], ['Tlak na ramena vsedě v multipressu', [R(4, 6), R(5, 8)]], ['Stahování horní kladky širokým nadhmatem', [R(5, 7)]], ['Pec deck obouruč', [R(5, 7), R(6, 9)]],
    ['Incline curl', [R(5, 8), R(6, 9)]], ['Tricepsová extenze nad hlavou s jednoručkou jednoruč', [R(5, 8), R(6, 9)]], ['Tricepsové stlačování lana jednoruč', [R(5, 7)]], ['Reverse pec deck jednoruč', [R(7, 9)]]];
  const norm = x => String(x || '').toLowerCase().replace(/\s*\+\s*kelso.*$/, '').replace(/\s+/g, ' ').trim();
  const by = n => S.exercises.find(e => norm(e.name) === norm(n)) || S.exercises.find(e => norm(e.name).startsWith(norm(n)));
  const u1 = S.templates.find(t => t.name === 'Upper 1'), u2 = S.templates.find(t => t.name === 'Upper 2');
  const all = [...U1, ...U2].map(([n]) => [n, by(n)]); const miss = all.filter(x => !x[1]).map(x => x[0]);
  if (!u1 || !u2 || miss.length) { S.settings.migUpp5miss = miss; setTimeout(() => toast('Plán neupraven – chybí cvik: ' + (miss.join(', ') || 'Upper 1/2')), 1500); return; }
  // společné rozsahy cviku: 2sériový zápis určuje oba rozsahy; 1sériový jen top, pokud cvik jinde 2sériový není
  const spec = {}; [...U1, ...U2].forEach(([n, sets]) => { const id = by(n).id; (spec[id] = spec[id] || []).push(sets); });
  Object.entries(spec).forEach(([id, L]) => { const ex = exById(id); const two = L.find(x => x.length >= 2);
    if (two) ex.sets = two.map(c => ({ ...c })); else { ex.sets = ex.sets.length ? ex.sets.map(c => ({ ...c })) : [{ ...L[0][0] }]; ex.sets[0] = { ...L[0][0] }; } });
  const apply = (t, L) => { t.ex = []; t.n = {}; t.rg = {}; L.forEach(([n, sets]) => { const ex = by(n); t.ex.push(ex.id); t.n[ex.id] = sets.length;
    const def = adjSets(ex.sets, sets.length); if (sets.some((c, i) => !def[i] || def[i].min !== c.min || def[i].max !== c.max || !!def[i].fail !== c.fail)) t.rg[ex.id] = sets.map(c => ({ ...c })); }); };
  apply(u1, U1); apply(u2, U2);
  delete S.settings.migUpp5miss; S.settings.migUpp5 = 1; save(true);
})();
