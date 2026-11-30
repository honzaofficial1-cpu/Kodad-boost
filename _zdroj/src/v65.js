// ===================== v2.51: přehled plánů na 1 obrazovku, doplňkový cvik (Kelso) zvlášť =====================
// ---------- přehled všech plánů na jednu obrazovku (na screenshot) ----------
function plRangeShort(sets) {
  const same = sets.every(c => c.min === sets[0].min && c.max === sets[0].max);
  const f = sets.some(c => c.fail) ? '<sup>F</sup>' : '';
  return same ? `<b>${sets.length}×</b> ${sets[0].min}–${sets[0].max}${f}` : `<b>${sets.length}×</b> ${sets.map(c => `${c.min}–${c.max}`).join(' / ')}${f}`;
}
function plOverview() {
  const { main } = plTpls(); if (!main.length) return toast('Zatím žádný plán v rotaci');
  const blocks = main.map(({ t, focus }) => { const exs = t.ex.map(exById).filter(Boolean); const tot = exs.reduce((a, ex) => a + plN(t, ex), 0);
    return `<section class="pov-b"><h3>${esc(t.name)}<small>${tot} sérií</small></h3>${exs.map(ex => `<p><span>${esc(ex.name.replace(/\s*\+\s*kelso/i, ''))}${addonOf(ex) ? ` <i>+ ${esc(addonOf(ex))}</i>` : ''}</span><em>${plRangeShort(plSets(t, ex))}</em></p>`).join('')}</section>`; }).join('');
  const el = document.createElement('div'); el.id = 'pov'; el.setAttribute('data-a', 'pov-x');
  el.innerHTML = `<div class="pov-in"><header><b>Tréninkové plány</b><small>${fday(today())} · série × opakování · F = do selhání</small></header>${blocks}<footer>Klepni kamkoli pro zavření</footer></div>`;
  document.body.appendChild(el);
  // zmenšit, aby se vše vešlo na displej
  const fit = () => { const inn = el.firstChild; const cs = getComputedStyle(el); const avail = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    let fs = 13; inn.style.fontSize = fs + 'px'; while (inn.offsetHeight > avail && fs > 7) { fs -= .25; inn.style.fontSize = fs + 'px'; } };
  fit(); requestAnimationFrame(fit); setTimeout(fit, 120);
}
A['pl-ov'] = () => plOverview();
A['pov-x'] = () => $('#pov')?.remove();
const _65tpls = vTpls;
vTpls = function () {
  return _65tpls().replace(/(<p class="mut" style="font-size:14px;margin:0 4px 16px">[\s\S]*?<\/p>)/, `$1<button class="btn block povb" data-a="pl-ov">Přehled na jednu obrazovku</button>`);
};

// ---------- doplňkový cvik zapisovaný zvlášť (T-bar + Kelso shrugs) ----------
const addonOf = ex => ex.addon || (/kelso/i.test(ex.name) ? 'Kelso shrugs' : '');
const _65body = exBody;
exBody = function (s, e, ex) {
  let h = _65body(s, e, ex); const ad = addonOf(ex); if (!ad || ex.hold) return h;
  const last = lastBefore(e.exId, s); const lk = last ? last.e.sets.map(x => x && x.ka).filter(x => x != null) : [];
  const n = ex.sets.length;
  const box = `<div class="adn"><div class="adh"><b>${esc(ad)}</b><small>${lk.length ? `minule ${lk.join(' · ')} opak.` : 'opakování po sérii'}</small></div>
    <div class="adr">${ex.sets.map((c, i) => `<label><span>${n > 1 ? `${i + 1}.` : 'Opak.'}</span><input inputmode="numeric" data-ka="${i}" value="${e.sets[i]?.ka ?? ''}" placeholder="${lk[i] ?? '–'}"></label>`).join('')}</div></div>`;
  const i = h.indexOf('<textarea class="notep"'); return i < 0 ? h : h.slice(0, i) + box + h.slice(i);
};
document.addEventListener('input', ev => {
  const t = ev.target; if (!t.matches || !t.matches('[data-ka]')) return; const s = sesById(view.id); const card = t.closest('.ex'); if (!s || !card) return;
  const en = s.entries[+card.dataset.idx]; const i = +t.dataset.ka; const v = t.value.replace(/\D/g, ''); if (v !== t.value) t.value = v;
  while (en.sets.length <= i) en.sets.push({ w: null, reps: null, l: null, r: null });
  if (v === '') delete en.sets[i].ka; else en.sets[i].ka = parseInt(v, 10); save();
});
