// ══════════════════════════════════════════════════════════════
// QUALITY CHAMPION WITH SEVERAL FACILITIES (30 Nov 2026, HealSol: canvas N1–N4, M2, M3 approved)
//  • Today (N1) is short: one hero ("to check this week" + Start checking) and one "Next up" line per facility.
//  • A Facilities tab (N2) lists every allotted facility with its stage; a tap opens its details (N3/N4) with the
//    tabs To do · Checks · Readiness · History. "To do" follows the stage: before Day 1 (plan the first session),
//    baseline (D1–D7 review, daily sessions), fixes (people to check, Start checking, weekly session), end-line.
//  • Start checking (M2) goes facility by facility, with the facility's name on top. Sessions (M3): one plan per facility.
//  • The menu: Today · Facilities · Sessions · Live sessions.
// ══════════════════════════════════════════════════════════════
var _rqm = { filter: 'all', tab: 'todo' };
function rqmFacs() {
  var F = (typeof _scq !== 'undefined' && _scq.facs) || {};
  return Object.keys(F).filter(function (c) { return (typeof scqChampionCan !== 'function' || scqChampionCan(c)) && /^nqas_12[AB]$/.test((F[c] || {}).progId || 'nqas_12A'); })
    .map(function (code) { var f = F[code], P = (_scq.prog || {})[code] || {}, d = rqDay(f), st = rqmStage(f, d); return { code: code, f: f, P: P, day: d, st: st }; })
    .sort(function (a, b) { var o = { fix: 0, end: 1, base: 2, start: 3 }; return (o[a.st] - o[b.st]) || String(a.f.name || a.code).localeCompare(String(b.f.name || b.code)); });
}
function rqmStage(f, d) { if (!f || !f.startDate || d == null || d < 1) return 'start'; if (!f.blDoneOn) return 'base'; if (d >= 50) return 'end'; return 'fix'; }
function rqmShort(f, code) { return String((f && f.name) || code).replace(/^Demo\s+/, '').replace(/^(AAM-SC|AAM SC|SC|Sub[- ]Centre)\s+/i, ''); }
function rqmBlCtx(x) { return { code: x.code, fac: x.f, progId: x.f.progId || 'nqas_12A', roster: x.f.staff || {}, progress: x.P }; }
function rqmBl(x) { try { var S = nfBlSummary(rqmBlCtx(x)); var next = S.days.indexOf('todo'); return { S: S, todo: S.n.todo, next: next, txt: nfBlNoteText(S).t }; } catch (e) { return { S: null, todo: 0, next: -1, txt: '' }; } }
function rqmInfo(x) {
  var s = rqNextSession(x.code), o = { x: x, s: s, todo: 0, line: '', sub: '', chip: '', col: '#1E6B5E', items: null, bl: null };
  if (x.st === 'fix' || x.st === 'end') { var I = rqChampItems(x.code, x.f, x.P); o.items = I; o.todo = I.check.length + I.sample.length; o.ag = rqAgree(x.P, x.f.staff);
    o.line = o.todo ? rqT(I.check.length + ' CHO fixes' + (I.sample.length ? ' + ' + I.sample.length + ' picked' : ''), I.check.length + ' CHO सुधार' + (I.sample.length ? ' + ' + I.sample.length + ' चुने' : '')) : rqT('Nothing waiting', 'कुछ बाकी नहीं');
    o.chip = rqT('Day ' + Math.min(x.day, 60) + ' / 60', 'दिन ' + Math.min(x.day, 60) + ' / 60'); o.col = '#B4610B'; o.stage = x.st === 'end' ? rqT('End-line', 'एंड-लाइन') : rqT('Fixes', 'सुधार'); }
  else if (x.st === 'base') { var B = rqmBl(x); o.bl = B; o.todo = B.todo; o.line = B.next >= 0 ? rqT('Review Day ' + (B.next + 1), 'दिन ' + (B.next + 1) + ' की समीक्षा') : rqT('No day to review now', 'अभी समीक्षा नहीं'); o.chip = rqT('Day ' + x.day + ' / 60', 'दिन ' + x.day + ' / 60'); o.stage = rqT('Baseline', 'बेसलाइन'); }
  else { o.line = s ? rqT('First session planned', 'पहला सत्र तय') : rqT('Plan the first session', 'पहला सत्र तय करें'); o.chip = x.f.startDate ? rqT('starts ' + rqDate(x.f.startDate + 'T06:00:00Z'), rqDate(x.f.startDate + 'T06:00:00Z') + ' से') : rqT('no start date', 'तारीख नहीं'); o.col = '#6B7D79'; o.stage = rqT('Before Day 1', 'दिन 1 से पहले'); }
  var ph = rqSessPhase(s); o.sub = s ? (rqT('Session ', 'सत्र ') + scFmtDateTime(s.startAt) + ' · ' + (ph === 'proposed' ? rqT('waiting for approval', 'मंज़ूरी बाकी') : ph === 'live' ? rqT('live now', 'अभी लाइव') : rqT('approved', 'मंज़ूर'))) : (x.st === 'start' ? rqT('Nothing to check yet', 'अभी जाँच नहीं') : rqT('No session planned', 'सत्र तय नहीं'));
  return o;
}

