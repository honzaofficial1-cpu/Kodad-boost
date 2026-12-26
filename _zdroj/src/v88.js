// ===================== v2.69: jednotný tmavý vzhled – Bez alkoholu bez duhových pruhů =====================
qBars = function (q) {
  const e = qElapsed(q); const L = msList(q); const nx = L.find(x => !x.done); const pv = [...L].reverse().find(x => x.done);
  const a = pv ? daysBetween(q.since, pv.date) : 0, b = nx ? daysBetween(q.since, nx.date) : e.d + 1; const p = Math.max(0, Math.min(1, (e.d - a) / Math.max(1, b - a)));
  const p2 = v => String(v).padStart(2, '0');
  return `<div class="qbig"><b>${thou(e.d)}</b><span>${pl(e.d, 'den', 'dny', 'dní').split(' ')[1]}</span></div>
    <p class="qhms">${e.h} h ${p2(e.m)} min ${p2(e.s)} s</p>
    ${nx ? `<div class="qprog"><div class="plbar"><i style="width:${Math.round(p * 100)}%"></i></div><small>${esc(nx.label)} za ${b - e.d} ${nDays(b - e.d)}</small></div>` : ''}`;
};
fixLight = function () {}; // jídlo je tmavé, nic se nepřebarvuje
