// ══════════════════════════════════════════════════════════════
// UPHC / PHC / CHC — SESSIONS ON TODAY (approved 1 Dec 2026, canvas G5–G6)
//   "Sessions this week" on the department Today (staff, leads, in-charge):
//   · the Quality Champion's review session for this facility (sc_review_sessions, read by code): when, who joins (the in-charge
//     and the department leads whose fixes are on the agenda), the approval status, Join when it is live (its meeting link);
//   · HealSol's live sessions for this facility type / package / role (sc_live_sessions; scLiveAudience knows the department app);
//   · the agenda: fixes marked done this week, by department.
//   The Champion plans the session with the same form as for a Sub-Centre (sc/champions.js scqEditSession accepts UPHC/PHC/CHC);
//   the Supervisor approves it as usual.
// ══════════════════════════════════════════════════════════════
var _nss = { at: 0, code: '', list: {}, liveAt: 0 };
function nssE(s) { return ndEsc(s == null ? '' : s); }
function nssWhen(iso) { try { var d = new Date(iso); if (isNaN(d)) return ''; var k = function (x) { return x.toDateString(); }, n = new Date(), tm = new Date(); tm.setDate(tm.getDate() + 1);
  var tx = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toLowerCase(), D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (ndlHi()) { tx = tx.replace(' am', ' सुबह').replace(' pm', ' शाम'); D = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि']; M = ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस']; }
  return k(d) === k(n) ? ndlT('Today, ', 'आज, ') + tx : k(d) === k(tm) ? ndlT('Tomorrow, ', 'कल, ') + tx : D[d.getDay()] + ' ' + d.getDate() + ' ' + M[d.getMonth()] + ' · ' + tx; } catch (e) { return ''; } }
