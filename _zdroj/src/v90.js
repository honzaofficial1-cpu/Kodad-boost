// ===================== v2.72: jídelníček 4.2 – přepínání přílohy u jídla (stavebnice.prilohy) =====================
// Výběr je v F().priloha = { H1: 'bataty', … }; prázdné = příloha podle plánu. Platí pro všechny porce jídla v týdnu.
// JDB = plán tak, jak je v souboru. JD = kopie s vybranou přílohou, takže recept, součty, kroky, mikroživiny i nákup počítají samy.
let JDB = JD;
const PRJ = () => JDB.stavebnice?.prilohy?.jidla || {};
const prSel = kod => { const p = PRJ()[kod]; if (!p) return null; const v = (F().priloha || {})[kod]; return p.moznosti.find(o => o.surovina === v) || p.moznosti.find(o => o.surovina === p.vychozi); };
// o kolik modulů přílohy se slot na daném kroku liší od kroku 0 (stejná pravidla jako stepMods)
function prMod(U, step, slot) {
  const is = m => m.slot === slot && m.typ === 'priloha';
  if (step < 0) return -U.poradi_dolu.slice(0, -step).filter(is).length;
  return U.poradi_nahoru.slice(0, step).reduce((a, m) => a + (is(m) ? 1 : 0) + (m.zaroven || []).filter(is).reduce((b, z) => b + (z.moduly ?? 1), 0), 0);
}
const prNut = L => { const t = {}; NUT.forEach(([k]) => t[k] = 0); L.forEach(i => addN(t, nutOf(i.surovina, i.g))); return t; };
const prR = (k, v) => k === 'kcal' ? Math.round(v) : Math.round(v * 10) / 10;
function prShop(L, s, dg) {
  const it = L.find(x => x.surovina === s);
  if (it) { it.g = Math.round(it.g + dg); it.mnozstvi = `${it.g} g`; } else if (dg > 0) L.push({ surovina: s, nazev: SUR(s).nazev, mnozstvi: `${dg} g`, g: dg, kategorie: SUR(s).kategorie_nakupu });
  for (let i = L.length - 1; i >= 0; i--) if (L[i].surovina === s && L[i].g <= 0) L.splice(i, 1);
}
function prApply() {
  _onCache = null; JD = JDB; const ch = Object.keys(PRJ()).filter(k => { const o = prSel(k); return o && o.surovina !== PRJ()[k].vychozi && JDB.suroviny[o.surovina]; }); if (!ch.length) return;
  JD = JSON.parse(JSON.stringify(JDB)); const U = JD.urovne_prijmu;
  ch.forEach(kod => {
    const p = PRJ()[kod], n = prSel(kod), o = p.moznosti.find(x => x.surovina === p.vychozi); const r = JD.recepty.find(x => x.kod === kod); const i = r?.suroviny.find(x => x.surovina === o.surovina && x.g === o.g); if (!i) return;
    const a = prNut(r.suroviny); Object.assign(i, { surovina: n.surovina, nazev: SUR(n.surovina).nazev, g: n.g }); const b = prNut(r.suroviny);
    NUT.forEach(([k]) => { r.hodnoty_porce[k] = prR(k, b[k]); }); if ('nasycene_g' in r.hodnoty_porce) r.hodnoty_porce.nasycene_g = prR('n', r.suroviny.reduce((t, x) => t + (SUR(x.surovina).na_100g?.nasycene_g || 0) * x.g / 100, 0));
    r.modul_prilohy = { surovina: n.surovina, g: n.modul_g }; r.nazev = n.nazev; r.priprava = n.priprava; r.skladovani = n.skladovani; if (r.karta) r.karta = r.karta.replace(o.karta, n.karta);
    const per = Object.values(JD.cyklus); const W = per.length;
    per.forEach(w => {
      let por = 0; w.dny.forEach(d => Object.values(d.jidla).forEach(k => { if (k !== kod) return; por++; NUT.forEach(([x]) => { d.soucet_dne[x] = prR(x, d.soucet_dne[x] + b[x] - a[x]); }); })); if (!por) return;
      const lists = [[0, w.nakup], ...Object.entries(w.nakup_podle_kroku || {}).map(([s, l]) => [+s, l])];
      lists.forEach(([s, l]) => { const L = l?.[p.nakup]; if (!L) return; const m = prMod(U, s, p.slot); prShop(L, o.surovina, -por * (o.g + m * o.modul_g)); prShop(L, n.surovina, por * (n.g + m * n.modul_g)); });
      U.kroky.forEach(k => { const m = prMod(U, k.krok, p.slot); const x = nutOf(o.surovina, o.g + m * o.modul_g), y = nutOf(n.surovina, n.g + m * n.modul_g); NUT.forEach(([q]) => { if (k.prumer_den?.[q] != null) k.prumer_den[q] = Math.round(k.prumer_den[q] + por * (y[q] - x[q]) / 7 / W); }); });
      const Z = JD.zasoba_na_cyklus; const zad = (s, g) => { if (SUR(s).kategorie_nakupu !== 'Zásoba') return; let z = Z.find(x => x.surovina === s); if (!z) Z.push(z = { surovina: s, nazev: SUR(s).nazev, spotreba_cyklus_g: 0, spotreba_3_tydny_g: 0, baleni: SUR(s).baleni }); z.spotreba_cyklus_g += g; z.spotreba_3_tydny_g += 3 * g; if (z.spotreba_cyklus_g <= 0) Z.splice(Z.indexOf(z), 1); };
      zad(o.surovina, -por * o.g); zad(n.surovina, por * n.g);
    });
  });
}
const _90jl = jlApply; jlApply = function () { _90jl(); JDB = JD; prApply(); };
prApply();

