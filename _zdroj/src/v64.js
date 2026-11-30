// ===================== v2.50: dávky suplementů se počítají do mikroživin =====================
// jednotky: přidány kapky; množné číslo pro zobrazení
const supU = (u, n) => u === 'kapek' ? (n === 1 ? 'kapka' : n >= 2 && n <= 4 && n % 1 === 0 ? 'kapky' : 'kapek') : u;
// dávka z plánu: „4 kapky denně (2 000 IU)“ → 4, „2 kapsle denně“ → 2
const planSup = s => (JD.suplementy_obsah || []).find(x => supKey(x.nazev) === supKey(s.name));
const planCount = o => { const m = String(o?.davka || '').match(/(\d+(?:[.,]\d+)?)\s*(kap|tob|tbl|ks|dáv|dav)/i); return m ? num(m[1]) : null; };
// kolik se dnes vzalo (přepis na den, jinak denní dávka)
const supAmt = (k, i) => { const f = F(); const v = f.supAmt?.[k]?.[i]; return v != null ? v : (f.sup || [])[i]?.dose; };
// násobek obsahu z plánu
function supFactor(s, amt) {
  const o = planSup(s); if (!o || amt == null) return 1;
  if (s.unit === 'dávek') return amt;
  if (s.unit === 'kapek' || s.unit === 'ks') { const b = planCount(o); return b ? amt / b : 1; }
  return 1;
}
microSupp = function (k) {
  const f = F(); const T = (f.supTaken || {})[k] || {}; const t = {}; const done = new Set();
  Object.keys(T).forEach(id => { const i = +id.split(':')[0]; const s = (f.sup || [])[i]; if (!s || done.has(i)) return; const o = planSup(s); if (!o) return; done.add(i);
    const x = supFactor(s, supAmt(k, i)); Object.entries(o.obsah || {}).forEach(([n, v]) => { t[n] = (t[n] || 0) + v * x; }); });
  return t;
};
// historie odškrtnutí se už nemaže
A['f-took'] = b => { const f = F(); const T = (f.supTaken = f.supTaken || {}); const d = T[b.dataset.k] = T[b.dataset.k] || {}; if (d[b.dataset.id]) delete d[b.dataset.id]; else d[b.dataset.id] = 1;
  save(); const y = $('#app').scrollTop; render(); $('#app').scrollTop = y; };

// Dnes: množství u suplementu je klikací – dnes jinak / změnit výchozí
const _64st = supToday;
supToday = function (k, isT) {
  return _64st(k, isT).replace(/data-id="(\d+):[^"]*"([\s\S]*?)<span class="q">[^<]*<\/span>/g, (m, i, mid) => {
    const s = F().sup[+i]; const a = supAmt(k, +i); const own = F().supAmt?.[k]?.[i] != null;
    return m.replace(/<span class="q">[^<]*<\/span>$/, `<span class="q sqa ${own ? 'own' : ''}" data-a="sup-amt" data-i="${i}" data-k="${k}">${kg(a)} ${esc(supU(s.unit, a))}</span>`);
  });
};
function supHint(s) { const o = planSup(s); return o ? `Plán: ${esc(o.davka)} → ${Object.entries(o.obsah || {}).map(([n, v]) => `${micFmt(v, CIL()?.[n]?.jednotka || '')} ${unitTx(CIL()?.[n]?.jednotka || '')} ${MIC_NM[n] ? MIC_NM[n].replace('Vitamin ', '') : n}`).join(', ')}` : ''; }
A['sup-amt'] = b => {
  const i = +b.dataset.i, k = b.dataset.k; const s = F().sup[i]; const a = supAmt(k, i);
  sheet(`<h2>${esc(s.name)}</h2><p class="mut" style="margin:4px 0 12px">${fday(k)} · výchozí ${kg(s.dose)} ${esc(supU(s.unit, s.dose))}</p>
    <div class="form"><div class="sastp"><button class="btn" data-a="sa-st" data-v="-1">−</button><input id="sa-v" inputmode="decimal" value="${kg(a)}"><span>${esc(s.unit)}</span><button class="btn" data-a="sa-st" data-v="1">+</button></div>
    <p class="mut" id="sa-h" style="font-size:13px;margin:0 2px">${supHint(s)}</p><p class="rwarn" id="sa-w" hidden></p></div>
    <div class="actions"><button class="btn" data-a="sa-save" data-i="${i}" data-k="${k}" data-v="def">Vždy</button><button class="btn white" data-a="sa-save" data-i="${i}" data-k="${k}" data-v="day">Jen dnes</button></div>`);
  saWarn(s);
};
function saWarn(s) { const el = $('#sa-w'); if (!el) return; const o = planSup(s); const v = num($('#sa-v').value); const mg = o?.obsah?.horcik_mg;
  if (mg && v != null) { const tot = mg * supFactor(s, v); el.hidden = tot <= 250; el.textContent = `${r0(tot)} mg hořčíku z doplňků – nad limitem EFSA 250 mg/den.`; } }
A['sa-st'] = b => { const el = $('#sa-v'); const v = Math.max(0, (num(el.value) || 0) + +b.dataset.v); el.value = kg(v); const i = +$('[data-a=sa-save]').dataset.i; saWarn(F().sup[i]); };
document.addEventListener('input', e => { if (e.target.id === 'sa-v') { const i = +$('[data-a=sa-save]').dataset.i; saWarn(F().sup[i]); } });
A['sa-save'] = b => {
  const i = +b.dataset.i, k = b.dataset.k; const f = F(); const v = num($('#sa-v').value); if (v == null) return; const s = f.sup[i];
  f.supAmt = f.supAmt || {};
  if (b.dataset.v === 'def') { s.dose = v; if (f.supAmt[k]) delete f.supAmt[k][i]; }
  else { (f.supAmt[k] = f.supAmt[k] || {})[i] = v; }
  // označit jako vzaté, pokud ještě není
  const T = (f.supTaken = f.supTaken || {}); const d = T[k] = T[k] || {}; if (!Object.keys(d).some(x => +x.split(':')[0] === i) && v > 0) { const w = (s.when || [])[0] || 'Kdykoli'; d[i + ':' + w] = 1; }
  save(true); closeSheet(); const y = $('#app').scrollTop; render(); $('#app').scrollTop = y; toast(b.dataset.v === 'def' ? 'Výchozí dávka změněna' : 'Uloženo pro dnešek');
};

// editor suplementu: jednotka kapky + nápověda z plánu
const _64ed = A['f-supedit'];
A['f-supedit'] = b => {
  _64ed(b); const i = +b.dataset.i; const s = i >= 0 ? F().sup[i] : null;
  const seg = $('#sheet [data-seg=unit]'); if (seg && !seg.querySelector('[data-v=kapek]')) seg.insertAdjacentHTML('beforeend', `<button data-a="seg" data-v="kapek" class="${s?.unit === 'kapek' ? 'on' : ''}">kapky</button>`);
  const d = $('#su-d')?.closest('.three'); if (d) d.insertAdjacentHTML('afterend', `<p class="mut" id="su-hint" style="font-size:13px;margin:-4px 2px 0">${s ? supHint(s) : ''}</p>`);
};
document.addEventListener('input', e => { if (e.target.id === 'su-n') { const h = $('#su-hint'); if (h) h.innerHTML = supHint({ name: e.target.value }); } });
