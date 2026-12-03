// ══════════════════════════════════════════════════════════════
// UPHC / PHC / CHC — A CHECKED DAY'S RESULT, LIKE THE SUB-CENTRE (1 Dec 2026; from HealSol's recordings of the SC app)
//   Tapping a day whose card has been checked (or compared) no longer reopens the fill slides. It shows:
//   R1 Day result — the day's score (checked · full · gaps), and two tabs: Checkpoints · N / Gaps to close · M
//      (gaps grouped by who fixes them: Fixed ✓ · Re-check · To do (due) · No action yet).
//   R2 A checkpoint's result — each thing with each person's answer and day, the lead's decision, and "Gap to close · Open fix ›".
//   R3 The fix story — what the baseline found, the fix and its steps, how it was fixed, the re-check (before → now),
//      who checked it, the timeline; the video button (green with a video, grey without) as on the Sub-Centre fix card.
//   "Change my answers" is never offered: a checked day is on record.
// ══════════════════════════════════════════════════════════════
var _ndr = { tab: {}, cp: null, fix: null };
function ndrE(s) { return ndEsc(s == null ? '' : s); }
function ndrKey(dept, day) { return dept + '|' + day; }
function ndrOn(dept, day) { try { return ncsOn() && !!ndRes(dept, day).chk; } catch (e) { return false; } }
function ndrIds(dept, day) { var r = ndRes(dept, day).f || {}, plan = ndDayIds(dept, day).concat(ndRecheckIds(dept, day)), seen = {}, out = [];
  plan.concat(Object.keys(r)).forEach(function (id) { if (!seen[id] && r[id] !== undefined) { seen[id] = 1; out.push(id); } }); return out; }
function ndrPhase(day) { return ND_PHC[ndPhKey(day)].toUpperCase() + ' · DAY ' + (day > 100 ? day - 100 : day) + ' · RESULT'; }   // every phase named (3 Dec 2026)
function ndrGapSt(id) {   // where a gap stands now: [class, label]
  var a = (_nd.actions || {})[id]; if (!a) return ['r', 'No action yet'];
  if (a.status === 'closed') return ['g', 'Fixed ✓']; if (a.status === 'fixed') return ['b', 'Re-check']; if (a.status === 'sup') return ['v', 'Supervisor'];
  return a.due < ndToday() ? ['r', 'Overdue'] : ['a', 'To do'];
}
function ndrBack() { if (_ndr.fix) { _ndr.fix = null; } else if (_ndr.cp) { _ndr.cp = null; } ndRender(); try { window.scrollTo(0, 0); } catch (e) {} }

