// ══════════════════════════════════════════════════════════════
// UPHC / PHC / CHC CARDS LIKE THE SUB-CENTRE (approved 30 Nov 2026, canvas "UPHC / PHC / CHC — cards like the Sub-Centre", E1–E6)
//   E1/E2 Staff: one checkpoint per slide (swipe), its own colour, dots + "All checkpoints"; each thing to check ✓ ✗ ? —
//         ? = Not sure: counts as not met (tick 'q', or r 'ns' on a one-thing checkpoint) and goes on the learning list.
//         One-thing checkpoints: Met / Partly / Not met (scoring unchanged). "How to check" sheet from the checklist's own words.
//   E3    Review and send — no scores in the baseline week.
//   E4/E6 Checker / lead: only the checkpoints to look at, one per slide (the cards differ, all say not met, a spot-check, a
//         re-check after a fix); agreed ones count by themselves. A re-check records how it was checked (rc.how).
//   E5    Actions: one per slide, like the Sub-Centre fix card; video button at the top right.
//   The old full list stays one tap away ("All checkpoints" / "See all").
// ══════════════════════════════════════════════════════════════
var _ncs = { ix: {}, list: {}, cix: {}, clist: {}, how: {}, aix: 0, howOpen: null };
var NCS_COL = ['#2E8B57', '#E9A23B', '#1E6B5E', '#2B5A9B', '#8E5BB5', '#C2553D', '#2F7F8C', '#A0602C'];
var NCS_BG = { '#2E8B57': '#E7F4EC', '#E9A23B': '#FBF3E4', '#1E6B5E': '#E6F2EF', '#2B5A9B': '#E8EEF8', '#8E5BB5': '#F2ECF8', '#C2553D': '#FAECE8', '#2F7F8C': '#E5F2F4', '#A0602C': '#F6EDE4' };
var NCS_M = { SI: 'Ask staff', RR: 'Check records', OB: 'Observe', PI: 'Ask a patient' };
var NCS_MH = { SI: 'ask the staff member to show or tell you', RR: 'open the register or record and look for it yourself', OB: 'go and see it with your own eyes', PI: 'ask a patient or client what happened' };
function ncsE(s) { return ndEsc(s == null ? '' : s); }
function ncsCol(i) { return NCS_COL[i % NCS_COL.length]; }
function ncsMeth(r) { return String((r || [])[6] || '').split('/').filter(Boolean); }
function ncsMethTxt(r) { return ncsMeth(r).map(function (m) { return NCS_M[m] || m; }).join(' · '); }
function ncsBl(day) { try { return day >= 1 && day <= ndShape().bN; } catch (e) { return false; } }
function ncsOn() { return typeof _nd !== 'undefined' && _nd && !_nd.view; }

// ── a person's card: what is answered ──
function ncsState(dept, day, id, c) {
  var its = ndCt(id).items, s = (c.s || {})[id], r = (c.r || {})[id];
  if (its.length) { var raw = String((c.t || {})[id] || ''), tk = ndTk(raw, its.length), q = 0, a = 0; for (var k = 0; k < its.length; k++) { if (tk[k] !== null) a++; if (raw.charAt(k) === 'q') q++; }
    return { n: its.length, a: a, q: q, done: a === its.length, s: s, tk: tk, raw: raw }; }
  return { n: 1, a: s === undefined ? 0 : 1, q: r === 'ns' ? 1 : 0, done: s !== undefined, s: s };
}
function ncsWin(n, ix) { var W = 13; if (n <= W) return [0, n]; var a = Math.max(0, Math.min(ix - 5, n - W)); return [a, a + W]; }   // long lists: a window of dots around the current one
function ncsDotsWrap(html, n, ix) { var w = ncsWin(n, ix); return (w[0] > 0 ? '<span class="ncs-more">‹</span>' : '') + html + (w[1] < n ? '<span class="ncs-more">›</span>' : ''); }   // the count is beside the dots
// the video button, as on the Sub-Centre implementation cards (pkg-team.js imvBtnHTML): always there — green with a video, grey without one yet
function ncsVidBtn(id) {
  var on = !!ndVideoUrl(id);
  return '<button type="button" class="imv-b' + (on ? ' on' : '') + '"' + (on ? ' onclick="ndPlayVideo(\'' + id + '\')"' : ' disabled') + ' aria-label="' + (on ? 'Video for this checkpoint' : 'No video for this checkpoint yet') + '" title="' + (on ? 'Video' : 'No video yet') + '">'
    + '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 10l4.55 -2.28a1 1 0 0 1 1.45 .9v6.76a1 1 0 0 1 -1.45 .9l-4.55 -2.28v-4z"/><rect x="3" y="6" width="12" height="12" rx="2"/></svg></button>';
}
function ncsKey(dept, day) { return dept + '|' + day; }
// tick one thing (1 yes · 0 no · 'q' not sure); the score follows the usual rule
function ncsTick(id, k, v) {
  var me = ndMob(), cc = ndCur(), c = ndPc(cc.dept, cc.day)[me] || {}, n = ndCt(id).items.length; if (!n) return;
  var raw = String((c.t || {})[id] || ''); while (raw.length < n) raw += '-'; raw = raw.slice(0, n).split('');
  var cur = raw[k], nv = v === 1 ? '1' : v === 0 ? '0' : 'q'; raw[k] = cur === nv ? '-' : nv; raw = raw.join('');
  var sc = ndMovScore(ndTk(raw, n)), rel = {}; rel['t/' + id] = raw; rel['s/' + id] = sc === null ? null : sc;
  if (sc === 2) { rel['r/' + id] = null; rel['note/' + id] = null; }
  ndCardWrite(rel); ndKeepScroll();
}
function ncsScore(id, v) {   // one thing: 2 Met · 1 Partly · 0 Not met · 'q' Not sure (= Not met, reason ns)
  var me = ndMob(), cc = ndCur(), c = ndPc(cc.dept, cc.day)[me] || {}, rel = {};
  if (v === 'q') { var was = (c.r || {})[id] === 'ns' && (c.s || {})[id] === 0; rel['s/' + id] = was ? null : 0; rel['r/' + id] = was ? null : 'ns'; }
  else { if ((c.s || {})[id] === v && (c.r || {})[id] !== 'ns') { rel['s/' + id] = null; } else { rel['s/' + id] = v; if ((c.r || {})[id] === 'ns') rel['r/' + id] = null; } if (v === 2) { rel['r/' + id] = null; rel['note/' + id] = null; } }
  ndCardWrite(rel); ndKeepScroll();
}
function ncsGo(dept, day, i) { _ncs.ix[ncsKey(dept, day)] = i; ndRender(); try { var el = document.getElementById('ncs-sl'); if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 210)); } catch (e) {} }
function ncsList(dept, day, on) { _ncs.list[ncsKey(dept, day)] = !!on; ndRender(); try { window.scrollTo(0, 0); } catch (e) {} }

