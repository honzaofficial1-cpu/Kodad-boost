// ===================== v2.61: ferment navíc – výběr (kefír, kysané zelí, kimchi, jogurt), přepočet dne =====================
const KIMCHI = { nazev: 'Kimchi', na_100g: { kcal: 15, bilkoviny_g: 1.1, sacharidy_g: 2.4, tuky_g: 0.5, vlaknina_g: 1.6, nasycene_g: 0.1, vit_a_ug: 5, vit_c_mg: 0, vit_d_ug: 0, vit_e_mg: 0.1, vit_k_ug: 0, b12_ug: 0, folat_ug: 52, vapnik_mg: 33, horcik_mg: 14, zelezo_mg: 2.5, zinek_mg: 0.2, draslik_mg: 151, selen_ug: 0.5, jod_ug: 0, sodik_mg: 500, epa_dha_g: 0 }, poznamka: 'přibližné hodnoty (USDA), hodně soli', kategorie_nakupu: 'Lednice', baleni: null };
const ensKim = () => { if (JD.suroviny && !JD.suroviny.kimchi) JD.suroviny.kimchi = KIMCHI; }; ensKim();
const FERM_OPT = [['kefir', 100, 'Kefír 100 ml'], ['kysane_zeli', 75, 'Kysané zelí 75 g (nepasterované)'], ['kimchi', 75, 'Kimchi 75 g'], ['jogurt_bily_3', 100, 'Bílý jogurt 3 % 100 g']].filter(([s]) => s === 'kimchi' || JD.suroviny[s]);
const FP = () => { const f = F(); f.fermPick = f.fermPick || {}; return f.fermPick; };
const fermChoice = k => FP()[k] || F().fermDef || null;
const macro = (s, g) => { const n = SUR(s).na_100g || {}; const o = {}; ['kcal', 'bilkoviny_g', 'sacharidy_g', 'tuky_g', 'vlaknina_g'].forEach(x => { o[x] = (n[x] || 0) * g / 100; }); return o; };
const _76pd = planDayF;
planDayF = function (w, di, k) {
  ensKim(); const d = _76pd.apply(this, arguments); if (!d || !k) return d; const pick = fermChoice(k); if (!pick) return d;
  const opt = FERM_OPT.find(o => o[0] === pick); const u = (d.upravy || []).find(x => x.typ === 'ferment' && x.g > 0); if (!opt || !u || u.surovina === pick) return d;
  addN(d.soucet_dne, macro(u.surovina, u.g), -1); addN(d.soucet_dne, macro(opt[0], opt[1]));
  const kdy = (u.text.match(/k (snídani|obědu|svačině|večeři)/) || [])[0] || 'k obědu';
  u.surovina = opt[0]; u.g = opt[1]; u.text = `${opt[2].replace(/ \(.*\)$/, '')} ${kdy}`; return d;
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
  sheet(`<h2>Ferment navíc</h2><p class="mut" style="margin:4px 0 12px">${flong(k)} · ten den není ferment v jídlech. Vyber, co si dáš – součet dne i mikroživiny se přepočítají.</p>
    <div class="p5list">${FERM_OPT.map(([s, g, l]) => { const m = macro(s, g); const na = (SUR(s).na_100g?.sodik_mg || 0) * g / 100;
      return `<button class="p5o ${s === cur ? 'on' : ''}" data-a="fm-set" data-k="${k}" data-v="${s}"><b>${esc(l)}</b><small>${r0(m.kcal)} kcal · B ${nf(m.bilkoviny_g, 1)} g${na > 250 ? ` · ${r0(na)} mg sodíku` : ''}</small></button>`; }).join('')}</div>
    <button class="sw ${F().fermDef ? 'on' : ''}" data-a="fm-def" style="margin-top:12px"><span>Použít vždycky<small>Stejný ferment i v dalších dnech, kdy plán dává kefír</small></span><span class="k"></span></button>
    <div class="actions"><button class="btn white" data-a="close">Hotovo</button></div>`);
};
A['fm-set'] = b => { const k = b.dataset.k, v = b.dataset.v; if (F().fermDef) F().fermDef = v; else if (v === 'kefir') delete FP()[k]; else FP()[k] = v; save(true); $$('#sheet .p5o').forEach(x => x.classList.toggle('on', x === b)); render(); };
A['fm-def'] = b => { const f = F(); const on = !f.fermDef; const cur = $('#sheet .p5o.on')?.dataset.v || 'kefir'; if (on) f.fermDef = cur; else delete f.fermDef; save(true); b.classList.toggle('on', on); render(); };
