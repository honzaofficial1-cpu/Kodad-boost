// ===================== v2.66: jídelníček 4.0 – cyklus 1 týden, karty jídel, volné místo, záměny =====================
const is40 = () => parseFloat(JD.meta?.verze) >= 4;
// ---------- jednorázový převod uložených dat na 4.0 ----------
(function () {
  if (!is40() || S.settings.mig40) return; const f = F(); const t = today();
  if (typeof setStep === 'function') { if (f.step !== 0) setStep(0, 'jídelníček 4.0'); } else f.step = 0;
  const X = FX(); if (X.swaps) Object.keys(X.swaps).forEach(k => { if (k >= t) delete X.swaps[k]; });
  if (f.fermPick) Object.keys(f.fermPick).forEach(k => { if (k >= t) delete f.fermPick[k]; }); delete f.fermDef;
  // kalibrace znovu: od neděle 27. 12. (týdny se počítají od pondělí 28. 12., první týden se nehodnotí)
  const ph = f.phase || {}; f.phase = { id: 'kalibrace', from: '2026-12-27', log: [...(ph.log || []), { d: t, from: ph.id || null, to: 'kalibrace', why: 'jídelníček 4.0 – kalibrace znovu od 27. 12.' }] };
  f.calStart = '2026-12-28'; delete f.maint;
  S.settings.mig40 = 1; save(true);
})();

// ---------- volné místo: večeře St, Čt, Ne – H5 / H4 / H-V2, platí pro celý týden ----------
const VM = () => JD.stavebnice?.volne_misto;
const vmPick = () => { const v = VM(); if (!v) return null; const p = F().volne; return v.moznosti.includes(p) ? p : v.vychozi; };
const _81pd = planDayF;
planDayF = function (w, di, k) {
  const d = _81pd.apply(this, arguments); const v = VM(); if (!d || !v) return d; const base = JD.cyklus[w]?.dny[di];
  if (!base || !v.dny.includes(base.den) || d.jidla[v.slot] !== v.vychozi) return d; const p = vmPick(); const R = RX(); if (p === v.vychozi || !R[p]) return d;
  addN(d.soucet_dne, R[v.vychozi].hodnoty_porce, -1); addN(d.soucet_dne, R[p].hodnoty_porce); d.jidla[v.slot] = p; d.volne = true; return d;
};
A['vm-set'] = b => { F().volne = b.dataset.v; save(true); const y = $('#app').scrollTop; render(); $('#app').scrollTop = y; toast('Volné místo: ' + RX()[b.dataset.v].nazev); };
function vmRow(k) {
  const v = VM(); const c = cyc(k); if (!v || !c || c.before) return ''; const base = JD.cyklus[c.w].dny[c.di]; if (!v.dny.includes(base.den)) return ''; const R = RX(); const cur = vmPick();
  return `<div class="vmr"><div class="vmh"><b>Volné místo · večeře ${v.dny.join(', ')}</b><small>Vaří se ×3, volba platí pro celý týden</small></div><div class="seg vms">${v.moznosti.map(x => `<button class="${x === cur ? 'on' : ''}" data-a="vm-set" data-v="${x}">${esc((R[x]?.nazev || x).split(/ s | se /)[0])}<small>${r0(R[x]?.hodnoty_porce.kcal || 0)} kcal</small></button>`).join('')}</div></div>`;
}

// ---------- Dnes: karta pod názvem jídla + přepínač volného místa u večeře ----------
const _81den = XV['f-den'];
XV['f-den'] = function () {
  let h = _81den(); const k = view.d || today(); const R = RX();
  h = h.replace(/(<button class="fmeal[^"]*" data-a="f-meal" data-id="([^"]+)" data-s="([^"]+)"[\s\S]*?<span class="fmn"><b>[\s\S]*?<\/b>)/g, (m, a, id) => R[id]?.karta ? `${a}<span class="fkarta">${esc(R[id].karta)}</span>` : m);
  const vm = vmRow(k); if (vm) { const re = /<button class="fmeal[^"]*" data-a="f-meal" data-id="[^"]+" data-s="vecere"[\s\S]*?<\/button>/; if (re.test(h)) h = h.replace(re, x => x + vm); }
  return h;
};
// Týden: karta jídla v buňce není (málo místa) – jen recept

// ---------- záměny surovin (stavebnice.zameny) v Plánu / Pokroku ----------
function zamenyHTML() {
  const Z = JD.stavebnice?.zameny; if (!Z) return ''; const nm = s => esc((SUR(s).nazev || s).split(' (')[0]);
  const tab = (t, o, kc) => `<div class="zmt"><div class="zmh"><b>${t}</b><small>${esc(o.popis || '')}</small></div>${o.polozky.map(p => `<div class="zmr"><span>${nm(p.surovina)}</span><b>${p.g} g</b>${kc ? `<em>${p.kcal} kcal</em>` : ''}</div>`).join('')}${o.poznamka ? `<p class="zmn">${esc(o.poznamka)}</p>` : ''}</div>`;
  const ov = JD.nahrady_ovoce || JD.stavebnice?.nahrady_ovoce || PN().nahrady_ovoce;
  return `<details class="zam"><summary>Záměny surovin</summary><p class="zmp">${esc(Z.pravidlo)}</p>${tab('Bílkoviny', Z.bilkoviny, true)}${tab('Přílohy', Z.prilohy)}${tab('Tuky', Z.tuky)}${ov && ov.polozky ? `<div class="zmt"><div class="zmh"><b>Ovoce</b><small>~20 g sacharidů</small></div><p class="zmn" style="margin:0 0 4px">${esc(ov.princip || '')}</p>${ov.polozky.map(p => `<div class="zmr"><span>${esc(p.nazev)}</span><b>${p.g} g</b><em></em></div>`).join('')}</div>` : ''}</details>`;
}
const _81vy = XV['f-vyvoj'];
XV['f-vyvoj'] = function () { const h = _81vy(); const z = zamenyHTML(); if (!z) return h; const i = h.indexOf('<div class="pokplan">'); return i >= 0 ? h.slice(0, i) + z + h.slice(i) : h.replace('</div>' + tabs(), z + '</div>' + tabs()); };
// ---------- texty 4.0, které jinde nejsou vidět (záměny a mimořádné dny, nákup a příprava) ----------
const mdLite = t => esc(String(t || '')).split('\n').map(l => /^##\s+/.test(l) ? `<p class="tx4h">${l.replace(/^##\s+/, '')}</p>` : /^- /.test(l) ? `<p class="tx4l">${l.slice(2)}</p>` : l.trim() ? `<p class="tx4p">${l}</p>` : '').join('').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const _81vy2 = XV['f-vyvoj'];
XV['f-vyvoj'] = function () { const h = _81vy2(); const T = PN().texty || {}; const add = [['nakup_a_priprava', 'Nákup a vaření'], ['zameny_a_mimoradne_dny', 'Záměny a mimořádné dny']].filter(([k]) => T[k] && !h.includes(esc(String(T[k]).split('\n').find(l => l.trim() && !/^#/.test(l)) || '').slice(0, 30)));
  if (!add.length) return h; const box = add.map(([k, l]) => `<details class="zam"><summary>${l}</summary><div class="tx4">${mdLite(T[k])}</div></details>`).join('');
  const i = h.indexOf('<div class="pokplan">'); return i >= 0 ? h.slice(0, i) + box + h.slice(i) : h.replace('</div>' + tabs(), box + '</div>' + tabs()); };