// ── E1 / E2 / E3: the staff card ──
function ncsStaffHTML(dept, day, ids, c, locked) {
  var key = ncsKey(dept, day), n = ids.length, st = ids.map(function (id) { return ncsState(dept, day, id, c); });
  var things = 0, ans = 0, q = 0; st.forEach(function (x) { things += x.n; ans += x.a; q += x.q; });
  var ix = _ncs.ix[key]; if (ix === undefined || ix > n) { ix = st.findIndex(function (x) { return !x.done; }); if (ix < 0) ix = c.done || locked ? 0 : n; _ncs.ix[key] = ix; }
  var re = ndRecheckIds(dept, day), plan = ndDayInfo(dept, day).ids, bl = ncsBl(day), d = ndDeptDef(dept);
  var h = '<div class="ncs" data-k="' + ncsE(key) + '"><div class="ncs-hd"><span class="ncs-k">' + ncsE((bl ? 'BASELINE · DAY ' + day + ' OF ' + ndShape().bN : (ND_PHASE[ndDayInfo(dept, day).phase] || ndWeekLabel(day)).toUpperCase() + ' · DAY ' + day) + ' · ' + d.name.toUpperCase()) + '</span>'
    + '<div class="ncs-cnt"><span><b>' + ans + ' of ' + things + '</b> things answered</span><span>' + (ix >= n ? n + ' of ' + n + ' seen' : 'Checkpoint ' + (ix + 1) + ' of ' + n) + '</span></div></div>';
  if (!bl) { try { var sx = typeof nfDeptCardScore === 'function' ? nfDeptCardScore(dept, day, ndMob()) : null; if (sx && typeof nfScoreLine === 'function') h += '<div class="ncs-score">' + nfScoreLine(sx.sum, sx.n, sx.of, 'Day ' + day + ' score') + '</div>'; } catch (e) {} }   // no scores in the baseline week
  var dots = '', W1 = ncsWin(n, ix); st.forEach(function (x, i) { if (i < W1[0] || i >= W1[1]) return; var col = x.done ? ncsCol(i) : '#DCE4E1'; dots += i === ix ? '<button type="button" class="ncs-dot on" style="background:' + ncsCol(i) + '" aria-label="Checkpoint ' + (i + 1) + '" onclick="ncsGo(\'' + dept + '\',' + day + ',' + i + ')">' + (i + 1) + '</button>'
    : '<button type="button" class="ncs-dot" style="background:' + col + '" aria-label="Checkpoint ' + (i + 1) + '" onclick="ncsGo(\'' + dept + '\',' + day + ',' + i + ')"></button>'; });
  h += '<div class="ncs-dots"><div class="ncs-dl">' + ncsDotsWrap(dots, n, ix) + '</div><button type="button" class="ncs-all" onclick="ncsList(\'' + dept + '\',' + day + ',1)">All checkpoints</button></div>';
  if (!c.done && !locked && ndMySt(dept, day) === 'overdue') h += '<div class="ncs-note r">Missed. The card stays open until it is checked — fill it now to catch up.</div>';
  else if (!c.done && !locked && ndSolo(dept)) h += '<div class="ncs-note">Only you fill ' + ncsE(d.name) + ', so your card counts as checked when you send it; ' + ncsE(nxFirst(ndChecker(dept)) || 'the lead') + ' spot-checks a few.</div>';
  if (c.done && !locked) h += '<div class="ncs-note a">' + ncsE(ndSolo(dept) ? 'Sent · it counts as checked. You can still change an answer until ' + nxFirst(ndChecker(dept)) + ' spot-checks.' : 'Sent · waiting for ' + nxFirst(ndChecker(dept)) + ' to compare. You can still change an answer until then.') + '</div>';
  else if (locked && ndRes(dept, day).chk) h += '<div class="ncs-note g">Checked by ' + ncsE(ndRes(dept, day).chk.byName || ndName(ndRes(dept, day).chk.by)) + ' — your answers are kept as they were.</div>';
  if (ix >= n) h += ncsReviewHTML(dept, day, ids, st, c, locked, q, things - ans);
  else {
    var id = ids[ix], r = _nd.byId[id] || [], x = st[ix], col = ncsCol(ix), bg = NCS_BG[col] || '#E6F2EF', isRe = plan.indexOf(id) < 0 && re.indexOf(id) >= 0, its = ndCt(id).items;
    var kick = id + (isRe ? ' · RE-CHECK AFTER A FIX' : '') + ' · ' + (its.length > 1 ? its.length + ' THINGS TO CHECK' : '1 THING TO CHECK');
    var vu = !bl ? ncsVidBtn(id) : '';   // implementation only, like the Sub-Centre
    h += '<div class="ncs-sl" id="ncs-sl" style="--c:' + col + ';--b:' + bg + '"><i class="ncs-bar"></i><div class="ncs-top"><span class="ncs-n">' + (x.done ? '<i class="ti ti-check"></i>' : ix + 1) + '</span><div><span class="ncs-kk">' + ncsE(kick) + '</span><b' + (ndLang() === 'hi' && ndCt(id).hi ? ' lang="hi"' : '') + '>' + ncsE(ndCpTextL(id)) + '</b></div>' + vu + '</div><div class="ncs-bd">';
    var a = (_nd.actions || {})[id]; if (isRe && a && a.fixed) h += '<div class="ncs-note b">Marked fixed by ' + ncsE(ndName(a.fixed.by)) + (a.fixed.day ? ' on Day ' + a.fixed.day : '') + (a.fixed.note ? ' — “' + ncsE(a.fixed.note) + '”' : '') + '. Look again: is it in place now?</div>';
    if (!bl) h += ncsJourneyHTML(dept, day, id, a);   // implementation: what the baseline found, the fix and its timeline (like the Sub-Centre)
    h += (!bl ? '<span class="ncs-k2">TODAY\'S CHECK</span>' : '') + (ncsMeth(r).length ? '<span class="ncs-m">' + ncsE(ncsMethTxt(r)) + '</span>' : '');
    if (its.length) {
      var raw = x.raw || '';
      h += '<div class="ncs-tl">' + its.map(function (it, k) { var t = x.tk[k], isq = raw.charAt(k) === 'q';
        var b = function (v, s, cls, on, lab) { return '<button type="button" class="' + cls + (on ? ' on' : '') + '" aria-label="' + lab + '" aria-pressed="' + on + '"' + (locked ? ' disabled' : '') + ' onclick="ncsTick(\'' + id + '\',' + k + ',' + (v === 'q' ? "'q'" : v) + ')">' + s + '</button>'; };
        return '<div class="ncs-t"><span' + (ndLang() === 'hi' && it.h ? ' lang="hi"' : '') + '>' + ncsE(ndItemTxt(it)) + '</span>' + b(1, '✓', 'y', t === 1, 'Yes') + b(0, '✗', 'n', t === 0 && !isq, 'No') + b('q', '?', 'q', isq, 'Not sure') + '</div>'; }).join('') + '</div>';
      if (!bl && x.done && x.s !== undefined) h += '<div class="ncs-res s' + x.s + '">' + x.tk.filter(function (v) { return v === 1; }).length + ' of ' + its.length + ' in place · <b>' + ND_SNAME[x.s] + '</b></div>';
    } else {
      var v = x.s, ns = (c.r || {})[id] === 'ns';
      h += '<span class="ncs-q">' + ncsE(String(r[7] || '').trim() || ndCpTextL(id)) + '</span><div class="ncs-3">' + [[2, 'Met'], [1, 'Partly'], [0, 'Not met']].map(function (p) { return '<button type="button" class="s' + p[0] + (v === p[0] && !ns ? ' on' : '') + '"' + (locked ? ' disabled' : '') + ' onclick="ncsScore(\'' + id + '\',' + p[0] + ')">' + p[1] + '</button>'; }).join('') + '</div>'
        + '<button type="button" class="ncs-ns' + (ns ? ' on' : '') + '"' + (locked ? ' disabled' : '') + ' onclick="ncsScore(\'' + id + '\',\'q\')">' + (ns ? '<b>Not sure</b> — counts as Not met · on your learning list (tap to undo)' : 'Not sure? <b>Mark Not sure</b> — it counts as Not met and goes on your learning list.') + '</button>';
      if ((v === 0 || v === 1) && !ns) { var rs = (c.r || {})[id], nt = (c.note || {})[id];
        h += '<span class="ncs-lbl">What is missing? (one tap)</span><div class="nx-rs nd-rs">' + ND_REASONS.map(function (z) { return '<button type="button" class="' + (rs === z.k ? 'on' : '') + '"' + (locked ? ' disabled' : '') + ' onclick="ndReasonSet(\'' + id + '\',\'' + z.k + '\')">' + ncsE(z.k === 'oth' ? 'Other (add note)' : z.t) + '</button>'; }).join('') + '</div>';
        if (rs === 'oth' || nt) h += '<input class="nx-in' + (rs === 'oth' && !nt ? ' need' : '') + '" maxlength="300" placeholder="What is missing?" value="' + ncsE(nt || '') + '"' + (locked ? ' disabled' : '') + ' onchange="ndNote(\'' + id + '\',this.value)">'; }
    }
    h += '<button type="button" class="ncs-how" onclick="ncsHow(\'' + id + '\')"><i class="ti ti-info-circle"></i> How to check this</button></div></div>';
  }
  var last = ix >= n, prev = ix > 0 ? '<button type="button" class="ncs-b" onclick="ncsGo(\'' + dept + '\',' + day + ',' + (ix - 1) + ')">‹ Back</button>' : '<button type="button" class="ncs-b" disabled>‹ Back</button>';
  var nxt = !last ? '<button type="button" class="ncs-b o" onclick="ncsGo(\'' + dept + '\',' + day + ',' + (ix + 1) + ')">' + (ix === n - 1 ? 'Review ›' : 'Next ›') + '</button>'
    : (!locked && !c.done ? '<button type="button" class="ncs-b p" id="nd-done"' + (ans < things ? ' disabled' : '') + ' onclick="ndDone()">' + (ans < things ? 'Send my card · ' + (things - ans) + ' left' : ndSolo(dept) ? 'Send · counts as checked' : 'Send my card') + '</button>' : '<button type="button" class="ncs-b o" onclick="ncsGo(\'' + dept + '\',' + day + ',0)">Back to the start</button>');
  return h + '<div class="ncs-sp"></div><div class="ncs-ft">' + prev + nxt + '</div></div>';
}
// ── implementation: the checkpoint's journey — baseline finding, the fix, the timeline (1 Dec 2026, like the Sub-Centre fix card) ──
function ncsBaseOf(dept, id) {   // the baseline day on which this checkpoint was checked, and what was found
  var S = ndShape(); for (var d = 1; d <= S.bN; d++) { var f = (ndRes(dept, d).f || {})[id]; if (f !== undefined) {
    var cards = ndPc(dept, d), who = [], why = ''; Object.keys(cards).forEach(function (m) { var c = cards[m] || {}; if (c.done && (c.s || {})[id] !== undefined && (c.s || {})[id] < 2) { who.push(nxFirst(m)); if (!why) { var rr = (c.r || {})[id] === 'ns' ? { t: 'Not sure' } : ndReason((c.r || {})[id]); why = (c.note || {})[id] || (rr ? rr.t : ''); } } });
    var miss = typeof ndMissed === 'function' ? ndMissed(id, dept, d) : [], its = ndCt(id).items;
    return { day: d, f: f, who: who, why: why, miss: miss.map(function (k) { return its[k - 1] ? ndItemTxt(its[k - 1]) : ''; }).filter(Boolean) }; } }
  return null;
}
function ncsFixesOf(dept, id, B) {   // How to fix: the whole checkpoint, else each thing that was not in place (built-in UPHC / PHC / CHC text, or HealSol's own)
  try { var T = _nd.cfg && _nd.cfg.id; if (T && typeof ND_FIX !== 'undefined' && !ND_FIX[T] && typeof nfDeptFixLoad === 'function' && !_ncs.fixLoading) { _ncs.fixLoading = 1; nfDeptFixLoad(T).then(function () { _ncs.fixLoading = 0; _nd.ct = {}; if (document.getElementById('ncs-sl')) ndKeepScroll(); }); return []; } } catch (e) {}
  var its = ndCt(id).items, out = [], one = ndFix(id, 0) || (its.length === 1 ? ndFix(id, 1) : null);
  if (one) return [one];
  var ks = []; if (B && B.miss && B.miss.length) its.forEach(function (it, k) { if (B.miss.indexOf(ndItemTxt(it)) >= 0) ks.push(k + 1); }); if (!ks.length) for (var k = 1; k <= its.length; k++) ks.push(k);
  ks.slice(0, 3).forEach(function (k) { var f = ndFix(id, k); if (f) out.push(Object.assign({ lab: ndItemTxt(its[k - 1]) }, f)); });
  return out;
}
function ncsJourneyHTML(dept, day, id, a) {
  var B = ncsBaseOf(dept, id), h = '';
  h += '<span class="ncs-k2">WHAT THE BASELINE FOUND</span>';
  if (!B) h += '<div class="ncs-fd"><span class="ncs-tag">Not checked</span><span>This checkpoint was not on a baseline card.</span></div>';
  else h += '<div class="ncs-fd"><span class="ncs-tag s' + B.f + '">' + ND_SNAME[B.f] + '</span><span>' + ncsE((B.miss.length ? 'Not in place: ' + B.miss.slice(0, 4).join(', ') + (B.miss.length > 4 ? ' +' + (B.miss.length - 4) : '') + '. ' : '') + (B.why ? '“' + B.why + '” ' : '') + (B.who.length ? 'Answered by ' + B.who.join(' & ') + ' on Day ' + B.day + '.' : 'Day ' + B.day + '.')) + '</span></div>';
  if (a && a.status !== 'closed') {
    var stp = typeof ndActSteps === 'function' ? ndActSteps(id, a) : { steps: a.how }, over = a.status === 'open' && a.due < ndToday();
    var st = a.status === 'open' ? (over ? ['r', 'OVERDUE · WAS DUE ' + ndShortDate(a.due).toUpperCase()] : ['a', 'DUE ' + ndShortDate(a.due).toUpperCase()]) : a.status === 'fixed' ? ['b', 'MARKED FIXED · RE-CHECK'] : ['v', 'WITH THE FACILITY SUPERVISOR'];
    h += '<div class="ncs-wh"><span class="ncs-k2">THE FIX</span><span class="ncs-due ' + st[0] + '">' + st[1] + '</span></div><span class="ncs-do">' + ncsE(stp.steps || a.how || '') + '</span>'
      + '<span class="ncs-dim">' + ncsE((a.owners ? 'Each staff member' : 'Assigned to ' + (a.owner === ndMob() ? 'you' : ndName(a.owner))) + ' by ' + (a.level === 'sup' ? 'the Facility Supervisor' : (a.byName || ndName(a.by)) + ' (lead)')) + '</span>';
  } else if (B && B.f < 2) h += '<div class="ncs-wh"><span class="ncs-k2">THE FIX</span><span class="ncs-due r">NO ACTION YET</span></div><span class="ncs-dim">' + ncsE(nxFirst(ndLead(dept) || ndChecker(dept)) || 'The lead') + ' assigns an action after comparing the cards.</span>';
  else if (a && a.status === 'closed') h += '<div class="ncs-wh"><span class="ncs-k2">THE FIX</span><span class="ncs-due g">FIXED ✓</span></div>';
  var fxs = ncsFixesOf(dept, id, B);
  if (fxs.length && (!a || a.status !== 'closed') && (!B || B.f < 2)) h += '<details class="ncs-hf"><summary><i class="ti ti-tools"></i> How to fix</summary>' + fxs.map(function (fx) { return (fx.lab ? '<b class="ncs-fl">' + ncsE(fx.lab) + '</b>' : '') + '<span class="ncs-do">' + ncsE(fx.steps) + '</span>' + (fx.ev ? '<span class="ncs-dim"><b>What will be checked:</b> ' + ncsE(fx.ev) + '</span>' : '') + (fx.tm ? '<span class="ncs-dim">Usually ' + ncsE(fx.tm) + '</span>' : ''); }).join('') + '</details>';
  var tl = a && typeof nxHistHTML === 'function' ? nxHistHTML(id, a) : (B ? '<div class="nx-hist"><i class="' + (B.f < 2 ? 'r' : 'g') + '"></i><span><b>Day ' + B.day + '</b> · Baseline: ' + ncsE(ND_SNAME[B.f]) + '</span></div>' : '');
  if (tl) h += '<span class="ncs-k2">TIMELINE</span><div class="ncs-tlh">' + tl + '<div class="nx-hist"><i class="t"></i><span><b>Today · Day ' + day + '</b> · your check below</span></div></div>';
  return h + '<i class="ncs-hr"></i>';
}
function ncsReviewHTML(dept, day, ids, st, c, locked, q, left) {
  var miss = [], unsure = []; st.forEach(function (x, i) { if (!x.done) miss.push(i); else if (x.q) unsure.push(i); });
  var row = function (i, s, bad) { var id = ids[i]; return '<button type="button" class="ncs-rr" onclick="ncsGo(\'' + dept + '\',' + day + ',' + i + ')"><span class="ncs-rn" style="background:' + ncsCol(i) + '">' + (bad ? i + 1 : '<i class="ti ti-check"></i>') + '</span><span><b>' + ncsE(id + ' · ' + ndCpTextL(id)) + '</b><small' + (bad ? ' class="r"' : '') + '>' + ncsE(s) + '</small></span><i class="ti ti-chevron-right"></i></button>'; };
  var ans = 0, all = 0; st.forEach(function (x) { ans += x.a; all += x.n; });
  return '<div class="ncs-rv"><span class="ncs-k2">REVIEW BEFORE YOU SEND</span><div class="ncs-tiles"><span class="g"><b>' + ans + '</b><small>answered</small></span><span class="r"><b>' + left + '</b><small>not answered</small></span><span class="a"><b>' + q + '</b><small>not sure</small></span></div>'
    + miss.map(function (i) { var x = st[i]; return row(i, x.n > 1 ? (x.n - x.a) + ' of ' + x.n + ' things not answered' : 'Not answered', true); }).join('')
    + unsure.slice(0, 6).map(function (i) { return row(i, 'Not sure — on your learning list', false); }).join('')
    + '<span class="ncs-dim">' + ncsE(ncsBl(day) ? 'No scores in the baseline week. ' + (ndSolo(dept) ? nxFirst(ndChecker(dept)) + ' spot-checks a few and assigns the gaps.' : nxFirst(ndChecker(dept)) + ' compares the cards once everyone has sent theirs.') : (ndSolo(dept) ? 'Your card counts as checked when you send it.' : nxFirst(ndChecker(dept)) + ' compares the cards once everyone has sent theirs.')) + '</span>'
    + '<span class="ncs-dim">Saved on your phone · works without signal</span></div>';
}
function ncsHow(id) {
  var r = _nd.byId[id] || [], ms = ncsMeth(r), its = ndCt(id).items, ov = document.createElement('div'); ov.id = 'ncs-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = '<div class="ncs-sheet"><i class="ncs-grip"></i><b>How to check ' + ncsE(id) + '</b>'
    + ms.map(function (m) { return '<div class="ncs-hm"><span class="ncs-mc">' + ncsE(m) + '</span><span><b>' + ncsE(NCS_M[m] || m) + '</b> — ' + ncsE(NCS_MH[m] || '') + '.</span></div>'; }).join('')
    + '<span class="ncs-k2">WHAT THE CHECKLIST SAYS</span><span class="ncs-cl">' + ncsE(String(r[7] || '').trim() || ndCpText(id)) + '</span>'
    + '<span class="ncs-dim">' + ncsE(its.length > 1 ? 'Tick each thing. All in place = Met · half or more = Partly · less than half = Not met.' : 'Met = all of it · Partly = some of it · Not met = none of it.') + ' Not sure counts as Not met. ME ' + ncsE(r[4] || '') + ' · Area of Concern ' + ncsE(r[2] || '') + '</span>'
    + '<button type="button" class="ncs-close" onclick="document.getElementById(\'ncs-ov\').remove()">Close</button></div>';
  ov.addEventListener('mousedown', function (e) { if (e.target === ov) ov.remove(); }); document.body.appendChild(ov);
}