function nssPhase(s) { var st = Date.parse(s.startAt || ''), dur = Math.max(5, parseInt(s.durationMin, 10) || 30) * 60e3, now = Date.now(); if (isNaN(st)) return 'upcoming'; if (now < st - 10 * 60e3) return 'upcoming'; if (now <= st + dur) return 'live'; return 'ended'; }
async function nssLoad(force) {
  if (!_nd || !_nd.code) return; var now = Date.now();
  if (force || _nss.code !== _nd.code || now - _nss.at > 5 * 60e3) {
    _nss.at = now; _nss.code = _nd.code;
    try { var snap = await db.ref('sc_review_sessions').orderByChild('code').equalTo(_nd.code).once('value'); _nss.list = snap.val() || {}; } catch (e) { _nss.list = {}; }
  }
  if (typeof scLoadLive === 'function' && (force || now - _nss.liveAt > 5 * 60e3)) { _nss.liveAt = now; try { await scLoadLive(); } catch (e) {} }
}
function nssReview() {   // the next review session (scheduled / submitted / approved), not ended
  return Object.keys(_nss.list).map(function (id) { return Object.assign({ id: id }, _nss.list[id]); })
    .filter(function (s) { return ['scheduled', 'submitted', 'returned', 'approved'].indexOf(s.status) >= 0 && nssPhase(s) !== 'ended'; })
    .sort(function (a, b) { return String(a.startAt).localeCompare(String(b.startAt)); })[0] || null;
}
function nssAgenda() {   // fixes marked done in the last 7 days (or since the session's from-day), by department
  var A = _nd.actions || {}, wk = Date.now() - 7 * 864e5, by = {}, n = 0;
  Object.keys(A).forEach(function (id) { var a = A[id], f = a.fixed || (a.prev || {}).fixed; if (!f || !f.at || Date.parse(f.at) < wk) return; by[a.dept] = (by[a.dept] || 0) + 1; n++; });
  return { n: n, by: by };
}
function nssJoin(id) { var s = _nss.list[id]; if (!s || !/^https?:\/\//.test(s.link || '')) { showToast(ndlT('The meeting link is not ready yet.', 'मीटिंग लिंक अभी तैयार नहीं है।'), 'err'); return; } if (nssPhase(s) !== 'live') { showToast(ndlT('You can join 10 minutes before it starts.', 'आप शुरू होने से 10 मिनट पहले जुड़ सकते हैं।'), 'err'); return; } window.open(s.link, '_blank', 'noopener'); }
function nssLiveDetails(id) {
  var s = (_scLive || {})[id]; if (!s) return; var ov = document.createElement('div'); ov.id = 'ncs-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = '<div class="ncs-sheet"><i class="ncs-grip"></i><b>' + nssE(s.title || ndlT('Live session', 'लाइव सत्र')) + '</b><span class="ncs-dim">HealSol Academy · ' + nssE(nssWhen(s.startAt)) + ' · ' + nssE((parseInt(s.durationMin, 10) || 60) + ndlT(' min', ' मिनट')) + '</span>'
    + (s.description ? '<span class="ncs-cl">' + nssE(s.description) + '</span>' : '') + '<span class="ncs-dim">' + ndlT('The Join button appears here 10 minutes before it starts.', 'शुरू होने से 10 मिनट पहले यहाँ "जुड़ें" बटन दिखेगा।') + '</span>'
    + (s.recordingUrl ? '<button type="button" class="ncs-close" onclick="window.open(\'' + nssE(s.recordingUrl) + '\',\'_blank\',\'noopener\')">' + ndlT('Watch the recording', 'रिकॉर्डिंग देखें') + '</button>' : '') + '<button type="button" class="ncs-close" onclick="document.getElementById(\'ncs-ov\').remove()">' + ndlT('Close', 'बंद करें') + '</button></div>';
  ov.addEventListener('mousedown', function (e) { if (e.target === ov) ov.remove(); }); document.body.appendChild(ov);
}
function nssCardHTML() {
  var rows = [], me = ndMob(), r = nssReview();
  if (r) {
    var lead = nxLeads(me).length > 0, ic = ndIsInCharge(me), ag = nssAgenda(), live = nssPhase(r) === 'live', ok = r.status === 'approved' || r.status === 'scheduled';
    var who = ic || lead ? ndlT('you', 'आप') + (ag.n ? ndlT(' and the leads with fixes', ' और जिन लीड के सुधार हैं') : '') : ndlT('the in-charge and the department leads', 'प्रभारी और विभाग लीड');
    var right = live && ok ? '<button type="button" class="nss-join" onclick="nssJoin(\'' + r.id + '\')">' + ndlT('Join', 'जुड़ें') + '</button>' : '<span class="nss-st ' + (ok ? 'g' : 'a') + '">' + (ok ? ndlT('Approved', 'स्वीकृत') : ndlT('Waiting for approval', 'स्वीकृति की प्रतीक्षा')) + '</span>';
    rows.push('<div class="nss-r"><span class="nst-ic">R</span><span><b>' + nssE(ndlT('Review session with ', 'समीक्षा सत्र: ') + (r.championName ? nxFirstName(r.championName) + ' ' : '') + ndlT('(Quality Champion)', '(क्वालिटी चैंपियन)')) + '</b><small>' + nssE(nssWhen(r.startAt) + ' · ' + (parseInt(r.durationMin, 10) || 30) + ndlT(' min · ', ' मिनट · ') + who + (ag.n ? ' · ' + ndlT(ag.n + ' fix' + (ag.n > 1 ? 'es' : '') + ' to show', ag.n + ' सुधार दिखाने हैं') : '')) + '</small>' + (r.note ? '<small class="nss-note">“' + nssE(r.note) + '”</small>' : '') + '</span>' + right + '</div>');
    if ((ic || lead) && ag.n) rows.push('<div class="nss-ag"><span class="nst-k">' + ndlT('AGENDA · FROM YOUR DEPARTMENTS', 'एजेंडा · आपके विभागों से') + '</span><span>' + nssE(Object.keys(ag.by).map(function (d) { return ndDeptDef(d).name + ' · ' + ag.by[d]; }).join(' · ')) + '</span><small>' + ndlT('The Champion looks at each fix with its lead on video and marks it Looks right or Doubtful.', 'चैंपियन हर सुधार को उसके लीड के साथ वीडियो पर देखते हैं और "ठीक लगता है" या "संदेह" चिह्नित करते हैं।') + '</small></div>');
  }
  try { if (typeof scLiveSorted === 'function' && typeof _scLive !== 'undefined') scLiveSorted(scLiveAudience()).filter(function (x) { return scLiveStatus(x) !== 'ended'; }).slice(0, 2).forEach(function (s) {
    var live = scLiveStatus(s) === 'live';
    rows.push('<div class="nss-r"><span class="nst-ic ' + (live ? 'g' : 'b') + '">●</span><span><b>' + nssE((live ? ndlT('Live now: ', 'अभी लाइव: ') : ndlT('Live: ', 'लाइव: ')) + (s.title || '')) + '</b><small>' + nssE('HealSol Academy · ' + (live ? ndlT('started ', 'शुरू हुआ ') + nssWhen(s.startAt).replace(/^(Today|आज), /, '') : nssWhen(s.startAt))) + '</small></span>'
      + (live ? '<button type="button" class="nss-join" onclick="scJoinLive(\'' + s.id + '\')">' + ndlT('Join', 'जुड़ें') + '</button>' : '<button type="button" class="nss-det" onclick="nssLiveDetails(\'' + s.id + '\')">' + ndlT('Details', 'विवरण') + '</button>') + '</div>'); }); } catch (e) {}
  if (!rows.length) return '';
  return '<div class="nx-card nst-card nss"><span class="nst-k">' + ndlT('SESSIONS THIS WEEK', 'इस हफ़्ते के सत्र') + '</span>' + rows.join('') + '</div>';
}
function nxFirstName(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
function nssPaint() {
  var x = document.querySelector('#nf-dept-app .nst') || (_nd.fa && (_nd.fatab || 'home') === 'home' ? document.querySelector('#nf-dept-app .nx') : null); if (!x) return; var old = x.querySelector('.nss'), h = nssCardHTML();
  if (!h) { if (old) old.remove(); return; } var w = document.createElement('div'); w.innerHTML = h;
  if (old) old.replaceWith(w.firstChild); else { var anc = x.querySelector('.nst-anchor'); x.insertBefore(w.firstChild, anc || null); }
}
(function () {
  if (typeof ndRender !== 'function') return; var o = ndRender;
  ndRender = function () { var r = o.apply(this, arguments);
    try { if (_nd && !_nd.view && !_nd.card && !_nd.screen && ((_nd.tab === 'today' && document.querySelector('#nf-dept-app .nst')) || (_nd.fa && (_nd.fatab || 'home') === 'home'))) { nssPaint(); nssLoad().then(nssPaint, function () {}); } } catch (e) {}
    return r; };
})();

// ── the Quality Champion: UPHC / PHC / CHC in the Facilities tab, with "Plan this week's session" (G6) ──
var _nssC = { act: {}, at: 0 };
function nssChampDept() { try { var F = (_scq && _scq.facs) || {}; return Object.keys(F).filter(function (c) { return (typeof scqChampionCan !== 'function' || scqChampionCan(c)) && typeof nfTypeOf === 'function' && nfTypeOf(F[c]) !== 'sc'; }); } catch (e) { return []; } }
function nssChampLoad() {   // loads once every 5 minutes; repaints the Facilities tab once when it has loaded
  if (_nssC.p || Date.now() - _nssC.at < 5 * 60e3) return; _nssC.at = Date.now();
  _nssC.p = (async function () { for (var i = 0, L = nssChampDept(); i < L.length; i++) { try { _nssC.act[L[i]] = (await fbGet('sc_dactions/' + L[i])) || {}; } catch (e) { _nssC.act[L[i]] = {}; } } })()
    .then(function () { _nssC.p = null; try { if (document.querySelector('.nss-fsec') && typeof rqmPaintFacilities === 'function') rqmPaintFacilities(); } catch (e) {} }, function () { _nssC.p = null; });
}
function nssChampCardHTML(code) {
  var f = _scq.facs[code] || {}, T = nfTypeOf(f), cfg = (typeof NF_LEVELS !== 'undefined' && NF_LEVELS[T]) || {}, A = _nssC.act[code] || {}, wk = Date.now() - 7 * 864e5, done = 0, by = {}, open = 0;
  Object.keys(A).forEach(function (id) { var a = A[id], fx = a.fixed || (a.prev || {}).fixed; if (a.status === 'open') open++; if (fx && fx.at && Date.parse(fx.at) >= wk) { done++; by[a.dept] = (by[a.dept] || 0) + 1; } });
  var day = null; try { if (f.startDate) day = Math.floor((Date.parse(new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10)) - Date.parse(f.startDate)) / 864e5) + 1; } catch (e) {}
  var S = Object.keys((_scq.sessions || {})).map(function (k) { return _scq.sessions[k]; }).filter(function (s) { return s.code === code && ['proposed', 'scheduled', 'submitted', 'returned', 'approved'].indexOf(s.status) >= 0 && Date.parse(s.startAt) > Date.now() - 3600e3; })
    .sort(function (a, b) { return String(a.startAt).localeCompare(String(b.startAt)); })[0];
  var sess = S ? nssWhen(S.startAt) + ' · ' + (S.status === 'approved' || S.status === 'scheduled' ? 'approved' : 'waiting for approval') : 'No session planned';
  return '<div class="rqm-fc nss-fc"><div class="nss-fh"><b>' + nssE(f.name || code) + '</b><span class="nss-ty">' + nssE(cfg.short || T.toUpperCase()) + '</span>' + (day && day >= 1 ? '<span class="nss-dy">Day ' + Math.min(day, cfg.days || 60) + ' / ' + (cfg.days || 60) + '</span>' : '') + '</div>'
    + '<small>' + nssE(code + ' · ' + open + ' fixes open · ' + done + ' marked done this week') + '</small>'
    + (done ? '<small>' + nssE(Object.keys(by).map(function (d) { var D = (f.depts || {})[d] || {}; return (D.name || d) + ' · ' + by[d]; }).join(' · ')) + '</small>' : '')
    + '<div class="nss-fa"><span>' + nssE(sess) + '</span>' + (S ? '' : '<button type="button" class="nss-det" onclick="scqEditSession(null,\'' + code + '\')">Plan this week\'s session</button>') + '</div></div>';
}
(function () {
  if (typeof rqmFacilitiesHTML !== 'function') return; var o = rqmFacilitiesHTML;
  rqmFacilitiesHTML = function () { var h = o.apply(this, arguments);
    try { var L = nssChampDept(); if (!L.length) return h; nssChampLoad();
      return h + '<div class="nss-fsec"' + (Date.now() - _nssC.at < 5 * 60e3 && Object.keys(_nssC.act).length ? ' data-ok="1"' : '') + '><span class="nst-k">UPHC / PHC / CHC · ' + L.length + '</span><small class="nss-fn">The in-charge and the leads whose departments have fixes join the session; the agenda is the fixes marked done this week.</small>' + L.map(nssChampCardHTML).join('') + '</div>'; }
    catch (e) { console.warn('[NSS]', e); return h; } };
})();
// the review range for a department facility: the last 7 days of its programme (the Sub-Centre one is based on its days plan)
(function () { if (typeof scqSuggestRange !== 'function') return; var o = scqSuggestRange;
  scqSuggestRange = function (code) { try { var f = (_scq.facs || {})[code] || (scMasterFacilities || {})[code]; if (f && typeof nfTypeOf === 'function' && nfTypeOf(f) !== 'sc' && f.startDate) {
    var n = (NF_LEVELS[nfTypeOf(f)] || {}).days || 60, d = Math.floor((Date.parse(new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10)) - Date.parse(f.startDate)) / 864e5) + 1; d = Math.max(1, Math.min(n, d));
    return { from: Math.max(1, d - 6), to: d }; } } catch (e) {} return o.apply(this, arguments); }; })();
