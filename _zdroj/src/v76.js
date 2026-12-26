// ===================== v2.61: ferment navíc – výběr (kefír, kysané zelí, kimchi, jogurt), přepočet dne =====================
// 4.0: možnosti z plan_nabirani.ferment.moznosti; kimchi nemá surovinu v databázi → pomocná surovina jen s kcal a bílkovinami (mikroživiny 0)
const fermMoz = () => (PN().ferment?.moznosti || []).map(o => ({ s: o.surovina || 'kimchi', g: o.g, kcal: o.kcal, b: o.bilkoviny_g, j: o.jednotka || 'g', name: o.nazev, pozn: o.poznamka }));
const ensKim = () => { const o = (PN().ferment?.moznosti || []).find(x => !x.surovina); if (JD.suroviny && o && !JD.suroviny.kimchi) JD.suroviny.kimchi = { nazev: o.nazev || 'Kimchi nepálivé', na_100g: { kcal: o.kcal / o.g * 100, bilkoviny_g: (o.bilkoviny_g || 0) / o.g * 100 }, kategorie_nakupu: 'Lednice', baleni: null, poznamka: o.poznamka || '' }; };
const fermLabel = o => `${o.name || (SUR(o.s).nazev || o.s).split(' (')[0].replace(/,.*$/, '')} ${o.g} ${o.j}`;
const FERM_OPT = { find: f => fermMoz().map(o => [o.s, o.g, fermLabel(o), o]).find(f), map: f => fermMoz().map(o => [o.s, o.g, fermLabel(o), o]).map(f) };
const FP = () => { const f = F(); f.fermPick = f.fermPick || {}; return f.fermPick; };
const fermChoice = k => FP()[k] || F().fermDef || null;
const macro = (s, g) => { const n = SUR(s).na_100g || {}; const o = {}; ['kcal', 'bilkoviny_g', 'sacharidy_g', 'tuky_g', 'vlaknina_g'].forEach(x => { o[x] = (n[x] || 0) * g / 100; }); return o; };
const _76pd = planDayF;
planDayF = function (w, di, k) {
  ensKim(); const d = _76pd.apply(this, arguments); if (!d || !k) return d; const u0 = (d.upravy || []).find(x => x.typ === 'ferment' && x.g > 0); if (u0) { const o0 = FERM_OPT.find(o => o[0] === u0.surovina); if (o0 && /^Ferment:|\(ten den/.test(u0.text || '')) u0.text = `${o0[2]} – ferment dne`; } const pick = fermChoice(k); if (!pick) return d;
  const opt = FERM_OPT.find(o => o[0] === pick); const u = (d.upravy || []).find(x => x.typ === 'ferment' && x.g > 0); if (!opt || !u || (u.surovina === pick && u.g === opt[1])) return d;
  addN(d.soucet_dne, macro(u.surovina, u.g), -1); addN(d.soucet_dne, macro(opt[0], opt[1]));
  const kdy = (u.text.match(/k (snídani|obědu|svačině|večeři)/) || [])[0] || 'k obědu';
  u.surovina = opt[0]; u.g = opt[1]; u.text = `${opt[2]} – ferment dne`; return d;
};
// řádek fermentu v „Navíc k dnešku“ má tlačítko Změnit
const _76x = extrasHTML;
extrasHTML = function (k) {
  const h = _76x(k); const c = cyc(k); if (!h || !c || c.before) return h; const day = planDayF(c.w, c.di, k); const u = (day.upravy || []).find(x => x.typ === 'ferment' && x.g > 0); if (!u) return h;
  const id = esc(u.surovina + ':' + u.g);
  return h.replace(new RegExp(`(<button class="xrow[^"]*" data-a="x-ok" data-k="${k}" data-v="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">[\\s\\S]*?</button>)`), `<div class="xferm">$1<button class="xch" data-a="fm-pick" data-k="${k}">Změnit</button></div>`);
};
A['fm-pick'] = b => {
  const k = b.dataset.k; const c = cyc(k); const day = planDayF(c.w, c.di, k); const u = (day.upravy || []).find(x => x.typ === 'ferment' && x.g > 0); const cur = u ? u.surovina : 'kefir';
  sheet(`<h2>Ferment navíc</h2><p class="mut" style="margin:4px 0 12px">${flong(k)} · jedna porce fermentu denně. Vyber, co si dáš – součet dne, mikroživiny i nákup se přepočítají.</p>
    <div class="p5list">${FERM_OPT.map(([s, g, l]) => { const m = macro(s, g); const na = (SUR(s).na_100g?.sodik_mg || 0) * g / 100;
      return `<button class="p5o ${s === cur ? 'on' : ''}" data-a="fm-set" data-k="${k}" data-v="${s}"><b>${esc(l)}</b><small>${r0(m.kcal)} kcal · B ${nf(m.bilkoviny_g, 1)} g${na > 250 ? ` · ${r0(na)} mg sodíku` : ''}</small></button>`; }).join('')}</div>
    ${PN().ferment?.poznamka ? `<p class="mut" style="font-size:13px;margin:10px 2px 0">${esc(PN().ferment.poznamka)}</p>` : ''}
    <button class="sw ${F().fermDef ? 'on' : ''}" data-a="fm-def" style="margin-top:12px"><span>Použít vždycky<small>Stejný ferment i v dalších dnech, kdy plán dává kefír</small></span><span class="k"></span></button>
    <div class="actions"><button class="btn white" data-a="close">Hotovo</button></div>`);
};
A['fm-set'] = b => { const k = b.dataset.k, v = b.dataset.v; if (F().fermDef) F().fermDef = v; else if (v === 'kefir') delete FP()[k]; else FP()[k] = v; save(true); $$('#sheet .p5o').forEach(x => x.classList.toggle('on', x === b)); render(); };
A['fm-def'] = b => { const f = F(); const on = !f.fermDef; const cur = $('#sheet .p5o.on')?.dataset.v || 'kefir'; if (on) f.fermDef = cur; else delete f.fermDef; save(true); b.classList.toggle('on', on); render(); };
