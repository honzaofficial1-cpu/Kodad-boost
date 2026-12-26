// ===================== v2.67: nový start tréninku – Upper 1 od 27. 12., grafy od nuly (váhy zůstávají) =====================
(function () {
  if (S.settings.trainReset2712) return; const p = S.program; if (!p || !Array.isArray(p.cycle)) return;
  const i = p.cycle.findIndex(c => c && c.tid && tplById(c.tid)?.name === 'Upper 1');
  if (i > 0) p.cycle = [...p.cycle.slice(i), ...p.cycle.slice(0, i)];
  p.start = '2026-12-27'; p.seq = true; p.rest = Object.fromEntries(Object.entries(p.rest || {}).filter(([k]) => k >= '2026-12-27'));
  S.settings.statsFrom = '2026-12-27'; S.settings.trainReset2712 = 1; save(true);
})();
// grafy a statistiky tréninku počítají jen s tréninky od statsFrom; zápis tréninku, „minule“ a doporučené váhy dál vidí celou historii
function withStats(fn) { return function () { const from = S.settings.statsFrom; if (!from) return fn.apply(this, arguments); const all = S.sessions; S.sessions = all.filter(s => s.date >= from); try { return fn.apply(this, arguments); } finally { S.sessions = all; } }; }
vProg = withStats(vProg); vProgEx = withStats(vProgEx); vTpls = withStats(vTpls); A['pl-ex'] = withStats(A['pl-ex']);