// ── N1 · Today ──
function rqmTodayHTML() {
  var L = rqmFacs().map(rqmInfo), me = (_scq.me || {}), tot = 0, nf = 0, all = [];
  L.forEach(function (o) { if (o.todo) { tot += o.todo; nf++; } if (o.items) all = all.concat(o.items.check, o.items.sample); });
  var agN = 0, agOk = 0, agF = []; L.forEach(function (o) { if (o.ag && o.ag.n) { agN += o.ag.n; agOk += o.ag.ok; agF.push(rqmShort(o.x.f, o.x.code)); } });
  var h = '<div class="rq-hdr"><span><small>' + rqE(rqT('Quality Champion · ' + L.length + ' facilit' + (L.length === 1 ? 'y' : 'ies'), 'क्वालिटी चैंपियन · ' + L.length + ' केंद्र')) + '</small><b>' + rqE(rqT('Namaste, ', 'नमस्ते, ') + String(me.name || '').split(' ')[0]) + '</b></span></div>';
  h += '<div class="rq-hero"><small>' + rqE(rqT('TO CHECK THIS WEEK', 'इस सप्ताह जाँचना')) + '</small><b>' + tot + ' <span>' + rqE(tot ? rqT('across ' + nf + ' facilit' + (nf === 1 ? 'y' : 'ies'), nf + ' केंद्रों में') : rqT('nothing waiting', 'कुछ बाकी नहीं')) + '</span></b>'
    + (tot ? '<button type="button" onclick="rqmStartAll()">' + rqE(rqT('Start checking', 'जाँच शुरू करें')) + '</button>' : '') + '</div>';
  h += '<div class="rq-sec"><b>' + rqE(rqT('Next up', 'आगे')) + '</b><small>' + rqE(rqT('one per facility', 'हर केंद्र का एक')) + '</small></div>';
  h += '<div class="rq-card rq-pl">' + L.map(function (o) { return '<button type="button" class="rq-x2" onclick="rqmOpen(\'' + rqJ(o.x.code) + '\')"><span><small class="rq-nu">' + rqE(rqmShort(o.x.f, o.x.code) + ' · ' + o.stage + ' · ' + o.chip) + '</small><b>' + rqE(o.line) + '</b><small>' + rqE(o.sub) + '</small></span><em style="color:' + o.col + '">' + (o.todo || '—') + '</em>' + rqIc('chevron-right', '#9AA8A5') + '</button>'; }).join('') + '</div>';
  h += rqmSessTodayHTML();
  // My impact (the Champion's level and stars) — kept from the old Overview
  try { var mk = typeof nfImpMyKey === 'function' ? nfImpMyKey() : null; if (mk) { var rec = _nfImp.key === mk.key ? _nfImp.rec : null; h += '<div id="nfi-rq">' + nfImpCardHTML(rec, mk.who) + '</div>';
      if (!rec && !_nfImp.loading && !rqmTodayHTML._imp) { rqmTodayHTML._imp = 1; _nfImp.loading = true; Promise.all([nfImpCfg(), nfImpLoad(mk.key)]).then(function (a) { _nfImp.loading = false; var el = document.getElementById('nfi-rq'); if (el) el.innerHTML = nfImpCardHTML(a[1], mk.who); }).catch(function () { _nfImp.loading = false; }); } } } catch (e) {}
  if (agN) h += '<div class="rq-card rq-row">' + rqIc('shield-check', Math.round(agOk * 100 / agN) >= RQ.agreeMin ? '#1F7A4A' : '#B4610B', 22) + '<span><b>' + rqE(rqT('You agree with the CHOs’ checks: ' + Math.round(agOk * 100 / agN) + '%', 'आप CHO की जाँच से ' + Math.round(agOk * 100 / agN) + '% सहमत')) + '</b><small>' + rqE(rqT(agOk + ' of ' + agN + ' sampled staff fixes · ' + agF.join(', '), agN + ' में से ' + agOk)) + '</small></span></div>';
  return h;
}
function rqmStartAll(code) {
  var L = rqmFacs().filter(function (x) { return !code || x.code === code; }).map(rqmInfo), Q = [];
  L.forEach(function (o) { if (o.items) Q = Q.concat(o.items.check, o.items.sample); });
  if (Q.length) { rqStart(Q); return; }
  var b = L.filter(function (o) { return o.bl && o.bl.next >= 0; })[0]; if (b) { nfBlStart(b.x.code, b.bl.next); return; }
  showToast(rqT('Nothing to check right now.', 'अभी कुछ जाँचना नहीं।'), 'ok');
}