// R1
function ndrDayHTML(dept, day) {
  var key = ndrKey(dept, day), ids = ndrIds(dept, day), f = ndRes(dept, day).f || {}, chk = ndRes(dept, day).chk || {}, A = _nd.actions || {};
  var full = ids.filter(function (id) { return f[id] === 2; }).length, gaps = ids.filter(function (id) { return f[id] < 2; }), sum = 0; ids.forEach(function (id) { sum += f[id] || 0; });
  var pct = ids.length ? Math.round(100 * sum / (2 * ids.length)) : 0, tab = _ndr.tab[key] || (gaps.length ? 'gaps' : 'cps'), d = ndDeptDef(dept);
  var h = '<div class="ndr"><span class="ndr-k ph-' + ndPhKey(day) + '">' + ndrE(ndrPhase(day) + ' · ' + d.name.toUpperCase()) + '</span>'
    + '<div class="ndr-hero"><div><b>' + pct + '%</b><span>Day ' + day + ' score</span></div><div class="ndr-chips"><span>' + ids.length + ' checked</span><span>' + full + ' full</span><span>' + gaps.length + ' gap' + (gaps.length === 1 ? '' : 's') + '</span></div>'
    + '<small>' + ndrE((ndSolo(dept) ? 'Counted as checked when sent' : 'Compared by ' + (chk.byName || ndName(chk.by))) + (chk.at ? ' · ' + ndShortDate(String(chk.at).slice(0, 10)) : '')) + '</small></div>'
    + '<div class="ndr-seg"><button type="button" class="' + (tab === 'cps' ? 'on' : '') + '" onclick="_ndr.tab[\'' + key + '\']=\'cps\';ndKeepScroll()">Checkpoints · ' + ids.length + '</button><button type="button" class="' + (tab === 'gaps' ? 'on' : '') + '" onclick="_ndr.tab[\'' + key + '\']=\'gaps\';ndKeepScroll()">Gaps to close · ' + gaps.length + '</button></div>';
  if (tab === 'cps') h += '<div class="nx-card ndr-list">' + ids.map(function (id) { return ndrRowHTML(id, '<span class="ndr-st s' + f[id] + '">' + ND_SNAME[f[id]] + '</span>', ''); }).join('') + '</div>';
  else if (!gaps.length) h += '<div class="nx-card"><div class="nx-empty"><i class="ti ti-circle-check"></i>No gaps on this day — every checkpoint was Met.</div></div>';
  else {
    var groups = {}, order = []; gaps.forEach(function (id) { var a = A[id], who = a ? (a.owners ? '__each' : a.owner) : '__none'; if (!groups[who]) { groups[who] = []; order.push(who); } groups[who].push(id); });
    order.sort(function (x, y) { return (x === '__none') - (y === '__none') || (x === ndMob() ? -1 : y === ndMob() ? 1 : 0); });
    order.forEach(function (who) {
      var L = groups[who], fx = L.filter(function (id) { return ndrGapSt(id)[0] === 'g'; }).length, td = L.length - fx;
      var nm = who === '__none' ? 'Not assigned yet' : who === '__each' ? 'Each staff member' : ndName(who) + ' · ' + nxRoleOf(who);
      h += '<div class="nx-card ndr-list"><div class="ndr-who"><span class="ndr-av">' + ndrE(who.charAt(0) === '_' ? '•' : String(ndName(who)).charAt(0).toUpperCase()) + '</span><span><b>' + ndrE(nm) + (who === ndMob() ? ' <em>You</em>' : '') + '</b><small>' + L.length + ' gap' + (L.length > 1 ? 's' : '') + ' · ' + fx + ' fixed · ' + td + ' to do</small></span></div>'
        + L.map(function (id) { var st = ndrGapSt(id), a = A[id]; return ndrRowHTML(id, '<span class="ndr-st ' + st[0] + '">' + st[1] + '</span>', ndrGapLine(dept, day, id) + (a ? '<small class="ndr-due">' + (a.status === 'closed' ? 'Fixed' : 'Fix by') + ' ' + ndrE(ndShortDate(a.status === 'closed' && a.rc ? String(a.rc.at).slice(0, 10) : a.due)) + '</small>' : '')); }).join('') + '</div>';
    });
  }
  return h + '<span class="ndr-dim">This day is on record — the answers can no longer be changed. Gaps are closed through the fixes.</span></div>';
}
function ndrRowHTML(id, right, sub) {
  return '<button type="button" class="ndr-r" onclick="_ndr.cp=\'' + id + '\';ndRender();window.scrollTo(0,0)"><span><b>' + ndrE(ndCpTextL(id)) + '</b><small class="ndr-id">' + ndrE(id) + '</small>' + (sub || '') + '</span>' + right + '</button>';
}
function ndrGapLine(dept, day, id) {   // "Gap: …" — the things that were not in place, or the reason given
  var its = ndCt(id).items, miss = typeof ndMissed === 'function' ? ndMissed(id, dept, day) : [], t = '';
  if (miss.length && its.length) t = miss.map(function (k) { return its[k - 1] ? ndItemTxt(its[k - 1]) : ''; }).filter(Boolean).slice(0, 3).join(' · ') + (miss.length > 3 ? ' +' + (miss.length - 3) + ' more' : '');
  else { var cards = ndPc(dept, day); Object.keys(cards).some(function (m) { var c = cards[m] || {}, rr = (c.r || {})[id] === 'ns' ? { t: 'Not sure' } : ndReason((c.r || {})[id]); t = (c.note || {})[id] || (rr ? rr.t : ''); return !!t; }); }
  return t ? '<small class="ndr-gap">Gap: ' + ndrE(t) + '</small>' : '';
}

