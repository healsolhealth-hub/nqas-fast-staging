// ══════════════════════════════════════════════════════════════
// UPHC / PHC / CHC — BEFORE DAY 1 (approved 30 Nov 2026, canvas "UPHC / PHC / CHC — before Day 1", D1–D3)
//   D1 In-charge, no Day 1 yet: "Set up your facility" (Facility home and My cards) — programme access (only where the
//      baseline fee must be settled first) · choose Day 1 (the same picker and rules: shared/startdate.js) · staff ·
//      departments and leads · population and location (optional)
//   D2 In-charge, Day 1 chosen but not here yet: a countdown, Get ready, "Change Day 1 (until it begins)"
//   D3 Staff: the countdown (or "your in-charge chooses Day 1"), their departments and how to get ready
//   Same look as the Sub-Centre (sc/setup-start.css: .sus-*).
// ══════════════════════════════════════════════════════════════
function ndsE(s) { return typeof ndEsc === 'function' ? ndEsc(s == null ? '' : s) : String(s == null ? '' : s); }
function ndsIc(n) { return '<i class="ti ti-' + n + '"></i>'; }
function ndsToday() { return new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); }
function ndsAdd(ymd, n) { var d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function ndsFmt(ymd, wd) { try { var d = new Date(ymd + 'T00:00:00Z'), M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], W = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (wd ? W[d.getUTCDay()] + ' ' : '') + d.getUTCDate() + ' ' + M[d.getUTCMonth()]; } catch (e) { return ymd; } }
// 'setup' (in-charge, no Day 1) · 'nodate' (others, no Day 1) · 'wait' (Day 1 ahead) · null (started, a view, or not a department app)
function ndsState() {
  try { if (typeof _nd === 'undefined' || !_nd || !_nd.fac || _nd.view) return null;
    var st = _nd.fac.startDate || '', ic = ndIsInCharge(ndMob());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(st)) return ic ? 'setup' : 'nodate';
    return st > ndsToday() ? 'wait' : null; } catch (e) { return null; }
}
function ndsBl() { var S = ndShape(); return 'Days 1–' + S.bN; }
function ndsStaffInfo() {
  var staff = ndStaff(), have = {}, n = Object.keys(staff).length; Object.keys(staff).forEach(function (m) { have[ndRole(m)] = 1; });
  var roles = (_nd.cfg.roles || []).filter(function (r) { return r.id !== 'MO' && r.id !== _nd.cfg.inCharge; }), miss = roles.filter(function (r) { return !have[r.id]; });
  return { n: n, roles: roles.length, got: roles.length - miss.length, miss: miss.map(function (r) { return r.label; }) };
}
function ndsStaffLine(T) {   // CHC has about 40 roles: show the people, not "8 of 40"
  if (T.roles > 12) return T.n + ' staff added' + (T.miss.length ? ' · add the rest any time' : ' ✓');
  return T.got + ' of ' + T.roles + ' roles added' + (T.miss.length ? ' · not yet: ' + T.miss.slice(0, 3).join(', ') + (T.miss.length > 3 ? ' +' + (T.miss.length - 3) : '') : ' ✓');
}
function ndsLeadInfo() { var D = ndDeptDefs(), no = D.filter(function (d) { return !ndLead(d.id); }); return { n: D.length, no: no.map(function (d) { return d.name; }) }; }
function ndsPopLoc() { var f = _nd.fac || {}; return { pop: !!(f.population && f.population.n), geo: !!(f.geo && f.geo.lat != null) }; }
function ndsFeeOn() { return typeof fbIsFree === 'function' ? !fbIsFree(_nd.fac) : false; }
function ndsFeeDue() { return typeof fbNeedsBl === 'function' ? !!fbNeedsBl(_nd.fac) : false; }
function ndsGreet() { var h = new Date(Date.now() + 5.5 * 3600e3).getUTCHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
function ndsTop(chip, fa) {
  var me = ndMob(), st = ndStaff()[me] || {}, role = ndIsInCharge(me) ? ndRoleLabel(ndRole(me)) + ' · in-charge' : ndRoleLabel(ndRole(me));
  return '<div class="sus-x sus-top sus-row"><div><small>' + ndsE(fa ? role : (_nd.fac.name || _nd.code) + ' · ' + role) + '</small><h1>' + ndsE(ndsGreet() + ', ' + (typeof nfShortName === 'function' ? nfShortName(st.name) : (st.name || ''))) + '</h1></div>'
    + (chip ? '<span class="sus-chip">' + ndsE(chip) + '</span>' : '') + '</div>';
}
// where each step goes
function ndsGoStaff() { if (typeof ndFaOpen === 'function' && ndFaCan(ndMob())) ndFaOpen('staff'); else ndTab('me'); }
function ndsGoDepts() { if (typeof ndFaOpen !== 'function') return; ndFaOpen('more'); setTimeout(function () { try { var el = [].find.call(document.querySelectorAll('.nx-sec b'), function (b) { return b.textContent === 'Departments'; }); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {} }, 120); }
function ndsGoProfile() { if (typeof fpoOpen === 'function') fpoOpen(); }
function ndsVideo() { try { var L = (typeof _ah !== 'undefined' && _ah.d && _ah.d.baseline) || {}, u = typeof ahUrl === 'function' ? ahUrl(L.en || L.hi) : ''; if (u) { window.open(u, '_blank', 'noopener'); return; } } catch (e) {} if (typeof nxHelp === 'function') nxHelp(); }
function ndsTour() { if (typeof pacTour === 'function') pacTour(); else try { window.open('/tour/', '_blank', 'noopener'); } catch (e) {} }

// ── D1: set up your facility ──
function ndsStep(n, state, t, s, go, body) {
  var mark = state === 'done' ? ndsIc('check') : n;
  return '<div class="sus-st ' + state + '"' + (go && state !== 'now' ? ' role="button" tabindex="0" onclick="' + go + '"' : '') + '><div class="sus-sh"><span class="sus-n">' + mark + '</span><span class="sus-tx"><b>' + ndsE(t) + '</b><small>' + ndsE(s) + '</small></span>'
    + (state !== 'now' ? ndsIc('chevron-right') : '') + '</div>' + (body || '') + '</div>';
}
function ndsSetupHTML() {
  var fee = ndsFeeOn(), due = fee && ndsFeeDue(), T = ndsStaffInfo(), L = ndsLeadInfo(), pl = ndsPopLoc(), steps = [], done = 0, k = 1, days = _nd.cfg.days || 60;
  if (fee) { steps.push(due ? ndsStep(k++, 'now', 'Programme access', 'Needed before you choose Day 1.', '', '<div class="sus-sd sd-host" data-nds="1"></div>') : ndsStep(k++, 'done', 'Programme access', 'Recorded ✓', '')); if (!due) done++; }
  steps.push(ndsStep(k++, due ? 'next' : 'now', 'Choose your Day 1', due ? 'After programme access is recorded.' : 'The ' + days + ' days start on this date for every department — the baseline is ' + ndsBl() + '.', '', due ? '' : '<div class="sus-sd sd-host" data-nds="1"></div>'));
  var staffOk = !T.miss.length;
  steps.push(ndsStep(k++, staffOk ? 'done' : 'next', 'Check your staff', ndsStaffLine(T) + ' · each one logs in with their mobile number', 'ndsGoStaff()')); if (staffOk) done++;
  var leadOk = !L.no.length;
  steps.push(ndsStep(k++, leadOk ? 'done' : 'next', 'Departments and leads', L.n + ' departments · ' + (leadOk ? 'every one has a lead ✓' : L.no.length + ' without a lead') + ' — the lead compares the cards and assigns actions', 'ndsGoDepts()')); if (leadOk) done++;
  var plOk = pl.pop && pl.geo;
  steps.push(ndsStep(k++, plOk ? 'done' : 'next', 'Population and location', plOk ? 'Added ✓' : 'Optional · can be done later', 'ndsGoProfile()')); if (plOk) done++;
  var tot = k - 1, bars = ''; for (var i = 0; i < tot; i++) bars += '<i' + (i < done ? ' class="on"' : '') + '></i>';
  return '<div class="sus-x sus-hero"><span class="sus-k">SET UP YOUR FACILITY · ' + done + ' OF ' + tot + ' DONE</span><b>' + tot + ' steps before Day 1</b>'
    + '<small>Only Day 1 is needed to start. All ' + L.n + ' departments start the baseline together.</small><div class="sus-bar">' + bars + '</div></div>'
    + '<div class="sus-x sus-steps">' + steps.join('') + '</div>';
}

// ── D2 / D3: waiting for Day 1 ──
function ndsRow(icon, t, s, go, done) {
  return '<div class="sus-r" role="button" tabindex="0" onclick="' + go + '">' + ndsIc(icon) + '<span class="sus-tx"><b>' + ndsE(t) + '</b><small>' + ndsE(s) + '</small></span>' + (done ? '<i class="ti ti-circle-check ok"></i>' : ndsIc('chevron-right')) + '</div>';
}
function ndsCountHTML(sub) {
  var start = _nd.fac.startDate, left = Math.max(1, Math.round((Date.parse(start + 'T00:00:00Z') - Date.parse(ndsToday() + 'T00:00:00Z')) / 864e5)), S = ndShape();
  return '<div class="sus-x sus-hero"><span class="sus-k">BEFORE DAY 1</span><div class="sus-cd"><span class="sus-ring"><b>' + left + '</b><small>' + (left === 1 ? 'day to go' : 'days to go') + '</small></span><span><b>Day 1 is ' + ndsE(ndsFmt(start, true)) + '</b><small>' + ndsE(sub) + '</small></span></div>'
    + '<small>Baseline ' + ndsBl() + ' · ends ' + ndsE(ndsFmt(ndsAdd(start, S.bN - 1), true)) + '</small></div>';
}
function ndsWaitHTML() {
  var T = ndsStaffInfo(), L = ndsLeadInfo(), pl = ndsPopLoc();
  return ndsCountHTML('All ' + L.n + ' departments start the baseline together')
    + '<div class="nx-card sus-x sus-card"><span class="sus-k2">GET READY</span>'
    + ndsRow('users', T.miss.length ? (T.roles > 12 ? 'Add more staff' : 'Add ' + T.miss.length + ' more staff') : 'Your staff', ndsStaffLine(T), 'ndsGoStaff()', !T.miss.length)
    + ndsRow('sitemap', L.no.length ? 'Give ' + L.no.length + ' department' + (L.no.length > 1 ? 's' : '') + ' a lead' : 'Departments and leads', L.no.length ? L.no.slice(0, 3).join(' · ') + (L.no.length > 3 ? ' +' + (L.no.length - 3) : '') : 'Every department has a lead ✓', 'ndsGoDepts()', !L.no.length)
    + ndsRow('player-play', 'Watch: Doing a baseline day', 'Short video · EN / हिं', 'ndsVideo()', false)
    + ndsRow('map', 'Population and location', pl.pop && pl.geo ? 'Added ✓' : 'Optional · on the Facility profile', 'ndsGoProfile()', pl.pop && pl.geo) + '</div>'
    + '<button type="button" class="sus-x sus-chg" onclick="ndsChange()">Change Day 1 (until it begins) ›</button>';
}
function ndsMyDeptsHTML() {
  var me = ndMob(), rows = ndDeptDefs().filter(function (d) { return ndFills(d.id, me) || ndLead(d.id) === me || ndChecker(d.id) === me; });
  if (!rows.length) return '<div class="nx-card sus-x sus-card"><span class="sus-k2">YOUR DEPARTMENTS</span><div class="sus-r" style="cursor:default">' + ndsIc('clipboard-check') + '<span class="sus-tx"><b>Not on a department yet</b><small>The ' + ndsE(_nd.cfg.inChargeLabel || 'in-charge') + ' adds you before Day 1.</small></span></div></div>';
  return '<div class="nx-card sus-x sus-card"><span class="sus-k2">YOUR DEPARTMENTS</span>' + rows.map(function (d) {
    var lead = ndLead(d.id), job = lead === me ? 'You lead — compare the cards and assign actions' : ndChecker(d.id) === me ? 'You compare the cards' : 'You fill the card';
    return '<div class="sus-r" style="cursor:default">' + ndsIc('clipboard-check') + '<span class="sus-tx"><b>' + ndsE(d.name) + '</b><small>' + ndsE(job + (lead && lead !== me ? ' · lead: ' + ndName(lead) : '')) + '</small></span></div>';
  }).join('') + '</div>';
}
function ndsStaffHTML(st) {
  var hero = st === 'nodate' ? '<div class="sus-x sus-hero"><span class="sus-k">NOT STARTED YET</span><b>Your ' + ndsE(_nd.cfg.inChargeLabel || 'in-charge') + ' chooses Day 1</b><small>Your cards open on that day. Until then, get ready below.</small></div>'
    : ndsCountHTML('Your cards open on Day 1');
  return hero + ndsMyDeptsHTML()
    + '<div class="nx-card sus-x sus-card"><span class="sus-k2">BEFORE DAY 1</span>'
    + ndsRow('player-play', 'Watch: Doing a baseline day', 'Short video · EN / हिं', 'ndsVideo()', false)
    + ndsRow('map-2', 'App tour', 'See every screen in 3 minutes', 'ndsTour()', false)
    + (typeof nfChangeMyPassword === 'function' ? ndsRow('key', 'Change your password', 'Do it once now', 'nfChangeMyPassword()', false) : '') + '</div>';
}
function ndsChange() {   // the same picker, in a sheet
  var ov = document.createElement('div'); ov.id = 'sus-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = '<div class="sus-sheet"><b>Change Day 1</b><div class="sus-sd sd-host"></div><button type="button" class="sus-close" onclick="document.getElementById(\'sus-ov\').remove()">Close</button></div>';
  ov.addEventListener('mousedown', function (e) { if (e.target === ov) ov.remove(); }); document.body.appendChild(ov);
  if (typeof sdMount === 'function') { delete _sd.info[_nd.code]; sdMount(ov.querySelector('.sd-host'), _nd.code); }
}
function ndsBodyHTML(withTop, fa) {
  var st = ndsState(), chip = _nd.fac.startDate && st === 'wait' ? 'Starts ' + ndsFmt(_nd.fac.startDate) : '';
  var body = st === 'setup' ? ndsSetupHTML() : ndIsInCharge(ndMob()) ? ndsWaitHTML() : ndsStaffHTML(st);
  return '<div class="nx nds">' + (withTop ? ndsTop(chip, fa) : '') + body + '</div>';
}

// ── wiring ──
(function () {
  if (typeof ndTodayHTML === 'function') { var t = ndTodayHTML; ndTodayHTML = function () { try { if (ndsState()) return ndsBodyHTML(true); } catch (e) { console.warn('[NDS]', e); } return t.apply(this, arguments); }; }
  if (typeof nxFaHomeHTML === 'function') { var h = nxFaHomeHTML; nxFaHomeHTML = function () { try { if (ndsState()) return ndsBodyHTML(true, true).replace(/^<div class="nx nds">/, '').replace(/<\/div>$/, ''); } catch (e) { console.warn('[NDS]', e); } return h.apply(this, arguments); }; }
  if (typeof ndRender === 'function') { var r = ndRender; ndRender = function () { var x = r.apply(this, arguments);
    try { document.querySelectorAll('.sd-host[data-nds]').forEach(function (el) { if (!el.firstChild && typeof sdMount === 'function') sdMount(el, _nd.code); });
      var ov = document.getElementById('sus-ov'); if (ov && !ndsState()) ov.remove();
      if (ndsState()) { var b = document.getElementById('ndu-ban'); if (b) b.remove(); }   // no "implementation paused" before Day 1
      if (ndsState() && typeof ahLoad === 'function' && typeof _ah !== 'undefined' && !_ah.d) ahLoad(); } catch (e) {} return x; }; }
})();
(function () { if (typeof fpoAuto === 'function') { var a = fpoAuto; fpoAuto = function () { if (ndsState() === 'setup') return; return a.apply(this, arguments); }; } })();   // set up first