// planned review sessions (every facility) and live sessions, on Today
function rqmSessTodayHTML() {
  var rows = [], now = Date.now();
  try { scqVisibleSessions().filter(function (s) { return ['proposed', 'upcoming', 'live'].indexOf(scqPhase(s)) >= 0; }).sort(function (a, b) { return String(a.startAt).localeCompare(String(b.startAt)); }).slice(0, 4).forEach(function (s) {
    var f = (_scq.facs || {})[s.code] || {}, ph = scqPhase(s), live = ph === 'live';
    rows.push({ at: String(s.startAt || ''), h: '<button type="button" class="rq-x2" onclick="' + (live ? "scqJoin('" + rqJ(s.id) + "')" : "nfChampView('sessions')") + '"><span class="rq-xi" style="background:#1E6B5E1A">' + rqIc('presentation', '#1E6B5E', 19) + '</span><span><small class="rq-nu">' + rqE(rqT('Review session · ', 'समीक्षा सत्र · ') + rqmShort(f, s.code)) + '</small><b>' + rqE(scFmtDateTime(s.startAt)) + '</b><small>' + rqE((parseInt(s.durationMin, 10) || 30) + ' min') + '</small></span>' + (live ? '<em class="rq-st g">' + rqE(rqT('Join', 'जुड़ें')) + '</em>' : rqSessChip(s)) + '</button>' }); }); } catch (e) {}
  try { if (typeof scLiveSorted === 'function' && typeof _scLive !== 'undefined') scLiveSorted(scLiveAudience()).filter(function (x) { return scLiveStatus(x) !== 'ended'; }).slice(0, 3).forEach(function (x) {
    var live = scLiveStatus(x) === 'live';
    rows.push({ at: new Date(x.startAt).toISOString(), h: '<button type="button" class="rq-x2" onclick="' + (live ? "scJoinLive('" + rqJ(x.id) + "')" : 'scOpenLiveSessions()') + '"><span class="rq-xi" style="background:#5B3FA01A">' + rqIc('broadcast', '#5B3FA0', 19) + '</span><span><small class="rq-nu">' + rqE(rqT('Live session', 'लाइव सत्र')) + '</small><b>' + rqE(x.title || '') + '</b><small>' + rqE(scFmtDateTime(x.startAt)) + '</small></span>' + (live ? '<em class="rq-st g">' + rqE(rqT('Join', 'जुड़ें')) + '</em>' : rqIc('chevron-right', '#9AA8A5')) + '</button>' }); }); } catch (e) {}
  if (!rqmSessTodayHTML._load && typeof scLoadLive === 'function') { rqmSessTodayHTML._load = 1; scLoadLive().then(function () { try { if (appMode === 'sc-champion') nfRenderChampOverview(); } catch (e) {} }); }
  return '<div class="rq-sec"><b>' + rqE(rqT('Sessions', 'सत्र')) + '</b><button type="button" class="rq-link" onclick="nfChampView(\'sessions\')">' + rqE(rqT('All sessions', 'सभी सत्र')) + '</button></div>'
    + '<div class="rq-card rq-pl">' + (rows.sort(function (a, b) { return a.at.localeCompare(b.at); }).map(function (r) { return r.h; }).join('') || '<small class="rq-p" style="padding:10px 0">' + rqE(rqT('No session planned. Plan one from a facility, or on the Sessions tab.', 'कोई सत्र तय नहीं।')) + '</small>') + '</div>';
}