// ---------- výběr přílohy ----------
const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
let prBack = null;
function prSheet(kod) {
  const p = PRJ()[kod]; const cur = prSel(kod); const r = JDB.recepty.find(x => x.kod === kod); const d = p.moznosti.find(o => o.surovina === p.vychozi); const base = prNut(r.suroviny);
  const val = o => { const t = { ...base }; addN(t, nutOf(d.surovina, d.g), -1); addN(t, nutOf(o.surovina, o.g)); return t; };
  sheet(`<h2>Příloha k jídlu: ${esc(p.jidlo)}</h2><p class="mut" style="margin:4px 0 12px">Platí pro všechny porce (${p.dny.join(', ')}), dokud ji nezměníš. Součty i nákup se přepočítají.</p>
    <div class="p5list">${p.moznosti.map(o => { const t = val(o); return `<button class="p5o ${o === cur || o.surovina === cur.surovina ? 'on' : ''}" data-a="pr-set" data-id="${kod}" data-v="${o.surovina}"><b>${esc(cap1(o.karta))}${o.surovina === p.vychozi ? ' · podle plánu' : ''}</b><small>porce ${thou(r0(t.kcal))} kcal · B ${r0(t.bilkoviny_g)} g · vláknina ${r0(t.vlaknina_g)} g</small></button>`; }).join('')}</div>
    <p class="mut" style="font-size:13px;margin:12px 2px 0">Gramy jsou syrové nebo suché, pro krok 0. Rýži dávej nejvýš jednou denně, běžně ji máš v kaši.</p>
    <div class="actions"><button class="btn white" data-a="pr-done">Hotovo</button></div>`);
}
A['pr-pick'] = b => { prBack = b.dataset.back && rcp ? { ...rcp } : null; prSheet(b.dataset.id); };
A['pr-set'] = b => {
  const kod = b.dataset.id, f = F(); f.priloha = f.priloha || {}; if (b.dataset.v === PRJ()[kod].vychozi) delete f.priloha[kod]; else f.priloha[kod] = b.dataset.v;
  save(true); prApply(); const y = $('#app').scrollTop; render(); $('#app').scrollTop = y; prSheet(kod); toast('Příloha: ' + prSel(kod).kratce);
};
A['pr-done'] = () => { if (prBack) { rcp = prBack; prBack = null; rcpDraw(); } else closeSheet(); };

// ---------- Dnes: řádek pod jídlem · recept: tlačítko ----------
const _90den = XV['f-den'];
XV['f-den'] = function () {
  return _90den().replace(/<button class="fmeal[^"]*" data-a="f-meal" data-id="([^"]+)"[\s\S]*?<\/button>/g, (m, id) => { const o = prSel(id); return o ? `${m}<button class="p5ch" data-a="pr-pick" data-id="${id}">Příloha: ${esc(o.kratce)} · přepnout</button>` : m; });
};
const _90rcp = rcpHTML;
rcpHTML = function () { const h = _90rcp(); const o = rcp && prSel(rcp.id); return o ? h.replace('<div class="rrs">', `<button class="p5ch rpr" data-a="pr-pick" data-back="1" data-id="${rcp.id}">Příloha: ${esc(o.kratce)} · přepnout</button><div class="rrs">`) : h; };
