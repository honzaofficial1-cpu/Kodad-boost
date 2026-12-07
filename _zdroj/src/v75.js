// ===================== v2.60: počítadla „bez …“ – živé pruhy dny/hodiny/minuty/sekundy, milníky v šestiúhelníku =====================
const MS = [1, 3, 7, 14, 21, 30, 60, 90, 100, 180, 270, 365, 500, 730, 1000, 1095];
const msName = d => d % 365 === 0 ? pl(d / 365, 'rok', 'roky', 'let') : d % 30 === 0 && d < 365 ? pl(d / 30, 'měsíc', 'měsíce', 'měsíců') : d % 7 === 0 && d < 30 ? pl(d / 7, 'týden', 'týdny', 'týdnů') : pl(d, 'den', 'dny', 'dní');
const msNum = d => d % 365 === 0 ? d / 365 : d % 30 === 0 && d < 365 ? d / 30 : d % 7 === 0 && d < 30 ? d / 7 : d;
const hexSvg = (n, cls = '') => `<svg class="hex ${cls}" viewBox="0 0 100 110" aria-hidden="true"><path d="M50 4 92 28v54L50 106 8 82V28z" class="hx1"/><path d="M8 70 50 56l42 14v12L50 106 8 82z" class="hx2"/><text x="50" y="62" text-anchor="middle">${n}</text></svg>`;
function qElapsed(q) { const ms = Math.max(0, Date.now() - pdate(q.since).getTime()); const s = Math.floor(ms / 1000); return { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 }; }
function qBars(q) {
  const e = qElapsed(q); const nx = MS.find(t => t > e.d) || e.d + 1, pv = [...MS].reverse().find(t => t <= e.d) || 0;
  const row = (cls, v, l, p) => `<div class="qb ${cls}"><i style="width:${Math.max(34, Math.min(100, 34 + p * 66))}%"><b>${v}</b> ${l}</i></div>`;
  return row('qd', thou(e.d), pl(e.d, 'den', 'dny', 'dní').split(' ')[1], (e.d - pv) / (nx - pv)) + row('qh', e.h, pl(e.h, 'hodina', 'hodiny', 'hodin').split(' ')[1], e.h / 24)
    + row('qm', e.m, pl(e.m, 'minuta', 'minuty', 'minut').split(' ')[1], e.m / 60) + row('qs', e.s, pl(e.s, 'sekunda', 'sekundy', 'sekund').split(' ')[1], e.s / 60);
}
A['sob-open'] = () => {
  const L = qList(); if (!L.length) return A['q-edit']({ dataset: {} });
  const q = qSel(); const n = qDays(q); const pd = qPerDay(q);
  const last = [...MS].reverse().find(t => t <= n); const nx = MS.find(t => t > n); const pv = last || 0;
  const seen = (S.settings.msSeen = S.settings.msSeen || {}); const fresh = last && (seen[q.id] || 0) < last;
  const head = `<div class="qchips">${L.map(x => `<button class="${x.id === q.id ? 'on' : ''}" data-a="q-sel" data-id="${x.id}">${qIco(x.kind)}<span>${esc(x.kind === 'other' ? x.name : QK[x.kind][0])}</span></button>`).join('')}<button data-a="q-edit" aria-label="Přidat počítadlo">${ico('plus')}<span>Přidat</span></button></div>`;
  const body = fresh
    ? `<div class="qms"><p class="qmt">Milník splněn</p>${hexSvg(msNum(last), 'big')}<b>${esc(q.kind === 'other' ? q.name : QK[q.kind][0])}</b><span>${msName(last)} bez</span>
        <button class="btn white" data-a="q-msok" data-id="${q.id}" data-v="${last}">Pokračovat</button></div>`
    : `<p class="qt">${esc(qTitle(q))} už</p><div class="qbars">${qBars(q)}</div>
      ${pd ? `<div class="qsave"><span>Ušetřeno</span><b>${kc(pd * n)}</b><small>za rok ${kc(pd * 365)}</small></div>` : ''}
      <div class="qlast">${last ? `<div class="qrow">${hexSvg(msNum(last))}<div><b>${msName(last)}</b><small>poslední milník · ${last} ${nDays(last)}</small></div></div>` : ''}
        ${nx ? `<div class="qrow next">${hexSvg(msNum(nx), 'dim')}<div><b>${msName(nx)}</b><small>za ${nx - n} ${nDays(nx - n)}</small><div class="qnb"><i style="width:${Math.round((n - pv) / (nx - pv) * 100)}%"></i></div></div></div>` : ''}</div>
      <p class="qfrom">od ${fdate(q.since)}${q.best > n ? ` · nejdelší série ${q.best} ${nDays(q.best)}` : ''}</p>`;
  sheet(`<div class="qsob">${head}${body}</div>${fresh ? '' : `<div class="actions"><button class="btn" data-a="q-edit" data-id="${q.id}">Upravit</button><button class="btn" data-a="q-reset" data-id="${q.id}">${q.kind === 'alk' ? 'Napil jsem se' : 'Začít znovu'}</button></div>`}`, el => {
    if (fresh) return; const box = el.querySelector('.qbars'); const t = setInterval(() => { if (!document.body.contains(box)) return clearInterval(t); box.innerHTML = qBars(q); }, 1000);
  });
};
A['q-msok'] = b => { S.settings.msSeen = S.settings.msSeen || {}; S.settings.msSeen[b.dataset.id] = +b.dataset.v; save(); A['sob-open'](); };
// nový uživatel nebo nové počítadlo: dosavadní milníky nepřehrávat
(function () { const s = (S.settings.msSeen = S.settings.msSeen || {}); let ch = 0; qList().forEach(q => { if (s[q.id] == null) { const n = qDays(q) || 0; s[q.id] = [...MS].reverse().find(t => t <= n) || 0; ch = 1; } }); if (ch) save(); })();