// ── N2 · Facilities tab ──
function rqmFacilitiesHTML() {
  var L = rqmFacs().map(rqmInfo), n = { all: L.length, fix: 0, base: 0, start: 0 }; L.forEach(function (o) { var k = o.x.st === 'end' ? 'fix' : o.x.st; n[k]++; });
  var flt = _rqm.filter, show = L.filter(function (o) { var k = o.x.st === 'end' ? 'fix' : o.x.st; return flt === 'all' || k === flt; });
  var chip = function (k, l) { return n[k] || k === 'all' ? '<button type="button" class="' + (flt === k ? 'on' : '') + '" onclick="_rqm.filter=\'' + k + '\';rqmPaintFacilities()">' + rqE(l + ' ' + n[k]) + '</button>' : ''; };
  return '<div class="rq-hdr"><span><b>' + rqE(rqT('Facilities', 'केंद्र')) + '</b><small>' + rqE(rqT(L.length + ' allotted to you · tap one for its details', L.length + ' आपको दिए गए · विवरण के लिए टैप करें')) + '</small></span></div>'
    + '<div class="rq-chips">' + chip('all', rqT('All', 'सभी')) + chip('fix', rqT('Fixes', 'सुधार')) + chip('base', rqT('Baseline', 'बेसलाइन')) + chip('start', rqT('Starting', 'शुरू होने वाले')) + '</div>'
    + show.map(function (o) { var x = o.x, A = null; if (x.st === 'fix' || x.st === 'end') { try { A = scFacilityReadiness(x.f.progId, x.P, x.f.staff || {}); } catch (e) {} }
      var pct = A && A.coverage && A.coverage.assessed ? A.pct : null, base = A && A.baseline && A.baseline.assessed ? A.baseline.pct : null, c = (x.st === 'fix' || x.st === 'end') ? rqOnTrack(x.code, x.f, x.P) : null;
      var note = [c && c.state && c.state !== 'notstarted' ? [({ ontrack: rqT('On track', 'सही राह पर'), slipping: rqT('Slipping', 'पिछड़ रहा'), behind: rqT('Behind', 'पीछे') }[c.state] || ''), c.pct != null ? c.pct + '% ' + rqT('on time', 'समय पर') : ''].filter(Boolean).join(' · ') : '', o.bl ? o.bl.txt.replace(/^Baseline review in progress — /, '') : '', x.st === 'start' ? rqT(Object.keys(x.f.staff || {}).length + ' staff added', Object.keys(x.f.staff || {}).length + ' स्टाफ़') : '', o.sub].filter(Boolean).join(' · ');
      return '<button type="button" class="rq-card rq-fcard" onclick="rqmOpen(\'' + rqJ(x.code) + '\')"><div class="rq-fc1"><span><b>' + rqE(x.f.name || x.code) + '</b><small>' + rqE(x.code + ' · ' + o.stage) + '</small></span><em class="rq-st" style="background:' + o.col + '1A;color:' + o.col + '">' + rqE(o.chip) + '</em></div>'
        + '<div class="rq-fc2"><span>' + rqE(rqT('Readiness ', 'तैयारी ')) + '<b>' + (pct == null ? '—' : pct + '%') + '</b>' + (base != null ? rqE(' · ' + rqT('baseline ', 'बेसलाइन ') + base + '%') : '') + '</span><b class="' + (o.todo ? 'a' : '') + '">' + rqE((o.todo || '—') + rqT(' to do', ' बाकी')) + '</b></div>'
        + (pct != null ? '<span class="rq-bar"><i style="width:' + pct + '%;background:' + (pct >= 70 ? '#1F7A4A' : '#E9963A') + '"></i></span>' : '')
        + '<div class="rq-fc3"><small>' + rqE(note) + '</small>' + rqIc('chevron-right', '#9AA8A5') + '</div></button>'; }).join('');
}
// below the list: average readiness, most improved and standards across facilities (kept from the old Overview)
function rqmFacExtrasHTML() {
  try { var rows = nfChampRows(); if (!rows.length) return '';
    var wd = rows.filter(function (r) { return r.agg.coverage && r.agg.coverage.assessed; }), avg = wd.length ? Math.round(wd.reduce(function (s, r) { return s + r.agg.pct; }, 0) / wd.length) : null, meets = wd.filter(function (r) { return r.agg.nqas && r.agg.nqas.meets; }).length;
    return '<div class="rq-card rq-row">' + rqIc('chart-bar', '#1E6B5E', 22) + '<span><b>' + rqE(rqT('Average readiness ' + (avg == null ? '—' : avg + '%'), 'औसत तैयारी ' + (avg == null ? '—' : avg + '%'))) + '</b><small>' + rqE(rqT(meets + ' of ' + rows.length + ' facilities meet the NQAS criteria', rows.length + ' में से ' + meets + ' केंद्र NQAS मानदंड पर')) + '</small></span></div>'
      + '<div class="rq-card nfo-card nfo-q"><div class="nfo-ch"><b>' + rqIc('trending-up', '#5B3FA0') + ' ' + rqE(rqT('Most improved since baseline', 'बेसलाइन से सबसे ज़्यादा सुधार')) + '</b></div>' + nfImprovedHTML(rows) + '</div>'
      + '<div class="rq-card nfo-card"><div class="nfo-ch"><b>' + rqE(rqT('Standards across facilities', 'केंद्रों में मानक')) + '</b><span>' + rqE(rqT('green ≥70% · amber at minimum · red below minimum', 'हरा ≥70% · पीला न्यूनतम · लाल न्यूनतम से कम')) + '</span></div>' + nfHeatHTML(rows) + '</div>'; } catch (e) { return ''; }
}
function rqmPaintFacilities() {
  var host = document.querySelector('#scq-app .scq-main'); if (!host) return; var d = document.getElementById('rq-cfac');
  if (!d) { d = document.createElement('div'); d.id = 'rq-cfac'; d.dataset.nfv = 'facilities'; d.className = 'rq-wrap'; host.insertBefore(d, host.firstChild); }
  d.innerHTML = rqmFacilitiesHTML() + rqmFacExtrasHTML();
}