// ── E4 / E6: the checker compares — one slide for each checkpoint to look at ──
function ncsCmpKind(x) { return x.re ? 'RE-CHECK AFTER A FIX' : x.kind === 'diff' ? 'THE CARDS DIFFER' : x.kind === 'unmet' ? (x.low === 1 ? 'ALL CARDS SAY PARTLY' : 'ALL CARDS SAY NOT MET') : 'SPOT-CHECK · ALL SAID MET'; }
function ncsCheckHTML(dept, day) {
  var key = ncsKey(dept, day), me = ndMob(), res = ndRes(dept, day), inn = ndCardsIn(dept, day), rows = ndCompare(dept, day), sel = ndSelOf(dept, day);
  var look = rows.filter(function (x) { return x.look; }), auto = rows.filter(function (x) { return !x.look && x.kind !== 'none'; }).length, n = look.length, tag = {};
  inn.fillers.forEach(function (m, i) { tag[m] = 'U' + (i + 1); });
  var cur = function (x) { return x.id in sel ? sel[x.id] : (x.kind === 'met' || x.kind === 'unmet' ? x.sc[0].s : undefined); };
  var ix = _ncs.cix[key]; if (ix === undefined || ix > n) { ix = look.findIndex(function (x) { return cur(x) === undefined; }); if (ix < 0) ix = n; _ncs.cix[key] = ix; }
  var settled = look.filter(function (x) { return cur(x) !== undefined; }).length, toLead = !!ndLead(dept) && ndChecker(dept) !== ndLead(dept);
  var h = nxBk('ndCloseCard()', ndSolo(dept) ? 'Spot-check the card' : 'Compare the cards', ndDeptDef(dept).name + ' · Day ' + day, '<span class="nd-qb" id="nd-q" hidden></span>') + '<div class="nx ncs ncs-cmp">';
  h += '<div class="ncs-hd"><span class="ncs-k">' + ncsE((ndLead(dept) === me ? 'YOU LEAD ' : 'YOU CHECK ') + ndDeptDef(dept).name.toUpperCase() + ' · ' + inn.done.length + ' CARD' + (inn.done.length === 1 ? '' : 'S') + ' IN') + '</span><b class="ncs-ti">' + n + ' to look at · ' + auto + ' agreed</b>'
    + '<div class="ncs-cnt"><span><b>' + auto + ' agreed</b> — counted by themselves</span><span>' + (ix >= n ? 'All ' + n + ' looked at' : 'Look ' + (ix + 1) + ' of ' + n) + '</span></div></div>';
  if (inn.waiting.length) h += '<div class="ncs-note a">Waiting for ' + inn.waiting.map(function (m) { return ncsE(ndName(m)) + ' <button type="button" class="ncs-lk" onclick="ndAbsent(\'' + dept + '\',' + day + ',\'' + m + '\')">Not filled today</button>'; }).join(' · ') + '</div>';
  var W2 = ncsWin(n, ix), dots = look.map(function (x, i) { if (i < W2[0] || i >= W2[1]) return ''; var col = cur(x) !== undefined ? ncsCol(i) : '#DCE4E1'; return '<button type="button" class="ncs-dot' + (i === ix ? ' on' : '') + '" style="background:' + (i === ix ? ncsCol(i) : col) + '" aria-label="Look ' + (i + 1) + '" onclick="_ncs.cix[\'' + key + '\']=' + i + ';ndRender()">' + (i === ix ? i + 1 : '') + '</button>'; }).join('');
  h += '<div class="ncs-dots"><div class="ncs-dl">' + ncsDotsWrap(dots, n, ix) + '</div><button type="button" class="ncs-all" onclick="_ncs.clist[\'' + key + '\']=1;ndRender()">See all ' + rows.length + '</button></div>';
  if (ix >= n) {
    var open = look.filter(function (x) { return cur(x) === undefined; });
    h += '<div class="ncs-rv"><span class="ncs-k2">READY TO SAVE THE CHECK</span><div class="ncs-tiles"><span class="g"><b>' + auto + '</b><small>agreed</small></span><span class="g"><b>' + settled + '</b><small>looked at</small></span><span class="r"><b>' + open.length + '</b><small>still to settle</small></span></div>'
      + open.map(function (x) { var i = look.indexOf(x); return '<button type="button" class="ncs-rr" onclick="_ncs.cix[\'' + key + '\']=' + i + ';ndRender()"><span class="ncs-rn" style="background:' + ncsCol(i) + '">' + (i + 1) + '</span><span><b>' + ncsE(x.id + ' · ' + ndCpTextL(x.id)) + '</b><small class="r">' + ncsE(ncsCmpKind(x).toLowerCase()) + ' — choose an answer</small></span><i class="ti ti-chevron-right"></i></button>'; }).join('')
      + '<span class="ncs-dim">Agreed Met closes by itself. Not met and Partly become gaps the lead turns into actions.</span></div>';
  } else {
    var x = look[ix], col = ncsCol(ix), bg = NCS_BG[col], its = ndCt(x.id).items, v = cur(x), a = (_nd.actions || {})[x.id];
    h += '<div class="ncs-sl" id="ncs-sl" style="--c:' + col + ';--b:' + bg + '"><i class="ncs-bar"></i><div class="ncs-top"><span class="ncs-n">' + (ix + 1) + '</span><div><span class="ncs-kk">' + ncsE(x.id + ' · ' + ncsCmpKind(x)) + '</span><b>' + ncsE(ndCpTextL(x.id)) + '</b></div></div><div class="ncs-bd">';
    if (x.re && a && a.fixed) h += '<div class="ncs-note b">Marked fixed by ' + ncsE(ndName(a.fixed.by)) + (a.fixed.day ? ' on Day ' + a.fixed.day : '') + (a.fixed.note ? ' — “' + ncsE(a.fixed.note) + '”' : '') + '.</div>';
    var mk = function (t) { return t === 1 ? '<i class="ncs-mk y">✓</i>' : t === 0 ? '<i class="ncs-mk n">✗</i>' : '<i class="ncs-mk">–</i>'; };
    if (its.length && x.sc.length) {
      var order = []; for (var k = 0; k < its.length; k++) order.push(k); order.sort(function (p, q2) { return (x.dk.indexOf(q2) >= 0) - (x.dk.indexOf(p) >= 0); });
      var show = order.filter(function (k2) { return x.re || x.kind !== 'met' || x.dk.indexOf(k2) >= 0 || k2 < 4; }).slice(0, x.re ? its.length : 8);
      h += '<div class="ncs-grid"><div class="ncs-gh"><span></span>' + x.sc.map(function (s2) { return '<span title="' + ncsE(ndName(s2.m)) + '">' + tag[s2.m] + '</span>'; }).join('') + '</div>'
        + show.map(function (k2) { return '<div class="ncs-gr' + (x.dk.indexOf(k2) >= 0 ? ' d' : '') + '"><span>' + ncsE(ndItemTxt(its[k2])) + '</span>' + x.sc.map(function (s2) { var raw = String(s2.t || ''); return raw.charAt(k2) === 'q' ? '<i class="ncs-mk q">?</i>' : mk(ndTk(raw, its.length)[k2]); }).join('') + '</div>'; }).join('')
        + (its.length > show.length ? '<span class="ncs-dim">+ ' + (its.length - show.length) + ' more — the cards agree</span>' : '') + '</div>';
    } else h += '<div class="ncs-grid">' + x.sc.map(function (s2) { var rr = s2.r === 'ns' ? { t: 'Not sure' } : ndReason(s2.r); return '<div class="ncs-gr"><span><b>' + tag[s2.m] + '</b> ' + ncsE(ndName(s2.m)) + '</span><i class="ncs-sc s' + s2.s + '">' + (s2.r === 'ns' ? 'Not sure' : ND_SNAME[s2.s]) + '</i></div>'; }).join('') + '</div>';
    var said = x.sc.filter(function (s2) { return s2.note || (s2.r && s2.r !== 'ns'); }).map(function (s2) { var rr = ndReason(s2.r); return nxFirst(s2.m) + ': ' + (s2.note ? '“' + s2.note + '”' : rr ? rr.t.toLowerCase() : ''); });
    if (said.length) h += '<span class="ncs-said">' + ncsE(said.join(' · ')) + '</span>';
    if (x.re) {
      var hw = _ncs.how[x.id] || '';
      h += '<span class="ncs-k2">HOW DID YOU CHECK?</span><div class="ncs-via">' + [['saw', 'Saw it myself'], ['video', 'Video call'], ['photo', 'Photo sent']].map(function (p) { return '<button type="button" class="' + (hw === p[0] ? 'on' : '') + '" onclick="_ncs.how[\'' + x.id + '\']=\'' + p[0] + '\';ndKeepScroll()">' + p[1] + '</button>'; }).join('') + '</div>'
        + '<span class="ncs-k2">YOUR ANSWER</span><div class="ncs-3">' + [[2, 'Looks right · Met'], [1, 'Partly'], [0, 'Doubtful · Not met']].map(function (p) { return '<button type="button" class="s' + p[0] + (v === p[0] ? ' on' : '') + '" onclick="ncsPick(\'' + dept + '\',' + day + ',\'' + x.id + '\',' + p[0] + ')">' + p[1] + '</button>'; }).join('') + '</div>';
    } else {
      h += '<span class="ncs-k2">YOUR DECISION</span><div class="ncs-3">' + [[2, 'Met'], [1, 'Partly'], [0, 'Not met']].map(function (p) { return '<button type="button" class="s' + p[0] + (v === p[0] ? ' on' : '') + '" onclick="ncsPick(\'' + dept + '\',' + day + ',\'' + x.id + '\',' + p[0] + ')">' + p[1] + '</button>'; }).join('') + '</div>'
        + (toLead && x.kind === 'diff' ? '<button type="button" class="ncs-lk' + (v === 'esc' ? ' on' : '') + '" onclick="ncsPick(\'' + dept + '\',' + day + ',\'' + x.id + '\',\'esc\')">' + (v === 'esc' ? 'Sent to ' + ncsE(nxFirst(ndLead(dept))) + ' (lead) to decide' : 'Not sure? Send it to ' + ncsE(nxFirst(ndLead(dept))) + ' (lead) to decide') + '</button>' : '');
    }
    h += '<button type="button" class="ncs-how" onclick="ncsHow(\'' + x.id + '\')"><i class="ti ti-info-circle"></i> How to check this</button></div></div>';
  }
  var prev = ix > 0 ? '<button type="button" class="ncs-b" onclick="_ncs.cix[\'' + key + '\']=' + (ix - 1) + ';ndRender()">‹ Back</button>' : '<button type="button" class="ncs-b" disabled>‹ Back</button>';
  var nxt = ix < n ? '<button type="button" class="ncs-b o" onclick="_ncs.cix[\'' + key + '\']=' + (ix + 1) + ';ndRender()">' + (ix === n - 1 ? 'Finish ›' : 'Next ›') + '</button>'
    : '<button type="button" class="ncs-b p"' + (settled < n ? ' disabled' : '') + ' onclick="ncsCheckDone(\'' + dept + '\',' + day + ')">' + (settled < n ? (n - settled) + ' still to settle' : 'Save the check') + '</button>';
  return h + '<div class="ncs-sp"></div><div class="ncs-ft full">' + prev + nxt + '</div></div>';
}
function ncsPick(dept, day, id, v) { var key = ncsKey(dept, day), S = ndSelOf(dept, day); S[id] = v; delete S['ft#' + id]; var i = _ncs.cix[key]; ndRender(); setTimeout(function () { if (_ncs.cix[key] === i) { _ncs.cix[key] = i + 1; ndRender(); } }, 350); }
function ncsCheckDone(dept, day) { ndCheckDone(dept, day); }
// a re-check keeps how it was checked (rc.how)
(function () { if (typeof ndRecheckUp !== 'function') return; var o = ndRecheckUp; ndRecheckUp = function (up, id, s) { var r = o.apply(this, arguments); try { var k = 'sc_dactions/' + _nd.code + '/' + id + '/rc'; if (up[k] && _ncs.how[id]) up[k].how = _ncs.how[id]; } catch (e) {} return r; }; })();

