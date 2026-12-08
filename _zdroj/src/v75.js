// ===================== v2.62: počítadla „bez …“ – živé pruhy, milníky po dnech/týdnech/měsících/letech, detailní odznak ke sdílení =====================
// milníky: dny a týdny podle dní, od měsíce podle kalendáře (6 měsíců = stejné datum o 6 měsíců později)
const MSD = [[1, 'd'], [3, 'd'], [7, 'w'], [14, 'w'], [21, 'w']];
const MSM = [1, 2, 3, 6, 9, 12, 18, 24, 36, 48, 60];
function msList(q) {
  const L = MSD.map(([d, u]) => ({ key: 'd' + d, date: dkey(addDays(pdate(q.since), d)), num: u === 'w' ? d / 7 : d, unit: u === 'w' ? pl(d / 7, 'týden', 'týdny', 'týdnů').split(' ')[1] : pl(d, 'den', 'dny', 'dní').split(' ')[1], tier: u }));
  MSM.forEach(m => { const y = m % 12 === 0; const n = y ? m / 12 : m; L.push({ key: 'm' + m, date: addMo(q.since, m), num: n, unit: (y ? pl(n, 'rok', 'roky', 'let') : pl(n, 'měsíc', 'měsíce', 'měsíců')).split(' ')[1], tier: y ? 'y' : 'm' }); });
  return L.map(x => ({ ...x, label: `${x.num} ${x.unit}`, done: x.date <= today() }));
}
const BTIER = { d: ['#7FD9B9', '#3FAE86', '#E8FFF6'], w: ['#86CBF2', '#3E95CF', '#EAF7FF'], m: ['#8FA7EE', '#4F69C6', '#EEF2FF'], y: ['#F2CF7A', '#C9912E', '#FFF7E3'] };
// detailní odznak (SVG): šestiúhelník s fasetami, vnitřní prstenec s ryskami, číslo a jednotka
function badgeSvg(ms, opt = {}) {
  const [lt, dk, hi] = ms.done === false && !opt.force ? ['#D3DEE6', '#A9BCC9', '#F4F7F9'] : BTIER[ms.tier]; const id = 'g' + ms.key + (opt.id || '');
  const hex = (r, cx = 100, cy = 110) => [...Array(6)].map((_, i) => { const a = Math.PI / 180 * (60 * i - 90); return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
  const ticks = [...Array(36)].map((_, i) => { const a = Math.PI / 18 * i; const r1 = 58, r2 = i % 3 ? 61 : 64; return `<line x1="${(100 + r1 * Math.cos(a)).toFixed(1)}" y1="${(110 + r1 * Math.sin(a)).toFixed(1)}" x2="${(100 + r2 * Math.cos(a)).toFixed(1)}" y2="${(110 + r2 * Math.sin(a)).toFixed(1)}"/>`; }).join('');
  const big = String(ms.num).length > 1 ? 50 : 58;
  return `<svg class="qbdg ${opt.cls || ''}" viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg" aria-label="${esc(ms.label)}">
    <defs><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${lt}"/><stop offset="1" stop-color="${dk}"/></linearGradient>
      <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
    <polygon points="${hex(96)}" fill="${dk}" opacity=".35"/>
    <polygon points="${hex(90)}" fill="#fff"/>
    <polygon points="${hex(82)}" fill="url(#${id}a)"/>
    <polygon points="100,28 171,69 100,110" fill="#fff" opacity=".12"/><polygon points="29,151 100,110 100,192" fill="#000" opacity=".08"/>
    <circle cx="100" cy="110" r="66" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/>
    <g stroke="#fff" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round">${ticks}</g>
    <circle cx="100" cy="110" r="54" fill="${dk}" opacity=".22"/>
    <polygon points="${hex(82)}" fill="url(#${id}b)"/>
    <text x="100" y="${ms.unit ? 118 : 128}" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-weight="800" font-size="${big}" fill="#fff">${ms.num}</text>
    ${ms.unit ? `<text x="100" y="145" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-weight="700" font-size="15" letter-spacing="1.5" fill="#fff" fill-opacity=".92">${esc(ms.unit.toUpperCase())}</text>` : ''}
  </svg>`;
}
function qElapsed(q) { const ms = Math.max(0, Date.now() - pdate(q.since).getTime()); const s = Math.floor(ms / 1000); return { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 }; }
function qBars(q) {
  const e = qElapsed(q); const L = msList(q); const nx = L.find(x => !x.done); const pv = [...L].reverse().find(x => x.done);
  const a = pv ? daysBetween(q.since, pv.date) : 0, b = nx ? daysBetween(q.since, nx.date) : e.d + 1;
  const row = (cls, v, l, p) => `<div class="qb ${cls}"><i style="width:${Math.max(34, Math.min(100, 34 + p * 66))}%"><b>${v}</b> ${l}</i></div>`;
  return row('qd', thou(e.d), pl(e.d, 'den', 'dny', 'dní').split(' ')[1], (e.d - a) / Math.max(1, b - a)) + row('qh', e.h, pl(e.h, 'hodina', 'hodiny', 'hodin').split(' ')[1], e.h / 24)
    + row('qm', e.m, pl(e.m, 'minuta', 'minuty', 'minut').split(' ')[1], e.m / 60) + row('qs', e.s, pl(e.s, 'sekunda', 'sekundy', 'sekund').split(' ')[1], e.s / 60);
}
const qShort = q => q.kind === 'other' ? q.name : QK[q.kind][0];
A['sob-open'] = () => {
  const L0 = qList(); if (!L0.length) return A['q-edit']({ dataset: {} });
  const q = qSel(); const n = qDays(q); const pd = qPerDay(q); const L = msList(q);
  const last = [...L].reverse().find(x => x.done); const nx = L.find(x => !x.done);
  const seen = (S.settings.msSeen2 = S.settings.msSeen2 || {}); const fresh = last && seen[q.id] !== last.key && L.indexOf(last) > L.findIndex(x => x.key === seen[q.id]);
  const head = `<div class="qchips">${L0.map(x => `<button class="${x.id === q.id ? 'on' : ''}" data-a="q-sel" data-id="${x.id}">${qIco(x.kind)}<span>${esc(qShort(x))}</span></button>`).join('')}<button data-a="q-edit" aria-label="Přidat počítadlo">${ico('plus')}<span>Přidat</span></button></div>`;
  const a0 = pdate(q.since), pv = last ? daysBetween(q.since, last.date) : 0, nd = nx ? daysBetween(q.since, nx.date) : 0;
  const body = fresh
    ? `<div class="qms"><p class="qmt">Milník splněn</p>${badgeSvg(last, { cls: 'big' })}<b>${esc(qShort(q))}</b><span>${last.label} bez</span>
        <div class="qmsb"><button class="btn" data-a="q-share" data-id="${q.id}" data-v="${last.key}">${ico('share')}Sdílet</button><button class="btn white" data-a="q-msok" data-id="${q.id}" data-v="${last.key}">Pokračovat</button></div></div>`
    : `<p class="qt">${esc(qTitle(q))} už</p><div class="qbars">${qBars(q)}</div>
      ${pd ? `<div class="qsave"><span>Ušetřeno</span><b>${kc(pd * n)}</b><small>za rok ${kc(pd * 365)}</small></div>` : ''}
      <div class="qlast">${last ? `<button class="qrow" data-a="q-badge" data-id="${q.id}" data-v="${last.key}">${badgeSvg(last)}<div><b>${last.label}</b><small>poslední milník · ${fday(last.date)}</small></div><span class="qsh">${ico('share')}</span></button>` : ''}
        ${nx ? `<button class="qrow next" data-a="q-all" data-id="${q.id}">${badgeSvg(nx)}<div><b>${nx.label}</b><small>${fday(nx.date)} · za ${nd - n} ${nDays(nd - n)}</small><div class="qnb"><i style="width:${Math.round((n - pv) / Math.max(1, nd - pv) * 100)}%"></i></div></div></button>` : ''}
        <button class="qall" data-a="q-all" data-id="${q.id}">Všechny odznaky · ${L.filter(x => x.done).length}/${L.length}</button></div>
      <p class="qfrom">od ${fdate(q.since)}${q.best > n ? ` · nejdelší série ${q.best} ${nDays(q.best)}` : ''}</p>`;
  sheet(`<div class="qsob">${head}${body}</div>${fresh ? '' : `<div class="actions"><button class="btn" data-a="q-edit" data-id="${q.id}">Upravit</button><button class="btn" data-a="q-reset" data-id="${q.id}">${q.kind === 'alk' ? 'Napil jsem se' : 'Začít znovu'}</button></div>`}`, el => {
    if (fresh) return; const box = el.querySelector('.qbars'); const t = setInterval(() => { if (!document.body.contains(box)) return clearInterval(t); box.innerHTML = qBars(q); }, 1000);
  });
};
A['q-msok'] = b => { (S.settings.msSeen2 = S.settings.msSeen2 || {})[b.dataset.id] = b.dataset.v; save(); A['sob-open'](); };
A['q-badge'] = b => { const q = qGet(b.dataset.id); const ms = msList(q).find(x => x.key === b.dataset.v);
  sheet(`<div class="qsob"><div class="qms">${badgeSvg(ms, { cls: 'big' })}<b>${esc(qShort(q))} · ${ms.label} bez</b><span>${ms.done ? `splněno ${fdate(ms.date)}` : `${fdate(ms.date)} · za ${daysBetween(today(), ms.date)} ${nDays(daysBetween(today(), ms.date))}`}</span>
    <div class="qmsb">${ms.done ? `<button class="btn white" data-a="q-share" data-id="${q.id}" data-v="${ms.key}">${ico('share')}Sdílet odznak</button>` : ''}<button class="btn" data-a="q-all" data-id="${q.id}">Všechny odznaky</button></div></div></div>`); };
A['q-all'] = b => { const q = qGet(b.dataset.id); const L = msList(q);
  sheet(`<div class="qsob"><p class="qt" style="margin-top:6px">${esc(qTitle(q))} · odznaky</p><div class="qgrid">${L.map(ms => `<button data-a="q-badge" data-id="${q.id}" data-v="${ms.key}" class="${ms.done ? '' : 'off'}">${badgeSvg(ms)}<span>${ms.label}</span></button>`).join('')}</div></div>
    <div class="actions"><button class="btn" data-a="sob-open">Zpět</button></div>`); };
// sdílení: obrázek 1080 × 1350 (odznak, název, datum) přes systémové Sdílet, jinak stažení
A['q-share'] = async b => {
  const q = qGet(b.dataset.id); const ms = msList(q).find(x => x.key === b.dataset.v); if (!q || !ms) return;
  try {
    const W = 1080, H = 1350; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#3B5F75'; x.fillRect(0, 0, W, H); x.fillStyle = '#34566B'; x.beginPath(); x.ellipse(W / 2, H + 380, 900, 640, 0, 0, Math.PI * 2); x.fill();
    const svg = badgeSvg(ms, { id: 'x', force: 1 }).replace('<svg ', '<svg width="640" height="704" ');
    const img = new Image(); await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    x.fillStyle = '#D6E6EF'; x.textAlign = 'center'; x.font = '600 44px system-ui,-apple-system,sans-serif'; x.fillText('Milník splněn', W / 2, 190);
    x.drawImage(img, (W - 640) / 2, 240, 640, 704);
    x.fillStyle = '#fff'; x.font = '800 72px system-ui,-apple-system,sans-serif'; x.fillText(`${ms.label} bez`, W / 2, 1060);
    x.fillStyle = '#D6E6EF'; x.font = '600 48px system-ui,-apple-system,sans-serif'; x.fillText(qShort(q).toLowerCase() === 'alkohol' ? 'alkoholu' : qShort(q).toLowerCase(), W / 2, 1130);
    x.font = '500 34px system-ui,-apple-system,sans-serif'; x.fillStyle = '#A9C3D2'; x.fillText(`od ${fdate(q.since)}`, W / 2, 1210);
    const blob = await new Promise(r => c.toBlob(r, 'image/png')); const file = new File([blob], `odznak-${ms.key}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text: `${ms.label} bez ${qShort(q).toLowerCase() === 'alkohol' ? 'alkoholu' : qShort(q).toLowerCase()}.` });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Obrázek odznaku stažen'); }
  } catch (e) { if (e && e.name !== 'AbortError') toast('Sdílení se nepovedlo'); }
};
// stávající uživatel: dosavadní milníky znovu nepřehrávat
(function () { const s = (S.settings.msSeen2 = S.settings.msSeen2 || {}); let ch = 0; qList().forEach(q => { if (s[q.id] == null) { const last = [...msList(q)].reverse().find(x => x.done); s[q.id] = last ? last.key : ''; ch = 1; } }); if (ch) save(); })();
