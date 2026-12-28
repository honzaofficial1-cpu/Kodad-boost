// ===================== v2.72–2.73: přepínání přílohy a kaše (stavebnice.prilohy), vysvětlení a záznam „naposledy“ =====================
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
      const NK = p.porci_nakup || { [p.nakup]: por }; const lists = [[0, w.nakup], ...Object.entries(w.nakup_podle_kroku || {}).map(([s, l]) => [+s, l])];
      lists.forEach(([s, l]) => Object.entries(NK).forEach(([nk, q]) => { const L = l?.[nk]; if (!L || !q) return; const m = prMod(U, s, p.slot); prShop(L, o.surovina, -q * (o.g + m * o.modul_g)); prShop(L, n.surovina, q * (n.g + m * n.modul_g)); }));
      U.kroky.forEach(k => { const m = prMod(U, k.krok, p.slot); const x = nutOf(o.surovina, o.g + m * o.modul_g), y = nutOf(n.surovina, n.g + m * n.modul_g); NUT.forEach(([q]) => { if (k.prumer_den?.[q] != null) k.prumer_den[q] = Math.round(k.prumer_den[q] + por * (y[q] - x[q]) / 7 / W); }); });
      const Z = JD.zasoba_na_cyklus; const zad = (s, g) => { if (SUR(s).kategorie_nakupu !== 'Zásoba') return; let z = Z.find(x => x.surovina === s); if (!z) Z.push(z = { surovina: s, nazev: SUR(s).nazev, spotreba_cyklus_g: 0, spotreba_3_tydny_g: 0, baleni: SUR(s).baleni }); z.spotreba_cyklus_g += g; z.spotreba_3_tydny_g += 3 * g; if (z.spotreba_cyklus_g <= 0) Z.splice(Z.indexOf(z), 1); };
      zad(o.surovina, -por * o.g); zad(n.surovina, por * n.g);
    });
  });
}
const _90jl = jlApply; jlApply = function () { _90jl(); JDB = JD; prApply(); };
prApply();

// ---------- záznam: která příloha byla který den (kvůli „naposledy“) ----------
// F().prLog = { '2026-12-28': { obed: ['bulgur'], … } }, jen podle plánu; jídlo označené „jinak“ se nepočítá. Drží se 90 dní.
const PRI = () => JDB.stavebnice?.prilohy?.info || {};
const prKase = p => p.typ === 'kase';
const isRice = s => /^(basmati|ryzova_kase|sushi_ryze|arborio|ryzove_nudle)$/.test(s);
function prLogUpd() {
  const f = F(); if (!f.start || !Object.keys(PRI()).length) return; const L = f.prLog = f.prLog || {}; const t = today(); const ks = Object.keys(L).sort(); const last = ks[ks.length - 1];
  const from = !last ? t : daysBetween(last, t) > 14 ? dkey(addDays(pdate(t), -14)) : last; const R = RX(); let ch = !1;
  for (let d = pdate(from), k = dkey(d); k <= t; d = addDays(d, 1), k = dkey(d)) {
    if (L[k] && k !== t) continue; const c = cyc(k); if (!c || c.before) continue; const day = planDayF(c.w, c.di, k); if (!day) continue; const o = {};
    Object.entries(day.jidla).forEach(([s, kod]) => { const x = (R[kod]?.suroviny || []).map(i => i.surovina).filter(i => PRI()[i] || isRice(i)); if (x.length) o[s] = [...new Set(x)]; });
    if (JSON.stringify(L[k]) !== JSON.stringify(o)) { L[k] = o; ch = !0; }
  }
  const lim = dkey(addDays(pdate(t), -90)); Object.keys(L).forEach(k => { if (k < lim) { delete L[k]; ch = !0; } }); if (ch) save();
}
const prDays = s => { const L = F().prLog || {}, E = FX().eaten; return Object.keys(L).filter(k => k <= today() && Object.entries(L[k]).some(([sl, x]) => x.includes(s) && (E[k] || {})[sl] !== 'jinak')).sort(); };
const dnu = n => n === 1 ? 'den' : n < 5 ? 'dny' : 'dní';
// { n: kolik dní nebyla, never: v záznamu vůbec není, txt }
function prLast(s) {
  const ks = Object.keys(F().prLog || {}).sort(); if (!ks.length) return { n: 0, txt: '' }; const D = prDays(s); const l = D[D.length - 1];
  if (!l) { const n = daysBetween(ks[0], today()); return { n, never: true, txt: n ? `Za posledních ${n} ${dnu(n)} jsi ji neměl.` : 'Zatím ji nemáš v záznamu, počítá se ode dneška.' }; }
  const n = daysBetween(l, today()); const c = D.filter(k => daysBetween(k, today()) < 14).length;
  return { n, txt: `${n === 0 ? 'Dnes ji máš v plánu' : n === 1 ? 'Naposledy včera' : `Naposledy před ${n} dny`}${c > 1 ? `, za 14 dní ${c}×` : ''}.` };
}
// dny, kdy by rýže vyšla dvakrát
function prRice(kod, s) {
  if (!isRice(s)) return []; const p = PRJ()[kod]; const R = RX(); const out = [];
  Object.values(JD.cyklus).forEach(w => w.dny.forEach(d => { if (d.jidla[p.slot] !== kod) return; if (Object.entries(d.jidla).some(([sl, x]) => sl !== p.slot && (R[x]?.suroviny || []).some(i => isRice(i.surovina)))) out.push(d.den); })); return out;
}

