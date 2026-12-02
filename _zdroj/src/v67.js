// ===================== v2.53: Upper 1 / Upper 2 – jen pořadí cviků =====================
(function () {
  if (S.settings.migUpp4) return;
  const u1 = S.templates.find(t => t.name === 'Upper 1'), u2 = S.templates.find(t => t.name === 'Upper 2'); if (!u1 || !u2) return;
  const idIn = (t, re) => t.ex.find(id => re.test(exById(id)?.name || ''));
  const after = (t, id, afterId) => { if (!id || !afterId || id === afterId) return; t.ex = t.ex.filter(x => x !== id); const i = t.ex.indexOf(afterId); t.ex.splice(i + 1, 0, id); };
  const P = /^Pullover/;
  // U1: T-bar → šikmý tlak → stahování → upažování → pullover → zbytek
  after(u1, idIn(u1, P), idIn(u1, /^Upažování/));
  // U2: rovný tlak → T-bar → upažování → stahování → tlak na ramena → pullover → zbytek
  after(u2, idIn(u2, /^Stahování horní kladky/), idIn(u2, /^Upažování/));
  after(u2, idIn(u2, /^Tlak na ramena/), idIn(u2, /^Stahování horní kladky/));
  after(u2, idIn(u2, P), idIn(u2, /^Tlak na ramena/));
  S.settings.migUpp4 = 1; save(true);
})();