// R2
function ndrCpHTML(dept, day, id) {
  var f = (ndRes(dept, day).f || {})[id], via = (ndRes(dept, day).via || {})[id], cards = ndPc(dept, day), its = ndCt(id).items, fil = Object.keys(cards).filter(function (m) { var c = cards[m] || {}; return c.done && (c.s || {})[id] !== undefined; });
  var col = f === 2 ? '#2E8B57' : f === 1 ? '#E9A23B' : '#C2553D', bg = f === 2 ? '#E7F4EC' : f === 1 ? '#FBF3E4' : '#FAECE8', a = (_nd.actions || {})[id], chk = ndRes(dept, day).chk || {};
  var h = '<div class="ndr"><span class="ndr-k ph-' + ndPhKey(day) + '">' + ndrE(ndrPhase(day) + ' · ' + ndDeptDef(dept).name.toUpperCase()) + '</span><button type="button" class="ndr-back" onclick="ndrBack()">‹ Day ' + day + ' result</button>'
    + '<div class="ncs-sl" style="--c:' + col + ';--b:' + bg + '"><i class="ncs-bar"></i><div class="ncs-top"><div><span class="ncs-kk">' + ndrE(id + ' · ' + ND_SNAME[f].toUpperCase()) + '</span><b>' + ndrE(ndCpTextL(id)) + '</b></div></div><div class="ncs-bd">';
  var mark = function (m, k) { var c = cards[m] || {}, raw = String((c.t || {})[id] || ''), v; if (k === null) { v = (c.s || {})[id]; return (c.r || {})[id] === 'ns' ? ['q', 'Not sure'] : [v === 2 ? 'y' : v === 1 ? 'p' : 'n', ND_SNAME[v]]; }
    if (raw.charAt(k) === 'q') return ['q', 'Not sure']; v = ndTk(raw, its.length)[k]; return v === 1 ? ['y', 'Yes'] : v === 0 ? ['n', 'No'] : ['', 'Not answered']; };
  var line = function (t, k) { return '<div class="ndr-ln"><span>' + ndrE(t) + '</span><div class="ndr-ans">' + fil.map(function (m) { var x = mark(m, k); return '<span class="ndr-a ' + x[0] + '">' + ndrE(x[1]) + '</span><small>' + ndrE(nxFirst(m) + ' (' + nxRoleOf(m) + ') · Day ' + day) + '</small>'; }).join('') + '</div></div>'; };
  if (!fil.length) h += '<span class="ndr-dim">No staff card answered this checkpoint on this day.</span>';
  else if (its.length && fil.some(function (m) { return String(((cards[m] || {}).t || {})[id] || '').replace(/-/g, '') !== ''; })) h += its.map(function (it, k) { return line(ndItemTxt(it), k); }).join('');
  else if (its.length) h += line(its.map(function (it) { return ndItemTxt(it); }).join(' · '), null);   // answered as a whole (no ticks for each thing)
  else h += line(String((_nd.byId[id] || [])[7] || '').trim() || ndCpTextL(id), null);
  var notes = fil.map(function (m) { var c = cards[m] || {}, n = (c.note || {})[id]; return n ? nxFirst(m) + ': “' + n + '”' : ''; }).filter(Boolean);
  if (notes.length) h += '<span class="ndr-dim">' + ndrE(notes.join(' · ')) + '</span>';
  h += '<div class="ndr-box"><span class="ncs-k2">' + (ndSolo(dept) ? 'COUNTED AS CHECKED' : 'DECIDED BY ' + ndrE(String(chk.byName || ndName(chk.by)).toUpperCase())) + '</span><span>' + ndrE(ND_SNAME[f] + (via === 'auto' ? ' — the cards agreed' : via === 'lead' ? ' — decided by the lead' : '')) + '</span></div>';
  if (f < 2) { var st = ndrGapSt(id);
    h += '<div class="ndr-box"><span class="ncs-k2">GAP TO CLOSE</span><div class="ndr-gtc"><span>' + ndrE(a ? (a.owners ? 'Each staff member' : ndName(a.owner) + ' (' + nxRoleOf(a.owner) + ')') + ' · fix by ' + ndShortDate(a.due) : 'The lead assigns an action') + ' <span class="ndr-st ' + st[0] + '">' + st[1] + '</span></span>' + (a ? '<button type="button" class="ndr-lk" onclick="_ndr.fix=\'' + id + '\';ndRender();window.scrollTo(0,0)">Open fix ›</button>' : '') + '</div></div>'; }
  return h + '</div></div></div>';
}