// ── N3 / N4 · facility details ──
function rqmOpen(code, tab) { _rqm.code = code; _rqm.tab = tab || 'todo'; rqmPaintDetail(); }
function rqmPaintDetail() {
  var x = rqmFacs().filter(function (y) { return y.code === _rqm.code; })[0]; if (!x) return; var o = rqmInfo(x), f = x.f;
  var ov = document.getElementById('rq-fac'); if (!ov) { ov = document.createElement('div'); ov.className = 'rq-ov rq-hist'; ov.id = 'rq-fac'; document.body.appendChild(ov); }
  var tabs = [['todo', rqT('To do', 'करना है')], ['checks', rqT('Checks', 'जाँच')], ['ready', rqT('Readiness', 'तैयारी')], ['hist', rqT('History', 'इतिहास')]];
  var hero = '';
  if (x.st === 'fix' || x.st === 'end') { var A = null; try { A = scFacilityReadiness(f.progId, x.P, f.staff || {}); } catch (e) {} var pct = A ? A.pct : null, base = A && A.baseline && A.baseline.assessed ? A.baseline.pct : null, ag = o.ag || {};
    hero = '<div class="rq-fhero rq-mini"><div class="rq-fh2"><span><b class="o">' + (base == null ? '—' : base + '%') + '</b>' + rqE(rqT('Baseline', 'बेसलाइन')) + '</span><span><b>' + (base == null || pct == null ? '—' : (pct - base >= 0 ? '+' : '') + (pct - base)) + '</b>' + rqE(rqT('Growth', 'बढ़त')) + '</span><span><b>' + (ag.pct == null ? '—' : ag.pct + '%') + '</b>' + rqE(rqT('checks agree', 'जाँच सहमति')) + '</span></div><span class="rq-ring" style="--deg:' + Math.round(3.6 * (pct || 0)) + 'deg"><b>' + (pct == null ? '—' : pct + '%') + '</b><small>' + rqE(rqT('Readiness', 'तैयारी')) + '</small></span></div>'; }
  var body = '';
  if (_rqm.tab === 'todo') body = rqmTodoHTML(x, o);
  else if (_rqm.tab === 'checks') body = (x.st === 'fix' || x.st === 'end') ? rqFacPageHTML(x.code, f, x.P, 'checks') + '<div class="rq-card rq-menu">' + '<button type="button" class="rq-mrow" onclick="rqEndOpen(\'' + rqJ(x.code) + '\')">' + rqIc('certificate', '#1E6B5E', 20) + '<span><b>' + rqE(rqT('End-line check', 'एंड-लाइन जाँच')) + '</b><small>' + rqE(rqT('Day 58 · a sample, not every line', 'दिन 58 · नमूना')) + '</small></span>' + rqIc('chevron-right', '#9AA8A5') + '</button><button type="button" class="rq-mrow" onclick="rqEscRaise(\'' + rqJ(x.code) + '\',\'\')">' + rqIc('box', '#1E6B5E', 20) + '<span><b>' + rqE(rqT('Raise an escalation', 'एस्केलेशन उठाएँ')) + '</b><small>' + rqE(rqT('Supplies, staff posts, buildings', 'आपूर्ति, पद, भवन')) + '</small></span>' + rqIc('chevron-right', '#9AA8A5') + '</button></div>'
    : '<div class="rq-card"><small class="rq-p">' + rqE(x.st === 'base' ? rqT('Fix checks start on Day 8, after the baseline. Until then you review the baseline days on the To do tab.', 'सुधार की जाँच दिन 8 से शुरू होती है।') : rqT('Nothing to check before Day 1.', 'दिन 1 से पहले कुछ जाँचना नहीं।')) + '</small></div>';
  else if (_rqm.tab === 'ready') body = '<div id="rq-fins"></div>';
  else body = x.st === 'start' ? '<div class="rq-card"><small class="rq-p">' + rqE(rqT('The history starts with the baseline on Day 1.', 'इतिहास दिन 1 की बेसलाइन से शुरू होता है।')) + '</small></div>' : rqmCpListHTML(x.code);
  ov.innerHTML = '<div class="rq-page"><div class="rq-top"><button type="button" class="rq-x" onclick="document.getElementById(\'rq-fac\').remove()" aria-label="Close">' + rqIc('arrow-left') + '</button><span><small>' + rqE(o.stage + ' · ' + (x.st === 'start' ? o.chip : rqT('Day ' + Math.min(x.day, 60) + ' of 60', 'दिन ' + Math.min(x.day, 60) + ' / 60')) + ' · ' + rqT('view only', 'केवल देखें')) + '</small><b>' + rqE(f.name || x.code) + '</b></span></div>'
    + hero + '<div class="rq-tabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" class="' + (_rqm.tab === t[0] ? 'on' : '') + '" onclick="_rqm.tab=\'' + t[0] + '\';rqmPaintDetail()">' + rqE(t[1]) + '</button>'; }).join('') + '</div>' + body + '</div>';
  if (_rqm.tab === 'ready') { try { scMountInsights('rq-fins', { code: x.code, fac: f, staff: f.staff || {}, progress: x.P }); } catch (e) {} }
}
function rqmTodoHTML(x, o) {
  var h = '';
  if (x.st === 'fix' || x.st === 'end') {
    var F = { code: x.code, check: o.items.check, sample: o.items.sample }, pr = rqPersonRows(F);
    h += pr ? '<div class="rq-card rq-pl">' + pr + '</div><button type="button" class="rq-btn" onclick="document.getElementById(\'rq-fac\').remove();rqmStartAll(\'' + rqJ(x.code) + '\')">' + rqE(rqT('Start checking ' + rqmShort(x.f, x.code), rqmShort(x.f, x.code) + ' की जाँच शुरू करें')) + '</button>' : '<div class="rq-card"><small class="rq-p">' + rqE(rqT('Nothing waiting for your check. The CHO’s fixes appear here when they are done.', 'अभी कुछ बाकी नहीं।')) + '</small></div>';
    h += rqSessRowHTML({ code: x.code, check: o.items.check, sample: o.items.sample }, o.s, rqWeak({ f: x.f, P: x.P }));
    if (x.st === 'end') h += '<button type="button" class="rq-card rq-row" onclick="rqEndOpen(\'' + rqJ(x.code) + '\')">' + rqIc('certificate', '#1E6B5E', 22) + '<span><b>' + rqE(rqT('End-line check · Day 58', 'एंड-लाइन जाँच · दिन 58')) + '</b><small>' + rqE(rqT('A sample of 20 lines, not every line', '20 पंक्तियों का नमूना')) + '</small></span>' + rqIc('chevron-right', '#9AA8A5') + '</button>';
  } else if (x.st === 'base') {
    var B = o.bl, ctx = rqmBlCtx(x);
    h += '<div class="rq-card"><span class="rq-k2">' + rqE(rqT('BASELINE REVIEW · DAYS 1–7', 'बेसलाइन समीक्षा · दिन 1–7')) + '</span><small class="rq-p">' + rqE(B.txt + '. ' + rqT('Days not reviewed by Day ' + NF_BL.autoDay + ' are accepted as scored.', 'दिन ' + NF_BL.autoDay + ' तक बिना समीक्षा के दिन स्वीकार हो जाते हैं।')) + '</small>' + nfBlDaysHTML(ctx, "document.getElementById('rq-fac').remove();nfBlStart('" + rqJ(x.code) + "',%D)") + '</div>';
    if (B.next >= 0) h += '<button type="button" class="rq-btn" onclick="document.getElementById(\'rq-fac\').remove();nfBlStart(\'' + rqJ(x.code) + '\',' + B.next + ')">' + rqE(rqT('Review Day ' + (B.next + 1), 'दिन ' + (B.next + 1) + ' की समीक्षा')) + '</button>';
    var ss = []; try { ss = scqVisibleSessions().filter(function (s) { return s.code === x.code && ['proposed', 'upcoming', 'live'].indexOf(scqPhase(s)) >= 0; }); } catch (e) {}
    var nA = ss.filter(function (s) { return scqPhase(s) !== 'proposed'; }).length, nP = ss.length - nA;
    h += '<button type="button" class="rq-card rq-row" onclick="' + (ss.length ? "document.getElementById('rq-fac').remove();nfChampView('sessions')" : "nfBlPlanSessions('" + rqJ(x.code) + "')") + '">' + rqIc('calendar-plus', '#1E6B5E', 22) + '<span><b>' + rqE(rqT('Daily sessions · Days 2–8', 'दैनिक सत्र · दिन 2–8')) + '</b><small>' + rqE(ss.length ? rqT(nA + ' approved · ' + nP + ' waiting for the Supervisor’s approval', nA + ' मंज़ूर · ' + nP + ' बाकी') : rqT('Not planned yet — plan all in one go', 'अभी तय नहीं — एक बार में तय करें')) + '</small></span>' + rqIc('chevron-right', '#9AA8A5') + '</button>';
  } else {
    var st = Object.keys(x.f.staff || {}).filter(function (m) { return !(x.f.staff[m] || {}).disabled; }).length;
    h += '<div class="rq-card rq-row">' + rqIc('calendar-event', '#1E6B5E', 22) + '<span><b>' + rqE(x.f.startDate ? rqT('Day 1 on ', 'दिन 1: ') + rqDate(x.f.startDate + 'T06:00:00Z') : rqT('Day 1 not chosen yet', 'दिन 1 अभी तय नहीं')) + '</b><small>' + rqE(rqT(st + ' staff added · the in-charge is setting up · nothing to check yet', st + ' स्टाफ़ · प्रभारी तैयारी कर रहे हैं')) + '</small></span></div>';
    h += o.s ? rqSessRowHTML({ code: x.code, check: [], sample: [] }, o.s, []) : '<button type="button" class="rq-card rq-row" onclick="rqPlanSession(\'' + rqJ(x.code) + '\')">' + rqIc('calendar-plus', '#1E6B5E', 22) + '<span><b>' + rqE(rqT('Plan the first session', 'पहला सत्र तय करें')) + '</b><small>' + rqE(rqT('Day 2 is a good time — it reviews the team’s first cards · your Supervisor approves it', 'दिन 2 अच्छा है · सुपरवाइज़र मंज़ूर करेंगे')) + '</small></span>' + rqIc('chevron-right', '#9AA8A5') + '</button>';
  }
  return h;
}
function rqmCpListHTML(code) {
  var ctx = rqFindCtx(code); if (!ctx) return ''; var rows = [];
  for (var di = 7; di <= 48; di++) { var day = scImplDay(ctx.progId, di); if (!day) continue; day.cps.forEach(function (cp) { var L = imfLines(ctx, cp), S = L.S, open = S.filter(function (s) { var n = L.st[s.id].now; return n === null || n < 0.9999; }).length, was = S.filter(function (s) { var b = L.st[s.id].base; return b !== null && b < 0.9999; }).length; if (!was && !open) return; rows.push({ cp: cp, open: open }); }); }
  if (!rows.length) return '<div class="rq-card"><small class="rq-p">' + rqE(rqT('No gaps from the baseline yet.', 'बेसलाइन से अभी कोई कमी नहीं।')) + '</small></div>';
  return '<small class="rq-hint">' + rqE(rqT(rows.length + ' checkpoints had a gap at the baseline. Tap one to see what was, what is fixed and what remains.', rows.length + ' चेकपॉइंट में कमी थी।')) + '</small><div class="rq-card">' + rows.map(function (r) { return '<button type="button" class="rq-cpr" onclick="rqHistOpen(\'' + rqJ(code) + '\',\'' + rqJ(r.cp.id) + '\')"><span><small>' + rqE(r.cp.id) + '</small><b>' + rqE(imfTitle(r.cp)) + '</b></span><em class="' + (r.open ? 'a' : 'g') + '">' + rqE(r.open ? rqT(r.open + ' open', r.open + ' बाकी') : rqT('all met', 'सब पूरा')) + '</em>' + rqIc('chevron-right', '#9AA8A5') + '</button>'; }).join('') + '</div>';
}