// ---------- vysvětlení k příloze (šedé íčko) ----------
const PRN = [['vlaknina_g', 'vláknina', 'g', 1.5], ['bilkoviny_g', 'bílkoviny', 'g', 1.5], ['horcik_mg', 'hořčík', 'mg', 20], ['draslik_mg', 'draslík', 'mg', 100]];
const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
const prAmt = (s, g, q) => (SUR(s).na_100g?.[q] || 0) * g / 100;
function prInfo(kod, o) {
  const I = PRI()[o.surovina]; if (!I) return ''; const cur = prSel(kod); const p = PRJ()[kod]; const me = o.surovina === cur.surovina;
  const has = PRN.map(([q, l, u]) => `${l} ${thou(r0(prAmt(o.surovina, o.g, q)))} ${u}`); const kc = r0(prAmt(o.surovina, o.g, 'kcal'));
  const df = me ? [] : PRN.map(([q, l, u, min]) => { const d = prAmt(o.surovina, o.g, q) - prAmt(cur.surovina, cur.g, q); return Math.abs(d) < min ? '' : `${l} ${d > 0 ? '+' : '−'}${thou(Math.abs(r0(d)))} ${u}`; }).filter(Boolean);
  const la = prLast(o.surovina); const rc = prRice(kod, o.surovina);
  return `<p>${esc(I.proc)}</p><p><b>Výhoda</b>${esc(I.plus)}</p><p><b>Nevýhoda</b>${esc(I.minus)}</p>
    <p><b>V porci ${o.g} g</b>${kc} kcal, ${has.join(', ')}</p>${me ? '' : `<p><b>Proti tomu, co máš teď (${esc(cur.kratce)})</b>${df.length ? df.join(', ') : 'vychází skoro stejně'}</p>`}
    ${rc.length ? `<p class="pzwarn">${rc.join(', ')} bys měl rýži dvakrát za den. ${prKase(p) ? 'Vyber jinou kaši nebo jinou přílohu k hlavnímu jídlu.' : 'Přepni pak v ty dny i kaši.'}</p>` : ''}${la.txt ? `<p class="pzlast">${la.txt}</p>` : ''}`;
}
A['pr-why'] = b => { const w = b.closest('[data-pr]')?.querySelector('.pzw'); if (!w) return; w.hidden = !w.hidden; b.classList.toggle('on', !w.hidden); b.setAttribute('aria-expanded', String(!w.hidden)); };
const prI = l => `<button class="rinf pzi" data-a="pr-why" aria-expanded="false" aria-label="${esc(l)}">i</button>`;
// řádek pod jídlem a v receptu
function prRow(id, cls, back) {
  const o = prSel(id); if (!o) return ''; const p = PRJ()[id];
  return `<div class="pzr ${cls}" data-pr="${id}"><div class="pzl"><button data-a="pr-pick" ${back ? 'data-back="1"' : ''} data-id="${id}">${prKase(p) ? 'Kaše' : 'Příloha'}: ${esc(o.kratce)} · přepnout</button>${prI('Proč tahle ' + (prKase(p) ? 'kaše' : 'příloha'))}</div><div class="pzw" hidden>${prInfo(id, o)}</div></div>`;
}