// R3
function ndrFixHTML(dept, day, id) {
  var a = (_nd.actions || {})[id] || {}, B = typeof ncsBaseOf === 'function' ? ncsBaseOf(dept, id) : null, st = ndrGapSt(id), stp = typeof ndActSteps === 'function' ? ndActSteps(id, a) : { steps: a.how };
  var col = st[0] === 'g' ? '#2E8B57' : '#2B5A9B', bg = st[0] === 'g' ? '#E7F4EC' : '#E8EEF8', fx1 = a.prev ? a.prev.fixed : a.fixed, rc = a.rc || (a.prev || {}).rc;
  var h = '<div class="ndr"><span class="ndr-k ph-' + ndPhKey(day) + '">' + ndrE((day <= ndShape().bN ? 'BASELINE' : 'DAY ' + day) + ' · ' + ndDeptDef(dept).name.toUpperCase()) + '</span><button type="button" class="ndr-back" onclick="ndrBack()">‹ ' + ndrE(id) + ' result</button>'
    + '<div class="ncs-sl" style="--c:' + col + ';--b:' + bg + '"><i class="ncs-bar"></i><div class="ncs-top"><div><span class="ncs-kk">' + ndrE(id + ' · ' + st[1].toUpperCase()) + '</span><b>' + ndrE(ndCpTextL(id)) + '</b></div>' + (typeof ncsVidBtn === 'function' ? ncsVidBtn(id) : '') + '</div><div class="ncs-bd">';
  h += '<span class="ncs-k2">WHAT THE BASELINE FOUND</span>' + (B ? '<div class="ncs-fd"><span class="ncs-tag s' + B.f + '">' + ND_SNAME[B.f] + '</span><span>' + ndrE((B.miss.length ? 'Not in place: ' + B.miss.slice(0, 4).join(', ') + '. ' : '') + (B.why ? '“' + B.why + '” ' : '') + (B.who.length ? B.who.join(' & ') + ' · baseline Day ' + B.day : 'Baseline Day ' + B.day)) + '</span></div>' : '<span class="ndr-dim">Found after the baseline.</span>');
  h += '<span class="ncs-k2">THE FIX</span><span class="ncs-do">' + ndrE(stp.steps || a.how || '') + '</span><span class="ndr-dim">' + ndrE((a.owners ? 'Each staff member' : ndName(a.owner)) + ' · fix by ' + ndShortDate(a.due) + ' · from ' + (a.level === 'sup' ? 'the Facility Supervisor' : (a.byName || ndName(a.by)) + ' (lead)')) + '</span>';
  if (stp.ev || a.ev) h += '<div class="ndr-box"><span class="ncs-k2">SHOULD NOW BE IN PLACE</span><span>' + ndrE(stp.ev || a.ev) + '</span></div>';
  h += '<span class="ncs-k2">HOW IT WAS FIXED</span>' + (fx1 ? '<div class="ndr-ok"><i class="ti ti-circle-check"></i><span>' + ndrE(ndName(fx1.by) + ' marked it fixed' + (fx1.day ? ' on Day ' + fx1.day : '') + (fx1.note ? ' — “' + fx1.note + '”' : '')) + '</span></div>' : '<span class="ndr-dim">Not marked fixed yet.</span>');
  h += '<span class="ncs-k2">RE-CHECK</span>';
  if (rc) { var how = { saw: 'saw it myself', video: 'video call', photo: 'photo sent' }[rc.how] || '';
    h += '<div class="ndr-box"><span><span class="ndr-st ' + (rc.s === 2 ? 'g' : 'r') + '">' + (rc.s === 2 ? 'Met — in place' : 'Still ' + ND_SNAME[rc.s]) + '</span> ' + ndrE(ndName(rc.by) + ' · ' + ndShortDate(String(rc.at).slice(0, 10)) + (how ? ' · ' + how : '')) + '</span>'
      + (B ? '<span class="ndr-ba">Before <b>' + ndrE(ND_SNAME[B.f]) + '</b> → Now <b>' + ndrE(ND_SNAME[rc.s]) + '</b></span>' : '') + '</div>'; }
  else h += '<span class="ndr-dim">' + ndrE(a.status === 'fixed' ? 'Comes up on the next card to compare.' : 'After it is marked fixed.') + '</span>';
  var tl = typeof nxHistHTML === 'function' && a.dept ? nxHistHTML(id, a) : '';
  if (tl) h += '<span class="ncs-k2">TIMELINE</span><div class="ncs-tlh">' + tl + '</div>';
  return h + '</div></div></div>';
}

// ── wiring: a checked day shows its result (fillers; the lead's compare view is unchanged) ──
(function () {
  if (typeof ndDayCardHTML !== 'function') return; var o = ndDayCardHTML;
  ndDayCardHTML = function (dept, day) {
    try { if (ndrOn(dept, day) && ndFills(dept, ndMob())) {
      if (_ndr.cur !== ndrKey(dept, day)) { _ndr.cur = ndrKey(dept, day); _ndr.cp = null; _ndr.fix = null; }
      if (_ndr.fix) return ndrFixHTML(dept, day, _ndr.fix);
      if (_ndr.cp) return ndrCpHTML(dept, day, _ndr.cp);
      return ndrDayHTML(dept, day); } } catch (e) { console.warn('[NDR]', e); }
    return o.apply(this, arguments);
  };
})();
