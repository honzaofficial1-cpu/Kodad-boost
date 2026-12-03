// ===================== v2.57: jedna karta Dnešek – váha, spánek, míry i denní hodnocení na jednom místě =====================
const _72rano = ranoHTML;
ranoHTML = () => ''; // samostatný blok Ráno už není, je součástí Dnešku
function ranoForm() { const e = rnEdit; rnEdit = true; try { return _72rano(); } finally { rnEdit = e; } }
function meryRow() {
  const L = Object.keys(BD().meas || {}).sort(); const lm = L[L.length - 1]; const ago = lm ? daysBetween(lm, today()) : null;
  const sub = 'pas 1× týdně · obvody, InBody a fotky 1× za 4 týdny';
  const v = lm == null ? 'zapsat' : ago === 0 ? 'dnes' : ago === 1 ? 'včera' : `před ${ago} dny`;
  return `<button class="dnr" data-a="dn-mery"><span>Míry</span><b>${v}</b><small>${sub}</small></button>`;
}
const _72dn = dnesHTML;
dnesHTML = function () {
  const h = _72dn(); const k = today(); const d = BD().days[k] || {}; const w = wDay(k); const sl = d.sleep ?? w?.sleepH; const sick = !!S.days[k]?.sick;
  const rows = `<button class="dnr" data-a="dn-ed" data-v="rano"><span>Váha</span><b>${d.weight != null ? kg(d.weight) + ' kg' : 'zvážit'}</b><small>${d.weight != null ? (sick ? 'nemocný' : 'ráno nalačno') : 'ráno nalačno, po záchodě'}</small></button>`
    + `<button class="dnr" data-a="dn-ed" data-v="rano"><span>Spánek</span><b>${sl != null ? nf(sl, 1) + ' h' : '–'}</b><small>${d.sleepQ ? `kvalita ${d.sleepQ}/5` : d.sleep == null && w?.sleepH != null ? 'z WHOOPu' : 'hodiny a kvalita'}</small></button>`;
  const i = h.indexOf('</div>', h.indexOf('<div class="dnh">')); let out = i < 0 ? h : h.slice(0, i + 6) + rows + h.slice(i + 6);
  return out.replace(/<\/section>\s*$/, meryRow() + '</section>');
};
const _72ed = A['dn-ed'];
A['dn-ed'] = b => {
  if (b.dataset.v !== 'rano') return _72ed(b);
  sheet(`<h2>Ráno</h2>${ranoForm().replace('<section class="rano">', '<section class="rano insheet">').replace(/<div class="dnh">[\s\S]*?<\/div>/, '<p class="mut" style="margin:0 0 10px">Nalačno, po záchodě. Spánek se doplní z WHOOPu, když ho nezadáš.</p>')}`);
};
const _72rs = A['rn-save'];
A['rn-save'] = b => { _72rs(b); closeSheet(); };
A['dn-mery'] = () => go('mery', { t: 'miry', md: today() });
// recept: gramáže přesně pro ten den (včetně „o 30 g méně k obědu“ za ořechy/kefír)
rcpData = withUP(rcpData);
// dodržení jídelníčku se zapisuje samo z odškrtnutých jídel (Míry, grafy, report, export)
function syncAdh() {
  const E = FX().eaten || {}; let ch = 0;
  for (let i = 0; i < 8; i++) { const k = dkey(addDays(new Date(), -i)); const e = E[k]; if (!e) continue; const v = Object.values(e).filter(Boolean); if (v.length < SLOTS.length) continue;
    const j = v.filter(x => x === 'jinak').length; const a = j === 0 ? 'Ano' : j <= 2 ? 'Částečně' : 'Ne'; const d = BD().days[k] = BD().days[k] || {}; if (d.adherence !== a) { d.adherence = a; ch = 1; } }
  if (ch) save(true);
}
const _72render = render; render = function () { try { syncAdh(); } catch (e) { } return _72render.apply(this, arguments); };
