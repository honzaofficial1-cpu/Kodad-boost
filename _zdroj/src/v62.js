// ===================== v2.48: zapisuje se na úvodu (Ráno + Dnešek), jinde se jen čte =====================

// ---------- Ráno: váha + spánek (+ kvalita), nemoc ----------
let rnEdit = false;
function ranoHTML() {
  const k = today(); const d = BD().days[k] || {}; const w = wDay(k); const sl = d.sleep ?? w?.sleepH; const sick = !!S.days[k]?.sick;
  if (d.weight != null && !rnEdit) return `<button class="rano done" data-a="rn-ed"><span><b>Ráno</b><small>${kg(d.weight)} kg${sl != null ? ` · spánek ${nf(sl, 1)} h` : ''}${d.sleepQ ? ` · ${d.sleepQ}/5` : ''}${sick ? ' · nemocný' : ''}</small></span><em>upravit</em></button>`;
  return `<section class="rano"><div class="dnh"><b>Ráno</b><small>nalačno, po záchodě</small></div>
    <div class="form"><div class="two"><label class="f">Váha (kg)<input id="rn-w" inputmode="decimal" value="${kg(d.weight)}" placeholder="95,2"></label><label class="f">Spánek (h)<input id="rn-s" inputmode="decimal" value="${sl != null ? nf(sl, 1) : ''}" placeholder="8"></label></div></div>
    <p class="lbl" style="margin:12px 2px 6px">Kvalita spánku</p>${scale('sleepQ', 5, 1, d.sleepQ)}
    <div class="rnb"><button class="chip ${sick ? 'on' : ''}" data-a="rn-sick">Jsem nemocný</button><button class="btn white" data-a="rn-save">Uložit</button></div></section>`;
}
A['rn-ed'] = () => { rnEdit = true; render(); };
A['rn-sick'] = b => { const k = today(); S.days[k] = S.days[k] || {}; S.days[k].sick = !S.days[k].sick; save(true); b.classList.toggle('on', !!S.days[k].sick); };
A['rn-save'] = () => {
  const k = today(); const d = BD().days[k] = BD().days[k] || {}; const w = num($('#rn-w').value), s = num($('#rn-s').value); const q = $('.rano .dsc button.on');
  if (w != null) d.weight = w; if (s != null) d.sleep = s; if (q) d.sleepQ = +q.dataset.v; rnEdit = false; save(true); render(); toast('Ráno uloženo');
};

