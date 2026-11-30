// ══════════════════════════════════════════════════════════════
// UPHC / PHC / CHC TODAY · PROGRESS · ME LIKE THE SUB-CENTRE (approved 30 Nov 2026, canvas "UPHC / PHC / CHC — Today, Progress, Me", F1–F4)
//   F1 Staff Today: today's cards in the hero with one Start (opens the slides), cards behind, readiness, the 3 most urgent
//      actions ("Open my actions one by one"), coming up (UHNDs from shared/outreach.js mount at the anchor).
//   F2 A lead / checker: the review jobs in the hero (compare, re-check, decide, assign) with Start; my own card; team today.
//   F3 Progress: as before, plus "My gaps" (moved from Today) and its own list.
//   F4 Me: profile, my departments, my impact, certificate, then one short menu (learning and reminders move to the end).
//   The Facility home (in-charge dashboard), the Supervisor's view and the programme-end states keep their own screens.
// ══════════════════════════════════════════════════════════════
function nstE(s) { return ndEsc(s == null ? '' : s); }
function nstGreet() { var h = new Date(Date.now() + 5.5 * 3600e3).getUTCHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
function nstOn() { try { if (!_nd || !_nd.fac || _nd.view || !_nd.fac.startDate) return false; var d = ndDay(); return d >= 1 && d <= _nd.cfg.days && !_nd.fac.graduation; } catch (e) { return false; } }
function nstTop() {
  var me = ndMob(), st = ndStaff()[me] || {}, pk = typeof nxPkg === 'function' ? nxPkg() : '', day = Math.min(ndDay(), _nd.cfg.days);
  return '<div class="nst-top"><div><small>' + nstE(_nd.fac.name || _nd.code) + ' <span class="nx-pk"><b>' + nstE(_nd.cfg.short || 'UPHC') + '</b>' + (pk ? '<span>' + pk + '</span>' : '') + '</span> · ' + nstE(nxRoleOf(me)) + '</small>'
    + '<h1>' + nstE(nstGreet() + ', ' + nfShortName(st.name)) + '</h1></div><span class="nd-qb" id="nd-q" hidden></span><span class="nst-day">Day ' + day + ' / ' + _nd.cfg.days + '</span>'
    + '<button type="button" class="nx-ib nd-rf" onclick="ndReload()" aria-label="Refresh" title="Refresh"><i class="ti ti-refresh"></i></button></div>';
}
function nstRow(tag, cls, t, s, go) { return '<button type="button" class="nst-hr" onclick="' + go + '"><span class="nst-tag ' + cls + '">' + tag + '</span><span><b>' + nstE(t) + '</b><small>' + nstE(s) + '</small></span></button>'; }
// my cards today (the departments I fill)
function nstMyCards(day) {
  var me = ndMob(); return ndCardDepts(day).filter(function (d) { return ndFills(d.id, me) && ndMyIds(d.id, day, me).length; }).map(function (d) {
    var ids = ndMyIds(d.id, day, me), c = ndPc(d.id, day)[me] || {}, th = 0, an = 0, re = ndRecheckIds(d.id, day).filter(function (i) { return ids.indexOf(i) >= 0; }).length;
    ids.forEach(function (id) { var n = ndCt(id).items.length; if (n) { th += n; an += ndTk((c.t || {})[id], n).filter(function (v) { return v !== null; }).length; } else { th++; if ((c.s || {})[id] !== undefined) an++; } });
    return { id: d.id, name: d.name, n: ids.length, th: th, an: an, re: re, done: !!(c.done || c.absent) };
  });
}
// my review jobs (compare / re-check / decide / assign)
function nstJobs() {
  var me = ndMob(), out = [], check = ndChecksDue(me), re = nxRecheckFor(me), esc = ndEscItems(me), un = ndUnassigned(me);
  check.slice(0, 3).forEach(function (x) { var inn = ndCardsIn(x.dept, x.day); out.push({ tag: x.solo ? 'SPOT-CHECK' : 'COMPARE', cls: 'a', t: ndDeptDef(x.dept).name + ' · Day ' + x.day, s: inn.done.length + ' of ' + inn.fillers.length + ' cards in' + (x.late ? ' · late' : ''), go: "ndOpenDept('" + x.dept + "'," + x.day + ")" }); });
  if (check.length > 3) out.push({ tag: 'COMPARE', cls: 'a', t: (check.length - 3) + ' more days to compare', s: 'Open them one after another', go: 'nxOpenFirstCheck()' });
  if (re.length) out.push({ tag: 'RE-CHECK', cls: 'b', t: re.length + ' fix' + (re.length > 1 ? 'es' : '') + ' to look at', s: 'Marked fixed · they come up on the next card to compare', go: 'nxOpenFirstCheck()' });
  if (esc.length) out.push({ tag: 'DECIDE', cls: 'v', t: esc.length + ' sent up to you', s: 'The cards differed — you decide', go: "ndLeadOpen()" });
  if (un.length) out.push({ tag: 'ASSIGN', cls: 'a', t: un.length + ' gap' + (un.length > 1 ? 's' : '') + ' without an action', s: 'Ready-made actions to give', go: "ndLeadOpen()" });
  return out;
}
function nstTodayHTML() {
  var me = ndMob(), day = Math.min(ndDay(), _nd.cfg.days), mine = nstMyCards(day), jobs = nstJobs(), t = ndTodo(me), A = _nd.actions || {}, td = ndToday();
  var h = '<div class="nx nst">' + nstTop();
  if (jobs.length) {   // F2
    var lead = nxLeads(me).length;
    h += '<div class="nst-hero"><div class="nst-hk"><span>DAY ' + day + ' · ' + (lead ? 'YOU LEAD ' + lead + ' DEPARTMENT' + (lead > 1 ? 'S' : '') : 'YOUR REVIEW JOBS') + '</span><span>' + jobs.length + ' job' + (jobs.length > 1 ? 's' : '') + '</span></div>'
      + jobs.map(function (j) { return nstRow(j.tag, j.cls, j.t, j.s, j.go); }).join('')
      + '<button type="button" class="nst-start" onclick="' + jobs[0].go + '">Start ›</button></div>';
    if (mine.length) h += '<div class="nx-card nst-card"><span class="nst-k">MY OWN CARD' + (mine.length > 1 ? 'S' : '') + ' TODAY</span>' + mine.map(function (c) { return '<button type="button" class="nst-r" onclick="ndGoCard(\'' + c.id + '\',' + day + ')"><span class="nst-ic g">' + c.n + '</span><span><b>' + nstE(c.name + ' · ' + c.n + ' checkpoint' + (c.n > 1 ? 's' : '')) + '</b><small>' + nstE(c.done ? 'Sent ✓' : c.an + ' of ' + c.th + ' things answered') + '</small></span><span class="nst-chip ' + (c.done ? 'g' : 'g') + '">' + (c.done ? 'Sent' : 'Fill') + '</span></button>'; }).join('') + '</div>';
    var tm = ''; nxLeads(me).concat(ndDeptDefs().filter(function (d) { return ndChecker(d.id) === me && !nxLeads(me).some(function (x) { return x.id === d.id; }); })).forEach(function (d) {
      if (!ndDayInfo(d.id, day).ids.length) return; var inn = ndCardsIn(d.id, day); if (!inn.fillers.length) return;
      tm += '<span class="nst-k">YOUR TEAM TODAY · ' + nstE(d.name.toUpperCase()) + '</span>' + inn.fillers.map(function (m) {
        var c = ndPc(d.id, day)[m] || {}, ids = ndMyIds(d.id, day, m), an = ids.filter(function (i) { return (c.s || {})[i] !== undefined; }).length, sent = !!(c.done || c.absent);
        var rem = !sent ? '<a class="nst-chip a" href="' + ndWaLink(m, 'Namaste ' + nxFirst(m) + ', please fill today\'s ' + d.name + ' card in NQAS | FAST.') + '" target="_blank" rel="noopener" onclick="event.stopPropagation()">Remind</a>' : '<span class="nst-chip g">Sent</span>';
        return '<div class="nst-r"><span class="nst-ic">' + nstE(String(ndName(m)).charAt(0).toUpperCase()) + '</span><span><b>' + nstE(nxFirst(m) + ' · ' + nxRoleOf(m)) + '</b><small>' + nstE(sent ? (c.absent ? 'Not filled today' : 'Card sent ✓') : an + ' of ' + ids.length + (an ? '' : ' · not started')) + '</small></span>' + rem + '</div>';
      }).join(''); });
    if (tm) h += '<div class="nx-card nst-card">' + tm + '</div>';
  } else {   // F1
    var left = mine.filter(function (c) { return !c.done; }), first = left[0] || mine[0];
    h += '<div class="nst-hero"><div class="nst-hk"><span>DAY ' + day + ' · YOUR CARDS TODAY</span><span>' + (mine.length - left.length) + ' of ' + mine.length + ' done</span></div>';
    if (!mine.length) h += '<div class="nst-empty">No card for you today. Look at your actions below, or open the Cards.</div><button type="button" class="nst-start" onclick="ndTab(\'cards\')">Open the cards ›</button></div>';
    else h += mine.map(function (c) { return nstRow(c.done ? 'SENT' : 'FILL', c.done ? 'g' : 'g', c.name + ' · ' + c.n + ' checkpoint' + (c.n > 1 ? 's' : ''), c.done ? 'Sent ✓' : c.an + ' of ' + c.th + ' things' + (c.re ? ' · ' + c.re + ' re-check' + (c.re > 1 ? 's' : '') + ' after a fix' : ''), "ndGoCard('" + c.id + "'," + day + ")"); }).join('')
      + '<button type="button" class="nst-start" onclick="ndGoCard(\'' + first.id + '\',' + day + ')">' + (left.length ? 'Start ›' : 'All done for today ✓') + '</button></div>';
  }
  if (t && t.late && t.late.length) h += '<button type="button" class="nst-late" onclick="ndGoCard(\'' + t.late[0].dept + '\',' + t.late[0].day + ')"><i class="ti ti-alert-triangle"></i><span><b>' + t.late.length + ' card' + (t.late.length > 1 ? 's' : '') + ' behind — catch up today</b><small>' + nstE(t.late.slice(0, 3).map(function (x) { return ndDeptDef(x.dept).name + ' Day ' + x.day; }).join(', ')) + '</small></span><i class="ti ti-chevron-right"></i></button>';
  // readiness
  var all = ndDeptDefs().map(function (d) { return d.id; }), S = ndShape(), F = nxReady(all), B = nxReady(all, S.bN), M = nxReady(nxMineIds()), pass = (_nd.cfg.passMark || {}).overall || 70, cur = F.overall === null ? 0 : F.overall, gain = day > S.bN && B.overall !== null && F.overall !== null ? F.overall - B.overall : null;
  h += '<div class="nx-card nst-card"><div class="nst-rd"><b>Facility readiness</b><span>' + (F.overall === null ? '–' : F.overall + '%') + (gain !== null ? ' <small>' + (gain >= 0 ? '+' : '') + gain + ' since baseline</small>' : '') + '</span></div>'
    + '<div class="nst-bar"><i style="width:' + cur + '%"></i><em style="left:' + pass + '%"></em></div><small class="nst-dim">NQAS needs ' + pass + '% overall and in each department' + (M.overall !== null && nxMineIds().length ? ' · your ' + nxMineIds().length + ' department' + (nxMineIds().length > 1 ? 's' : '') + ' ' + M.overall + '%' : '') + '</small></div>';
  // actions
  var acts = typeof ncsActs === 'function' ? ncsActs() : ndMyActions(), over = acts.filter(function (id) { return A[id] && A[id].due < td; }).length;
  if (acts.length) h += '<div class="nx-card nst-card"><span class="nst-k">' + (ndIsInCharge(me) ? 'ACTIONS' : 'YOUR ACTIONS') + ' · ' + acts.length + ' OPEN' + (over ? ' · ' + over + ' OVERDUE' : '') + '</span>' + acts.slice(0, 3).map(function (id, i) {
      var a = A[id], late = a.due < td; return '<button type="button" class="nst-r" onclick="ncsActOpen(\'' + id + '\')"><span class="nst-ic ' + (late ? 'r' : 'a') + '">' + (late ? '!' : i + 1) + '</span><span><b>' + nstE(ndCpTextL(id)) + '</b><small>' + nstE(id + ' · ' + ndDeptDef(a.dept).name + ' · ' + (late ? 'was due ' : 'due ') + ndShortDate(a.due)) + '</small></span><i class="ti ti-chevron-right"></i></button>'; }).join('')
    + '<button type="button" class="nst-more" onclick="ncsActOpen(\'' + acts[0] + '\')">Open my actions one by one ›</button></div>';
  h += ndGradTodayHTML();
  return h + '<i class="nx-hero nst-anchor" hidden></i></div>';   // UHNDs and other "coming up" cards mount here
}

// ── F3: My gaps on Progress, and their list ──
function nstGapsInfo() { var A = _nd.actions || {}, G = nxMyGaps(), no = 0, op = 0, rc = 0, sp = 0;
  G.forEach(function (id) { var a = A[id]; if (!a || a.status === 'closed') no++; else if (a.status === 'open') op++; else if (a.status === 'fixed') rc++; else sp++; }); return { G: G, no: no, op: op, rc: rc, sp: sp }; }
function nstGapSt(id) { var a = (_nd.actions || {})[id]; return !a || a.status === 'closed' ? ['r', 'no action yet'] : a.status === 'open' ? ['a', 'action · ' + nxFirst(a.owner) + ' · due ' + ndShortDate(a.due)] : a.status === 'fixed' ? ['b', 're-check due'] : ['v', 'with the Facility Supervisor']; }
function nstGapsCardHTML() {
  var I = nstGapsInfo(); if (!I.G.length) return '';
  var w = function (id) { var a = (_nd.actions || {})[id]; return !a || a.status === 'closed' ? 0 : a.status === 'open' && a.due < ndToday() ? 1 : 2; }, top = I.G.slice().sort(function (x, y) { return w(x) - w(y) || (x < y ? -1 : 1); }).slice(0, 3);
  return '<div class="nx-card nst-card"><span class="nst-k">MY GAPS · ' + I.G.length + ' IN MY DEPARTMENTS</span><div class="nst-chips">' + (I.no ? '<span class="nst-chip r">No action yet · ' + I.no + '</span>' : '') + (I.op ? '<span class="nst-chip a">Action open · ' + I.op + '</span>' : '') + (I.rc ? '<span class="nst-chip b">Re-check · ' + I.rc + '</span>' : '') + (I.sp ? '<span class="nst-chip v">Supervisor · ' + I.sp + '</span>' : '') + '</div>'
    + top.map(function (id) { var s = nstGapSt(id); return '<button type="button" class="nst-r" onclick="nxGapOpen(\'' + id + '\')"><span class="nst-ic ' + s[0] + '">' + (s[0] === 'r' ? '!' : '•') + '</span><span><b>' + nstE(ndCpTextL(id)) + '</b><small>' + nstE(id + ' · ' + s[1]) + '</small></span><i class="ti ti-chevron-right"></i></button>'; }).join('')
    + (I.G.length > 3 ? '<button type="button" class="nst-more" onclick="_nd.screen=\'gaps\';ndRender();window.scrollTo(0,0)">See all ' + I.G.length + ' gaps ›</button>' : '') + '</div>';
}
function nstGapsHTML() {
  var I = nstGapsInfo(), f = _nd.gapf || '', w = function (id) { var a = (_nd.actions || {})[id]; return !a || a.status === 'closed' ? 0 : a.status === 'open' && a.due < ndToday() ? 1 : 2; };
  var L = I.G.filter(function (id) { var s = nstGapSt(id)[0]; return !f || s === f; }).sort(function (x, y) { return w(x) - w(y) || (x < y ? -1 : 1); });
  var fb = function (k, t, n) { return n ? '<button type="button" class="nst-chip ' + (k || 't') + (f === k ? ' on' : '') + '" onclick="_nd.gapf=\'' + k + '\';ndRender()">' + t + ' · ' + n + '</button>' : ''; };
  return nxBk("_nd.screen=null;ndTab('ready')", 'My gaps', I.G.length + ' in my departments') + '<div class="nx nst"><div class="nst-chips">' + fb('', 'All', I.G.length) + fb('r', 'No action yet', I.no) + fb('a', 'Action open', I.op) + fb('b', 'Re-check', I.rc) + fb('v', 'Supervisor', I.sp) + '</div>'
    + '<div class="nx-card nst-card">' + L.slice(0, _nd.gapAll ? 9999 : 40).map(function (id) { var s = nstGapSt(id); return '<button type="button" class="nst-r" onclick="_nd.screen=null;nxGapOpen(\'' + id + '\')"><span class="nst-ic ' + s[0] + '">' + (s[0] === 'r' ? '!' : '•') + '</span><span><b>' + nstE(ndCpTextL(id)) + '</b><small>' + nstE(id + ' · ' + s[1]) + '</small></span><i class="ti ti-chevron-right"></i></button>'; }).join('')
    + (L.length > 40 && !_nd.gapAll ? '<button type="button" class="nst-more" onclick="_nd.gapAll=1;ndRender()">Show all ' + L.length + '</button>' : '') + '</div></div>';
}

// ── wiring ──
(function () {
  if (typeof ndTodayHTML === 'function') { var oT = ndTodayHTML; ndTodayHTML = function () {
    try { if (nstOn() && !(typeof ndsState === 'function' && ndsState()) && ndDay() <= 100) return nstTodayHTML(); } catch (e) { console.warn('[NST]', e); }
    return oT.apply(this, arguments); }; }
  if (typeof ndReadyHTML === 'function') { var oP = ndReadyHTML; ndReadyHTML = function () {
    var h = oP.apply(this, arguments);
    try { if (!_nd.view && nxFillIds().length) { var g = nstGapsCardHTML(), i = h.indexOf('<div class="one-seg'); if (g) h = i > 0 ? h.slice(0, i) + g + h.slice(i) : h.replace(/<\/div>$/, g + '</div>'); } } catch (e) { console.warn('[NST]', e); }
    return h; }; }
  if (typeof ndRender === 'function') { var oR = ndRender; ndRender = function () {
    var app = document.getElementById('nf-dept-app');
    if (app && _nd && _nd.screen === 'gaps' && !_nd.card) { try { app.innerHTML = nstGapsHTML(); ndQBadge(); return; } catch (e) { console.warn('[NST]', e); _nd.screen = null; } }
    var r = oR.apply(this, arguments);
    try { if (_nd && _nd.tab === 'me' && !_nd.view && !_nd.card && !_nd.screen) { var x = app && app.querySelector('.nx'); if (x) { x.classList.add('nst-me'); x.querySelectorAll('.nx-mi[onclick="nxOpenFirstCheck()"], .nx-mi[onclick="ndLeadOpen()"]').forEach(function (el) { el.remove(); }); ['.pm-host', '.pm-one', '#np-me'].forEach(function (s) { x.querySelectorAll(s).forEach(function (el) { x.appendChild(el); }); }); } } } catch (e) {}
    return r; }; }
})();