// ── M3 · Sessions: one plan per facility, whatever the stage ──
function rqmSessionsHTML() {
  var L = rqmFacs().map(rqmInfo), out = '<div class="rq-hdr"><span><b>' + rqE(rqT('Sessions', 'सत्र')) + '</b><small>' + rqE(rqT('One plan per facility. You pick the time; the Supervisor approves it.', 'हर केंद्र की एक योजना। समय आप चुनें; सुपरवाइज़र मंज़ूर करें।')) + '</small></span></div>';
  var agenda = rqSessionAgendaHTML();   // the facilities with fixes (weekly session with the agenda)
  L.forEach(function (o) { var x = o.x;
    if (x.st === 'fix' || x.st === 'end') return;
    var s = o.s, ph = rqSessPhase(s);
    out += '<div class="rq-agenda"><div class="rq-top"><span><small>' + rqE(s ? scFmtDateTime(s.startAt) + ' · ' + (parseInt(s.durationMin, 10) || 30) + ' min' : rqT('not planned yet', 'अभी तय नहीं')) + '</small><b>' + rqE(rqmShort(x.f, x.code) + ' · ' + (x.st === 'base' ? rqT('daily baseline review', 'दैनिक बेसलाइन समीक्षा') : rqT('first session', 'पहला सत्र'))) + '</b></span>' + (s ? rqSessChip(s) : '<em class="rq-st">' + rqE(rqT('Plan it', 'तय करें')) + '</em>') + '</div>';
    if (x.st === 'base') out += '<div class="rq-card"><div class="rq-ag">' + rqIc('clipboard-check', '#1E6B5E', 20) + '<span><b>' + rqE(o.bl.next >= 0 ? rqT('Day ' + (o.bl.next + 1) + ' cards', 'दिन ' + (o.bl.next + 1) + ' के कार्ड') : rqT('No day waiting', 'कोई दिन बाकी नहीं')) + '</b><small>' + rqE(rqT('Checkpoints marked “Met” — staff show them on camera', '“पूरा” वाले चेकपॉइंट — कैमरे पर दिखाएँ')) + '</small></span><em>' + (o.bl.next >= 0 ? 'D' + (o.bl.next + 1) : '—') + '</em></div></div>'
      + (o.bl.next >= 0 ? '<button type="button" class="rq-btn" onclick="nfBlStart(\'' + rqJ(x.code) + '\',' + o.bl.next + ')">' + rqE(rqT('Start the review', 'समीक्षा शुरू करें')) + '</button>' : '')
      + (s ? '' : '<button type="button" class="rq-btn ghost" onclick="nfBlPlanSessions(\'' + rqJ(x.code) + '\')">' + rqE(rqT('Plan daily sessions (Days 2–8)', 'दैनिक सत्र तय करें (दिन 2–8)')) + '</button>');
    else out += '<div class="rq-card"><small class="rq-p">' + rqE(x.f.startDate ? rqT('Day 1 is ' + rqDate(x.f.startDate + 'T06:00:00Z') + '. Plan the first daily review for Day 2, so the team’s first cards are seen.', 'दिन 1: ' + rqDate(x.f.startDate + 'T06:00:00Z') + '। पहली समीक्षा दिन 2 को रखें।') : rqT('The in-charge has not chosen Day 1 yet.', 'प्रभारी ने अभी दिन 1 नहीं चुना।')) + '</small></div>'
      + (s ? '' : '<button type="button" class="rq-btn" onclick="rqPlanSession(\'' + rqJ(x.code) + '\')">' + rqE(rqT('Plan the first session', 'पहला सत्र तय करें')) + '</button>');
    out += '</div>'; });
  return out + agenda.replace(/<div class="rq-agenda"><div class="rq-top"><span><small>/g, '<div class="rq-agenda"><div class="rq-top"><span><small>');
}