// ---------- Dnešek: bez spánku (je v Ráno), + nálada, jak šel den, minulý týden ----------
const _62dn = dnesHTML;
dnesHTML = function () {
  let h = _62dn(); const k = today(); const d = BD().days[k] || {};
  h = h.replace(/<button class="dnr" data-a="dn-ed" data-v="sleep">[\s\S]*?<\/button>/, '');
  const row = (id, l, v, sub) => `<button class="dnr" data-a="dn-ed" data-v="${id}"><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  const lm = dkey(addDays(monday(pdate(k)), -7)); const wk = (F().weeks || {})[lm] || {}; const wkDone = ['hunger', 'digest', 'sleep', 'energy'].every(x => wk[x]) || wk.exc;
  const dow = (pdate(k).getDay() + 6) % 7;
  const add = row('mood', 'Nálada', d.mood ? `${d.mood}/5` : '–', '') + row('day', 'Jak šel den', d.dayRate ? `${d.dayRate}/5` : '–', d.dayNote ? esc(d.dayNote) : 'večer, 1 špatný · 5 skvělý')
    + (!wkDone && dow <= 2 ? row('week', 'Minulý týden', 'ohodnotit', 'hlad, trávení, spánek, energie · pro hodnocení nabírání') : '');
  return h.replace(/<\/section>\s*$/, add + '</section>');
};
const _62ed = A['dn-ed'];
A['dn-ed'] = b => {
  const v = b.dataset.v; const k = today(); const d = BD().days[k] = BD().days[k] || {};
  if (v === 'mood') { dnK = v; return sheet(`<h2>Nálada</h2>${scale('mood', 5, 1, d.mood)}<p class="mut" style="font-size:13px;margin-top:10px">1 špatná · 5 výborná</p><div class="actions"><button class="btn" data-a="close">Zavřít</button><button class="btn white" data-a="dn-save">Uložit</button></div>`); }
  if (v === 'day') { dnK = v; return sheet(`<h2>Jak šel den</h2>${scale('dayRate', 5, 1, d.dayRate)}<div class="form" style="margin-top:12px"><label class="f">Poznámka (nepovinné)<input id="dn-a" value="${esc(d.dayNote || '')}" placeholder="co se povedlo, co ne"></label></div><div class="actions"><button class="btn" data-a="close">Zavřít</button><button class="btn white" data-a="dn-save">Uložit</button></div>`); }
  if (v === 'week') return wkSheet();
  return _62ed(b);
};
const _62sv = A['dn-save'];
A['dn-save'] = () => {
  const k = today(); const d = BD().days[k] = BD().days[k] || {}; const sc = f => { const x = $(`.dsc[data-f="${f}"] button.on`); return x ? +x.dataset.v : undefined; };
  if (dnK === 'mood') { const q = sc('mood'); if (q) d.mood = q; save(true); closeSheet(); return render(); }
  if (dnK === 'day') { const q = sc('dayRate'); if (q) d.dayRate = q; d.dayNote = ($('#dn-a')?.value || '').trim(); save(true); closeSheet(); return render(); }
  return _62sv();
};
function wkSheet() {
  const lm = dkey(addDays(monday(pdate(today())), -7)); const f = F(); f.weeks = f.weeks || {}; const wk = f.weeks[lm] || {}; const V = (PN().vyjimky || {});
  sheet(`<h2>Minulý týden</h2><p class="mut" style="margin:4px 0 12px">${fday(lm)} – ${fday(dkey(addDays(pdate(lm), 6)))} · podle toho se hodnotí tempo nabírání</p>
    ${[['hunger', 'Hlad'], ['digest', 'Trávení'], ['sleep', 'Spánek'], ['energy', 'Energie']].map(([x, l]) => `<div class="fsc"><span>${l}</span><div class="seg">${[1, 2, 3, 4, 5].map(v => `<button data-a="wk-r" data-k="${x}" data-v="${v}" class="${wk[x] === v ? 'on' : ''}">${v}</button>`).join('')}</div></div>`).join('')}
    <button class="sw ${wk.exc ? 'on' : ''}" data-a="wk-exc" style="margin-top:10px"><span>Výjimka<small>Nemoc, cesta, hodně slané jídlo, změna tréninku – týden se nehodnotí</small></span><span class="k"></span></button>
    ${wk.exc ? `<div class="chips" style="margin-top:10px">${(V.duvody || ['nemoc', 'cesta', 'slané jídlo', 'jiné']).map(x => `<button class="chip ${wk.excWhy === x ? 'on' : ''}" data-a="wk-why" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
    <div class="actions"><button class="btn white" data-a="close">Hotovo</button></div>`);
}
const wkSet = fn => { const lm = dkey(addDays(monday(pdate(today())), -7)); const f = F(); f.weeks = f.weeks || {}; const w = f.weeks[lm] = f.weeks[lm] || {}; fn(w); save(true); wkSheet(); };
A['wk-r'] = b => wkSet(w => { w[b.dataset.k] = +b.dataset.v; });
A['wk-exc'] = () => wkSet(w => { w.exc = !w.exc; });
A['wk-why'] = b => wkSet(w => { w.excWhy = b.dataset.v; });
// po zavření listu obnovit úvod (aby zmizel řádek „Minulý týden“, když je hotovo)
const _62close = closeSheet; closeSheet = function () { _62close.apply(this, arguments); if (view.n === 'home') setTimeout(render, 0); };

// ---------- úvod: Ráno nad Dnešek ----------
const _62home = vHome;
vHome = function () { const h = _62home(); const i = h.indexOf('<section class="dnes">'); return i < 0 ? h : h.slice(0, i) + ranoHTML() + h.slice(i); };

// ---------- Míry: jen obvody, InBody, fotky, grafy, historie (denní záznam je na úvodu) ----------
const _62mery = vMery;
vMery = function () {
  if (!view.t || view.t === 'den') view.t = 'miry';
  return _62mery().replace(/<button data-a="mtab" data-v="den"[^>]*>[^<]*<\/button>/, '');
};

// ---------- Pokrok: bez zadávání (hodnocení týdne je v Dnešku) ----------
const _62vy = XV['f-vyvoj'];
XV['f-vyvoj'] = function () {
  return _62vy().replace(/<div class="fsec"><div class="lbl">Minulý týden · [\s\S]*?(?=<div class="fsec"><div class="lbl">Krok příjmu)/, '')
    .replace(/<button class="btn" data-a="tab" data-v="mery">[\s\S]*?<\/button>/, '');
};

// ---------- report: nálada a hodnocení dne ----------
const _62rep = XV['f-report'];
XV['f-report'] = function () {
  const h = _62rep(); const mon = repMon(); const ks = [...Array(7)].map((_, i) => dkey(addDays(pdate(mon), i))); const D = ks.map(k => BD().days[k] || {});
  const mo = avgOf(D.map(x => x.feel ?? x.mood)), dr = avgOf(D.map(x => x.dayRate)); if (mo == null && dr == null) return h;
  const box = `<div class="rsec"><div class="rlbl">Pocit a den</div><div class="r3"><div><span>Pocit Ø</span><b>${mo != null ? nf(mo, 1) + '/5' : '–'}</b></div><div><span>Den Ø</span><b>${dr != null ? nf(dr, 1) + '/5' : '–'}</b></div><div><span>Zapsáno</span><b>${D.filter(x => x.feel || x.mood || x.dayRate).length}/7</b></div></div></div>`;
  const i = h.lastIndexOf('<button class="rnote"'); return i < 0 ? h : h.slice(0, i) + box + h.slice(i);
};
