// ===================== v2.52: Upper 1 / Upper 2 – víc tahů a tricepsu (18 sérií každý) =====================
(function () {
  if (S.settings.migUpp3) return;
  const by = n => S.exercises.find(e => e.name === n);
  const lat = by('Stahování horní kladky širokým nadhmatem'), pull = by('Pullover na stroji'), tri = by('Tricepsové stlačování lana jednoruč'), oh = by('Tricepsová extenze nad hlavou s jednoručkou jednoruč');
  const u1 = S.templates.find(t => t.name === 'Upper 1'), u2 = S.templates.find(t => t.name === 'Upper 2');
  if (!lat || !pull || !tri || !oh || !u1 || !u2) return;
  const put = (t, id, afterId, n) => { t.ex = t.ex.filter(x => x !== id); const i = t.ex.indexOf(afterId); t.ex.splice(i < 0 ? t.ex.length : i + 1, 0, id); t.n = t.n || {}; t.n[id] = n; };
  u1.n = u1.n || {}; u2.n = u2.n || {};
  // Upper 1: stahování 1×, + pullover 1× za něj; lano 2× beze změny, + extenze nad hlavou 1× za něj
  if (u1.ex.includes(lat.id) && u1.ex.includes(tri.id)) { u1.n[lat.id] = 1; put(u1, pull.id, lat.id, 1); put(u1, oh.id, tri.id, 1); }
  // Upper 2: pullover 1× na svém místě, + stahování 1× za něj; extenze 2× beze změny, + lano 1× za ni
  if (u2.ex.includes(pull.id) && u2.ex.includes(oh.id)) { u2.n[pull.id] = 1; put(u2, lat.id, pull.id, 1); put(u2, tri.id, oh.id, 1); }
  S.settings.migUpp3 = 1; save(true);
})();
