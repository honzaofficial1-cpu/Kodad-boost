// ===================== v2.64: tempo u cviku, stolice v hodnocení dne, stín na sdílení =====================
// ---------- cvik: „tempo pod kontrolou“ (nejel jsem moc rychle) ----------
const _79body = exBody;
exBody = function (s, e, ex) {
  const h = _79body(s, e, ex); const v = e.tempo; // 1 = pod kontrolou, 0 = moc rychle
  const box = `<div class="tmp"><span>Tempo</span><div class="seg tmps">${[[1, 'Pod kontrolou'], [0, 'Moc rychle']].map(([x, l]) => `<button class="${v === x ? 'on' : ''}" data-a="ex-tempo" data-i="${s.entries.indexOf(e)}" data-v="${x}">${l}</button>`).join('')}</div></div>`;
  const i = h.indexOf('<textarea class="notep"'); return i < 0 ? h + box : h.slice(0, i) + box + h.slice(i);
};
A['ex-tempo'] = b => { const s = sesById(view.id); const e = s && s.entries[+b.dataset.i]; if (!e) return; const v = +b.dataset.v; e.tempo = e.tempo === v ? undefined : v; if (e.tempo === undefined) delete e.tempo; save();
  b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', +x.dataset.v === e.tempo)); };
// u dalšího tréninku připomenout, když minule tempo ujelo
const _79body2 = exBody;
exBody = function (s, e, ex) { const h = _79body2(s, e, ex); if (s.end) return h; const last = lastBefore(e.exId, s); if (!last || last.e.tempo !== 0) return h;
  return h.replace('<div class="tmp">', '<p class="tmpw">Minule tempo moc rychle – spouštěj pomalu, 2–3 s dolů.</p><div class="tmp">'); };

// ---------- hodnocení dne: stolice ----------
const STOOL = [['tvrda', 'Tvrdá'], ['ok', 'V pohodě'], ['mekka', 'Měkká'], ['ridka', 'Řídká'], ['zadna', 'Žádná']];
const _79ev = A['ev-open'];
A['ev-open'] = b => { _79ev(b); const d = BD().days[today()] || {};
  const row = `<div class="evr"><div class="evh"><b>Stolice</b><small>po jídelníčku</small></div><div class="chips evst">${STOOL.map(([v, l]) => `<button class="chip ${d.stool === v ? 'on' : ''}" data-a="ev-stool" data-v="${v}">${l}</button>`).join('')}</div></div>`;
  const n = $('#ev-note')?.closest('.form'); if (n) n.insertAdjacentHTML('beforebegin', row); };
A['ev-stool'] = b => { const on = !b.classList.contains('on'); $$('.evst .chip').forEach(x => x.classList.toggle('on', on && x === b)); };
const _79evs = A['ev-save'];
A['ev-save'] = b => { const d = BD().days[today()] = BD().days[today()] || {}; const x = $('.evst .chip.on'); if (x) d.stool = x.dataset.v; else delete d.stool; _79evs(b); };
const _79sig = daySignals;
daySignals = function () {
  const S2 = _79sig(); const D = lastDays(7).map(k => BD().days[k] || {}); const n = t => D.filter(x => x.stool === t).length;
  if (n('ridka') >= 2) S2.push({ pr: 78, k: 'warn', t: 'Řídká stolice', b: `${n('ridka')}× za 7 dní. Zkontroluj, co se změnilo: víc fermentu (kimchi, kefír), luštěnin nebo kávy, nové jídlo. Ferment dočasně vynech a pij. Když trvá přes týden nebo je s krví či horečkou, jdi k lékaři.` });
  if (n('tvrda') + n('zadna') >= 3) S2.push({ pr: 70, k: 'warn', t: 'Zácpa', b: `Tvrdá nebo žádná stolice ${n('tvrda') + n('zadna')}× za 7 dní. Víc vody (cíl tekutin), zelenina ke každému jídlu, pohyb. Kysané zelí nebo kefír pomáhá.` });
  return S2.sort((a, b) => b.pr - a.pr);
};
const _79dn = dnesHTML;
dnesHTML = function () { const d = BD().days[today()] || {}; const h = _79dn(); if (!d.stool) return h; const l = (STOOL.find(x => x[0] === d.stool) || [])[1];
  return h.replace(/(<button class="dnr evrow" data-a="ev-open">[\s\S]*?<small>)([\s\S]*?)(<\/small>)/, (m, a, t, c) => `${a}${/20 vteřin/.test(t) ? '' : t + ' · '}stolice ${l.toLowerCase()}${c}`).replace(/(data-a="ev-open"><span>Hodnocení dne<\/span><b>)vyplnit/, '$1upravit'); };

// ---------- sdílení: stín pod textem a siluetou (lépe čitelné přes fotku / na story) ----------
const _79draw = drawShare;
drawShare = async function (sp, style, on) {
  const c = await _79draw(sp, style, on); if (!c || style === 'foto' || style === 'barva') return c;
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d');
  x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = Math.round(c.width / 40); x.shadowOffsetY = Math.round(c.width / 200); x.drawImage(c, 0, 0);
  x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = Math.round(c.width / 120); x.shadowOffsetY = 1; x.drawImage(c, 0, 0);
  x.shadowColor = 'transparent'; x.drawImage(c, 0, 0); return o;
};
