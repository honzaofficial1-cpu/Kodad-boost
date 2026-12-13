// ===================== v2.65: Tréninkové plány – u cviku přepsat název, série, rozsahy i pořadí =====================
const _80draw = plDraw;
plDraw = function () {
  _80draw(); const d = plDraft, t = tplById(d.tid), ex = exById(d.id); const i = t.ex.indexOf(ex.id), n = t.ex.length;
  if (d.name == null) d.name = ex.name;
  const used = S.templates.filter(x => x.ex.includes(ex.id)).length;
  const top = `<div class="form plnm"><label class="f">Název cviku<input id="pl-name" value="${esc(d.name)}" autocomplete="off"></label></div>
    <div class="plord"><span>Pořadí v ${esc(t.name)}</span><div><button class="round" data-a="pl-mv" data-v="-1" aria-label="Posunout výš" ${i > 0 ? '' : 'disabled'}>${ico('up') || '↑'}</button><b>${i + 1}. z ${n}</b><button class="round" data-a="pl-mv" data-v="1" aria-label="Posunout níž" ${i < n - 1 ? '' : 'disabled'}>${ico('down') || '↓'}</button></div></div>
    ${used > 1 ? `<p class="mut" style="font-size:12px;margin:-4px 2px 6px">Nový název se ukáže ve všech trénincích s tímto cvikem. Historie zůstává.</p>` : ''}`;
  const h2 = $('#sheet h2'); if (h2) { h2.textContent = 'Upravit cvik'; const p = h2.nextElementSibling; (p && p.tagName === 'P' ? p : h2).insertAdjacentHTML('afterend', top); }
  $('#pl-name')?.addEventListener('input', e => { d.name = e.target.value; });
};
A['pl-mv'] = b => { plRead(); const d = plDraft, t = tplById(d.tid); const i = t.ex.indexOf(d.id), j = i + +b.dataset.v; if (j < 0 || j >= t.ex.length) return;
  [t.ex[i], t.ex[j]] = [t.ex[j], t.ex[i]]; save(true); plDraw(); };
const _80save = A['pl-save'];
A['pl-save'] = b => { const d = plDraft; const ex = exById(d.id); const nm = (d.name ?? ex.name).trim();
  if (!nm) return toast('Název nemůže být prázdný'); if (nm !== ex.name) { ex.name = nm; } _80save(b); };
IC.up = IC.up || '<path d="M12 19V5M6 11l6-6 6 6"/>'; IC.down = IC.down || '<path d="M12 5v14M6 13l6 6 6-6"/>';