// ── E5: actions, one per slide ──
function ncsActs() { try { var A = _nd.actions || {}, td = ndToday(), acts = ndMyActions(); return acts.slice().sort(function (x, y) { var ux = A[x].due < td ? 0 : 1, uy = A[y].due < td ? 0 : 1; return (ux - uy) || String(A[x].due).localeCompare(String(A[y].due)); }); } catch (e) { return []; } }
function ncsActOpen(id) { var L = ncsActs(), i = L.indexOf(id); _ncs.aix = i < 0 ? 0 : i; _nd.screen = 'acts'; _nd.card = null; ndRender(); try { window.scrollTo(0, 0); } catch (e) {} }
function ncsActClose() { _nd.screen = null; ndRender(); }
function ncsFound(id, a) {   // what the baseline (or the day the gap was found) showed, from the cards
  var o = typeof nxOrigin === 'function' ? nxOrigin(id, a) : null; if (!o) return null;
  var cards = ndPc(a.dept, o), f = (ndRes(a.dept, o).f || {})[id], who = [], said = '';
  Object.keys(cards).forEach(function (m) { var c = cards[m] || {}; if (c.done && (c.s || {})[id] !== undefined && (c.s || {})[id] < 2) { who.push(nxFirst(m)); if (!said) { var rr = (c.r || {})[id] === 'ns' ? { t: 'Not sure' } : ndReason((c.r || {})[id]); said = (c.note || {})[id] || (rr ? rr.t : ''); } } });
  var miss = typeof ndMissed === 'function' ? ndMissed(id, a.dept, o) : [], its = ndCt(id).items;
  var txt = (miss.length && its.length ? 'Not in place: ' + miss.map(function (k) { return ndItemTxt(its[k - 1] || { t: '' }); }).filter(Boolean).slice(0, 4).join(', ') + '. ' : '') + (said ? '“' + said + '” ' : '') + (who.length ? 'Answered by ' + who.join(' & ') + ' on Day ' + o + '.' : 'Day ' + o + '.');
  return { s: f === undefined ? 0 : f, t: txt };
}
function ncsActsHTML() {
  var L = ncsActs(), A = _nd.actions || {}, me = ndMob(), n = L.length;
  var h = '<div class="nx-ph"><div class="nx-ph-in" style="padding-bottom:12px"><div class="nx-ph-r"><button type="button" class="nx-ib" aria-label="Back" onclick="ncsActClose()"><i class="ti ti-arrow-left"></i></button><h1>' + (ndIsInCharge(me) ? 'Actions' : 'My actions') + '</h1><span class="nd-qb" id="nd-q" hidden></span><span class="nx-chip t">Day ' + Math.min(ndDay(), _nd.cfg.days) + '</span></div></div></div><div class="nx ncs">';
  if (!n) return h + '<div class="nx-card"><div class="nx-empty"><i class="ti ti-circle-check"></i>No actions for you right now.</div></div></div>';
  var ix = Math.min(_ncs.aix || 0, n - 1), id = L[ix], a = A[id] || {}, col = ncsCol(ix + 3), bg = NCS_BG[col], stp = typeof ndActSteps === 'function' ? ndActSteps(id, a) : { steps: a.how };
  var W3 = ncsWin(n, ix), dots = L.map(function (x, i) { if (i < W3[0] || i >= W3[1]) return ''; return '<button type="button" class="ncs-dot' + (i === ix ? ' on' : '') + '" style="background:' + (i === ix ? ncsCol(i + 3) : i < ix ? '#2E8B57' : '#DCE4E1') + '" aria-label="Action ' + (i + 1) + '" onclick="_ncs.aix=' + i + ';ndRender()">' + (i === ix ? i + 1 : '') + '</button>'; }).join('');
  h += '<div class="ncs-dots"><div class="ncs-dl">' + ncsDotsWrap(dots, n, ix) + '</div><span class="ncs-dim" style="flex:none">Action ' + (ix + 1) + ' of ' + n + '</span></div>';
  var over = a.due < ndToday(), fd = ncsFound(id, a), vu = ndVideoUrl(id), ck = ndChecker(a.dept), myPart = !!(a.owners && a.owners[me] && !(a.dn || {})[me]);
  var canFix = a.status === 'open' && (a.owners ? myPart || ndIsInCharge(me) : (a.owner === me || ndIsInCharge(me))), nOw = a.owners ? Object.keys(a.owners).length : 0, nDn = a.owners ? Object.keys(a.dn || {}).filter(function (m) { return a.owners[m]; }).length : 0;
  h += '<div class="ncs-sl" id="ncs-sl" style="--c:' + col + ';--b:' + bg + '"><i class="ncs-bar"></i><div class="ncs-top"><span class="ncs-n">' + (ix + 1) + '</span><div><span class="ncs-kk">' + ncsE(id + ' · ' + ndDeptDef(a.dept).name.toUpperCase()) + '</span><b>' + ncsE(ndCpTextL(id)) + '</b></div>'
    + ncsVidBtn(id) + '</div><div class="ncs-bd">';
  if (fd) h += '<span class="ncs-k2">WHAT THE CARDS FOUND</span><div class="ncs-fd"><span class="ncs-tag">' + ND_SNAME[fd.s] + '</span><span>' + ncsE(fd.t) + '</span></div>';
  h += '<div class="ncs-wh"><span class="ncs-k2">WHAT TO DO</span><span class="ncs-due' + (over ? ' r' : '') + '">' + (over ? 'OVERDUE · ' : 'DUE ') + ncsE(ndShortDate(a.due).toUpperCase()) + '</span></div>'
    + '<span class="ncs-do">' + ncsE(stp.steps || a.how) + '</span>'
    + '<span class="ncs-dim">' + ncsE(a.owners ? 'Each staff member · ' + nDn + ' of ' + nOw + ' done' : (a.owner === me ? 'Assigned to you' : 'Assigned to ' + ndName(a.owner)) + ' by ' + (a.level === 'sup' ? 'the Facility Supervisor' : (a.byName || ndName(a.by)) + ' (lead)') + ' · ' + ndDeptDef(a.dept).name) + '</span>'
    + '<div class="ncs-see"><i class="ti ti-search"></i><span><b>' + ncsE(nxFirst(ck) || 'The checker') + ' will ask to see:</b> ' + ncsE(stp.ev || a.ev || String((_nd.byId[id] || [])[7] || '').trim() || 'that it is in place.') + '</span></div>';
  if (a.status === 'fixed') h += '<div class="ncs-note b">Marked fixed — ' + ncsE(nxFirst(ck)) + ' re-checks it on the next card.</div>';
  h += '</div></div>';
  var nx2 = ix < n - 1 ? '_ncs.aix=' + (ix + 1) + ';ndRender()' : 'ncsActClose()';
  return h + '<div class="ncs-sp"></div><div class="ncs-ft full"><button type="button" class="ncs-b" onclick="' + nx2 + '">Not done yet</button>'
    + (canFix ? '<button type="button" class="ncs-b p" onclick="ncsFix(\'' + id + '\')">' + (myPart && nOw - nDn > 1 ? 'My part is done' : 'Done — mark fixed') + '</button>' : '<button type="button" class="ncs-b o" onclick="' + nx2 + '">Next ›</button>') + '</div></div>';
}
async function ncsFix(id) { var before = ((_nd.actions || {})[id] || {}).status; await ndFixAction(id); if (_nd.screen === 'acts') ndRender(); }
function ncsActRowHTML(id) {   // Today › My actions: a short row that opens the slides
  var a = (_nd.actions || {})[id]; if (!a) return '';
  var over = a.status === 'open' && a.due < ndToday();
  return '<button type="button" class="nx-li ncs-arow" onclick="ncsActOpen(\'' + id + '\')"><i class="ti ti-tools ' + (over ? 'r' : 'a') + '"></i><span><b>' + ncsE(ndCpTextL(id)) + '</b><small>' + ncsE(id + ' · ' + ndDeptDef(a.dept).name + ' · ' + (over ? 'overdue · was due ' : 'due ') + ndShortDate(a.due) + (a.owner !== ndMob() && !a.owners ? ' · ' + nxFirst(a.owner) : '')) + '</small></span><i class="ti ti-chevron-right" style="width:auto;height:auto;background:none;color:#94A3B8;font-size:16px"></i></button>';
}