// ---------- výběr přílohy ----------
let prBack = null, prOpen = new Set();
function prTip(kod) {
  const p = PRJ()[kod], cur = prSel(kod); const c = p.moznosti.filter(o => o.surovina !== cur.surovina && !PRI()[o.surovina]?.obcas && !prRice(kod, o.surovina).length).map(o => ({ o, l: prLast(o.surovina) })).filter(x => x.l.n >= 7).sort((a, b) => b.l.n - a.l.n || p.moznosti.indexOf(a.o) - p.moznosti.indexOf(b.o))[0];
  return c ? `<p class="pztip">Pro změnu se hodí ${esc(c.o.karta.replace(/ \d+ g.*/, ''))}. V plánu není už ${c.l.n} ${dnu(c.l.n)}.</p>` : '';
}
function prSheet(kod) {
  const p = PRJ()[kod]; const cur = prSel(kod); const r = JDB.recepty.find(x => x.kod === kod); const d = p.moznosti.find(o => o.surovina === p.vychozi); const base = prNut(r.suroviny);
  const val = o => { const t = { ...base }; addN(t, nutOf(d.surovina, d.g), -1); addN(t, nutOf(o.surovina, o.g)); return t; };
  const jine = prKase(p) ? Object.entries(PRJ()).filter(([k, x]) => k !== kod && prKase(x)) : [];
  sheet(`<h2>${prKase(p) ? 'Kaše ke svačině' : `Příloha k jídlu: ${esc(p.jidlo)}`}</h2><p class="mut" style="margin:4px 0 12px">Platí pro ${p.dny.join(', ')}, dokud ji nezměníš. Součty i nákup se přepočítají.${jine.map(([k, x]) => ` ${x.dny.join(', ')} máš kaši: ${esc(prSel(k).kratce)}, přepneš ji v těch dnech.`).join('')}</p>${prTip(kod)}
    <div class="p5list">${p.moznosti.map(o => { const t = val(o), on = o.surovina === cur.surovina, op = prOpen.has(o.surovina), rc = prRice(kod, o.surovina); return `<div class="p5o pzo ${on ? 'on' : ''}" data-pr="${o.surovina}"><div class="pzl"><button data-a="pr-set" data-id="${kod}" data-v="${o.surovina}" aria-pressed="${on}"><b>${esc(cap1(o.karta))}${o.surovina === p.vychozi ? ' · podle plánu' : ''}</b><small>porce ${thou(r0(t.kcal))} kcal · B ${r0(t.bilkoviny_g)} g · vláknina ${r0(t.vlaknina_g)} g</small>${rc.length ? `<small class="pzwarn">${rc.join(', ')} 2× rýže</small>` : ''}</button>${prI('Vysvětlení: ' + o.kratce).replace('class="rinf pzi"', `class="rinf pzi${op ? ' on' : ''}"`)}</div><div class="pzw" ${op ? '' : 'hidden'}>${prInfo(kod, o)}</div></div>`; }).join('')}</div>
    <p class="mut" style="font-size:13px;margin:12px 2px 0">Gramy jsou syrové nebo suché, pro krok 0. Rýži měj nejvýš jednou denně.</p>
    <div class="actions"><button class="btn white" data-a="pr-done">Hotovo</button></div>`);
}
A['pr-pick'] = b => { prLogUpd(); prOpen = new Set(); prBack = b.dataset.back && rcp ? { ...rcp } : null; prSheet(b.dataset.id); };
A['pr-set'] = b => {
  const kod = b.dataset.id, f = F(); f.priloha = f.priloha || {}; if (b.dataset.v === PRJ()[kod].vychozi) delete f.priloha[kod]; else f.priloha[kod] = b.dataset.v;
  prOpen = new Set([...$$('#sheet .pzo')].filter(x => !x.querySelector('.pzw').hidden).map(x => x.dataset.pr)); const sc = $('#sheet .pn')?.scrollTop || 0;
  save(true); prApply(); prLogUpd(); const y = $('#app').scrollTop; render(); $('#app').scrollTop = y; prSheet(kod); if ($('#sheet .pn')) $('#sheet .pn').scrollTop = sc; toast((prKase(PRJ()[kod]) ? 'Kaše: ' : 'Příloha: ') + prSel(kod).kratce);
};
A['pr-done'] = () => { if (prBack) { rcp = prBack; prBack = null; rcpDraw(); } else closeSheet(); };
setTimeout(prLogUpd, 0); document.addEventListener('visibilitychange', () => { if (!document.hidden) prLogUpd(); });

// ---------- Dnes: řádek pod jídlem · recept: řádek nad surovinami ----------
const _90den = XV['f-den'];
XV['f-den'] = function () { return _90den().replace(/<button class="fmeal[^"]*" data-a="f-meal" data-id="([^"]+)"[\s\S]*?<\/button>/g, (m, id) => m + prRow(id, 'pzd')); };
const _90rcp = rcpHTML;
rcpHTML = function () { const h = _90rcp(); const o = rcp && prSel(rcp.id); return o ? h.replace('<div class="rrs">', () => prRow(rcp.id, 'pzc', true) + '<div class="rrs">') : h; };
WHY.unshift([/^(kukuricna_kase|krupice)/, 'Rychlé sacharidy na trénink, lehké na žaludek.'], [/^jahly/, 'Sacharidy, vláknina, hořčík a železo.'], [/^bataty/, 'Sacharidy, draslík a betakaroten, ze kterého si tělo dělá vitamin A.'], [/^kuskus/, 'Rychlá příloha z pšenice, lehká na trávení.'], [/^kroupy/, 'Nejvíc vlákniny z příloh a beta-glukany pro nižší LDL cholesterol.']);