// ── wiring ──
(function () {
  // Today: short
  if (typeof nfRenderChampOverview === 'function') { var co = nfRenderChampOverview; nfRenderChampOverview = function () { var r = co.apply(this, arguments);
    try { var ov = document.getElementById('nf-cov'); if (ov && rqmFacs().length) { ov.innerHTML = '<div class="rq-wrap">' + rqmTodayHTML() + '</div>'; document.body.classList.add('rq-champ', 'rq-multi'); rqmPaintFacilities(); rqmNav(); } } catch (e) { console.warn('[RQM] today', e); } return r; }; }
  if (typeof scqOpenReview === 'function') { var orv = scqOpenReview; scqOpenReview = function () { if (appMode === 'sc-champion' && rqmFacs().length) { rqmStartAll(); return; } return orv.apply(this, arguments); }; }
  if (typeof nfChampFacility === 'function') { var ocf = nfChampFacility; nfChampFacility = function (code) { if (appMode === 'sc-champion' && rqmFacs().some(function (x) { return x.code === code; })) { rqmOpen(code); return; } return ocf.apply(this, arguments); }; }
  if (typeof nfChampView === 'function') { var ocv = nfChampView; nfChampView = function (v) { var r = ocv.apply(this, arguments);
    try { if (appMode !== 'sc-champion' || !rqmFacs().length) return r;
      document.body.classList.toggle('nfv-facilities', v === 'facilities');
      if (v === 'facilities') rqmPaintFacilities();
      var ag = document.getElementById('rq-agenda'); if (v === 'sessions') { var host = document.querySelector('#scq-app .scq-main'); if (!ag && host) { ag = document.createElement('div'); ag.id = 'rq-agenda'; ag.className = 'rq-wrap'; host.insertBefore(ag, host.firstChild); } if (ag) ag.innerHTML = rqmSessionsHTML(); } else if (ag) ag.remove();
      rqmNav(v); } catch (e) { console.warn('[RQM] view', e); } return r; }; }
  // after a baseline review or a session plan, bring the screens up to date
  if (typeof scqChampionReload === 'function') { var rl = scqChampionReload; scqChampionReload = async function () { var r = await rl.apply(this, arguments); try { if (document.body.classList.contains('nfv-facilities')) rqmPaintFacilities(); if (document.getElementById('rq-fac')) rqmPaintDetail(); } catch (e) {} return r; }; }
})();
// the menu: Today · Facilities · Sessions · Live sessions (works for the phone bar and the laptop side menu)
function rqmNav(v) {
  var side = document.getElementById('nfs-cside'); if (!side) return; v = v || (typeof _nfOv !== 'undefined' && _nfOv.view) || 'overview';
  side.querySelectorAll('.nfs-nav button, nav button, button[data-v]').forEach(function (b) {
    var oc = b.getAttribute('onclick') || '';
    if (/scqOpenReview/.test(oc)) { b.setAttribute('onclick', "nfChampView('facilities')"); b.setAttribute('data-v', 'facilities'); var ic = b.querySelector('i.ti'); if (ic) ic.className = 'ti ti-building-hospital'; rfRelabel(b, { 'Review cards': rqT('Facilities', 'केंद्र'), 'Fixes to check': rqT('Facilities', 'केंद्र') }); var bd = b.querySelector('.badge,.nfs-badge,em'); if (bd) bd.remove(); }
    if (/nfChampView\('overview'\)/.test(oc)) rfRelabel(b, { 'Overview': rqT('Today', 'आज') });
    if (/nfChampView\('sessions'\)/.test(oc)) rfRelabel(b, { 'Peer review sessions': rqT('Sessions', 'सत्र') });
    if (/scOpenLiveSessions/.test(oc)) rfRelabel(b, { 'Live sessions': rqT('Live', 'लाइव') });
    b.classList.toggle('on', b.getAttribute('data-v') === v); });
}