// ── swipe on a slide ──
(function () {
  var x0 = null, y0 = null;
  document.addEventListener('touchstart', function (e) { var s = e.target.closest && e.target.closest('#ncs-sl'); if (!s || e.touches.length !== 1) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (x0 === null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    var ft = document.querySelector('.ncs-ft'); if (!ft) return; var b = ft.querySelectorAll('.ncs-b');
    var btn = dx < 0 ? b[1] : b[0]; if (btn && !btn.disabled && !(dx < 0 && btn.classList.contains('p'))) btn.click();
  }, { passive: true });
})();

// ── wiring ──
(function () {
  if (typeof ndReason === 'function') { var r0 = ndReason; ndReason = function (k) { return k === 'ns' ? { k: 'ns', t: 'Not sure' } : r0.apply(this, arguments); }; }
  if (typeof ndDayCardHTML === 'function') { var oD = ndDayCardHTML; ndDayCardHTML = function (dept, day) {
    try {
      var me = ndMob(), key = ncsKey(dept, day), today = ndDay();
      if (ncsOn() && ndFills(dept, me) && !_ncs.list[key]) { var ids = ndMyIds(dept, day, me); if (ids.length) {
        var plan = ndDayIds(dept, day), c = ndPc(dept, day)[me] || {}, locked = !!ndRes(dept, day).chk || day > today || ndGradLocked(day);
        return ncsStaffHTML(dept, day, ids, c, locked); } }
      if (ncsOn() && ndFills(dept, me) && _ncs.list[key]) return '<button type="button" class="ncs-back" onclick="ncsList(\'' + dept + '\',' + day + ',0)"><i class="ti ti-layout-cards"></i> One checkpoint at a time</button>' + oD.apply(this, arguments);
    } catch (e) { console.warn('[NCS]', e); }
    return oD.apply(this, arguments); }; }
  if (typeof ndCardHTML === 'function') { var oC = ndCardHTML; ndCardHTML = function () {
    try { var c = _nd.card, me = ndMob(), key = ncsKey(c.dept, c.day), res = ndRes(c.dept, c.day), inn = ndCardsIn(c.dept, c.day);
      var can = c.mode === 'check' && ndCanCheck(c.dept, me) && !res.chk && !_nd.view;
      if (can && inn.done.length && !_ncs.clist[key]) return ncsCheckHTML(c.dept, c.day);
      if (can && _ncs.clist[key]) return oC.apply(this, arguments).replace('<div class="nx">', '<div class="nx"><button type="button" class="ncs-back" onclick="_ncs.clist[\'' + key + '\']=0;ndRender()"><i class="ti ti-layout-cards"></i> Only what needs a look, one at a time</button>');
    } catch (e) { console.warn('[NCS]', e); }
    return oC.apply(this, arguments); }; }
  if (typeof nxActCard === 'function') { var oA = nxActCard; nxActCard = function (id) { try { if (ncsOn() && _ncs.inTabs) return ncsActRowHTML(id); } catch (e) {} return oA.apply(this, arguments); }; }
  if (typeof nxTabsHTML === 'function') { var oT = nxTabsHTML; nxTabsHTML = function () { _ncs.inTabs = true; try { return oT.apply(this, arguments); } finally { _ncs.inTabs = false; } }; }
  if (typeof nxGoCp === 'function') { var oG = nxGoCp; nxGoCp = function (dept, day, id) {   // Today › To do today: open that checkpoint's slide
    try { if (ncsOn() && ndFills(dept, ndMob())) { var i = ndMyIds(dept, day, ndMob()).indexOf(id); if (i >= 0) { _ncs.ix[ncsKey(dept, day)] = i; _ncs.list[ncsKey(dept, day)] = false; ndGoCard(dept, day); return; } } } catch (e) {}
    return oG.apply(this, arguments); }; }
  if (typeof ndRender === 'function') { var oR = ndRender; ndRender = function () {
    var app = document.getElementById('nf-dept-app');
    if (app && _nd && _nd.screen === 'acts' && !_nd.card) { try { app.innerHTML = ncsActsHTML(); ndQBadge(); return; } catch (e) { console.warn('[NCS]', e); _nd.screen = null; } }
    var r = oR.apply(this, arguments); try { var ov = document.getElementById('ncs-ov'); if (ov && !document.getElementById('ncs-sl')) ov.remove(); } catch (e) {} return r; }; }
})();
