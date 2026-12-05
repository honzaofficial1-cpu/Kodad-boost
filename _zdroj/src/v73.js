// ===================== v2.58: jídlo a trénink propojené – volno navíc, trénink mimo plán, box a jiný sport =====================
// trénink zapsaný v den, kdy byl v plánu volno → jídelníček ho bere jako tréninkový
const _73tr = trainOn;
trainOn = function (k) { const s = S.sessions.find(x => x.date === k && (x.entries || []).some(e => (e.sets || []).some(z => z && (z.w != null || z.reps != null)))); if (s) return true; return _73tr(k); };
// tréninkové dny vždy z tréninku (ruční výběr dnů jen bez rotace)
if (S.food && S.food.tdays && isCyc(prog())) { S.food.tdays = null; save(true); }
const _73ftd = A['f-td'];
A['f-td'] = b => { if (isCyc(prog())) return toast('Tréninkové dny se berou z tréninku. Volno navíc dáš v Tréninku.'); return _73ftd(b); };
// sport mimo posilovnu v hlavičce dne (box, kolo, běh…) – svačinu nemění
const SPORT = ['thai', 'bike', 'run', 'swim', 'climb', 'xcski', 'sprint'];
const sportOn = k => S.activities.filter(a => SPORT.includes(a.type) && (a.date || dkey(new Date(a.ts))) === k).map(a => a.type === 'thai' ? 'box' : (ACT_TYPES[a.type]?.name || '').toLowerCase());
const _73den = XV['f-den'];
XV['f-den'] = function () {
  const h = _73den(); const k = view.d || today(); const sp = [...new Set(sportOn(k))]; if (!sp.length) return h;
  return h.replace(/( · )(trénink|volno)( · )/, (m, a, t, b) => `${a}${t === 'trénink' ? 'trénink' : 'bez gymu'} + ${sp.join(' + ')}${b}`);
};
// po „volno navíc“ říct, co se stalo s jídlem
const _73rest = A['rest-today'];
A['rest-today'] = b => { _73rest(b); const on = S.program.rest?.[today()]; toast(on ? 'Dnes volno – jídelníček přepnut na volný den, trénink se posunul' : 'Volno zrušeno – dnes zase tréninkový den'); };
