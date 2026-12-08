// ══════════════════════════════════════════════════════════════
// UPHC / PHC / CHC IMPLEMENTATION WITH LINES AND KNOWLEDGE QUESTIONS (approved 1 Dec 2026, canvas H1–H5)
//   H1 a line's fix: what each line found, your fix (HealSol's How to fix for that line), what the checker will ask to see
//   H2 a question got wrong: learn it — your answer, the right answer, why, and one more to try ("I have learnt it")
//   H3 the lead assigns one fix per line not in place, to the person who answers it; a question to everyone who got it wrong
//      action.lp = {mob: "1,4"} (the first item of each line, 1-based) · owners = everyone with a part · dn = parts done
//   H4 the re-check asks only the lines that were not in place (the rest carry their answer) and a question on the same topic
//   H5 Content Manager: How to fix per line (fix[k]) and Why (y) / a second question (alt) for each question — lines-cm.js
// ══════════════════════════════════════════════════════════════
var _ndlTry = {};
function ndlGroups(id) {   // the lines of a checkpoint: {k0, ks[], it} — a list is one line
  var its = ndCt(id).items, G = [];
  its.forEach(function (it, k) { if (ndlList(it.k) && k > 0 && its[k - 1].g === it.g && its[k - 1].k === it.k) G[G.length - 1].ks.push(k); else G.push({ k0: k, ks: [k], it: it }); });
  return G;
}
function ndlRight(it) { return 'abcde'.charAt(+it.a || 0); }
function ndlGroupLabel(g) { var it = g.it; return it.k === 'mcq' ? ndlT('Question · ', 'प्रश्न · ') + ndlT((it.tp || [])[0] || 'Knowledge', (it.tp || [])[1]) : ndlList(it.k) ? ndlT(it.g || '', it.gh) : ndlT(it.t, it.h); }
// the answers given on a day (done cards): {mob: x}
function ndlXs(id, dept, day) { var cards = ndPc(dept, day), out = {}; Object.keys(cards).forEach(function (m) { var c = cards[m] || {}; if (c.done && !c.absent && (c.x || {})[id]) out[m] = String(c.x[id]); }); return out; }
// what each line found on a day: [{g, miss: bool, bad: [item names], wrong: {mob: ch}, txt}]
function ndlFound(id, dept, day) {
  var miss = (typeof ndMissed === 'function' ? ndMissed(id, dept, day) : []).map(function (k) { return k - 1; }), X = ndlXs(id, dept, day);
  return ndlGroups(id).map(function (g) {
    var it = g.it, bad = g.ks.filter(function (k) { return miss.indexOf(k) >= 0; }), r = { g: g, miss: bad.length > 0, bad: bad, wrong: {}, txt: '' };
    if (it.k === 'mcq') { Object.keys(X).forEach(function (m) { var ch = X[m].charAt(g.k0); if (ch && ch !== '-' && ndlVal(it, ch) !== 1) r.wrong[m] = ch; }); r.txt = ndlT('Did not know: ', 'नहीं पता: ') + ndlT((it.tp || [])[0] || 'the question', (it.tp || [])[1]); }
    else if (ndlList(it.k)) { var W = NDL_ITEM[it.k] || NDL_ITEM.yn, nm = function (k) { var x = ndCt(id).items[k]; return ndlT(x.t, x.h); };
      r.items = bad.map(nm); r.okItems = g.ks.filter(function (k) { return bad.indexOf(k) < 0; }).map(nm); r.neg = ndlT(W[1][0], W[1][1]); r.txt = r.items.join(' · ') + (r.items.length ? ' — ' + r.neg : ''); }
    else if (it.k === 'sample') { var vals = Object.keys(X).map(function (m) { return +X[m].charAt(g.k0); }).filter(function (v) { return !isNaN(v); }); r.txt = vals.length ? ndlT(Math.min.apply(null, vals) + ' of 5 records', '5 में से ' + Math.min.apply(null, vals) + ' रिकॉर्ड') : ''; }
    return r;
  });
}
function ndlFoundShort(f) { return f.g.it.k === 'mcq' ? f.txt : ndlList(f.g.it.k) ? (f.items || []).join(' · ') : ndlGroupLabel(f.g) + (f.txt ? ' · ' + f.txt : ''); }
// H3: who fixes each line that was not in place
function ndlParts(id, dept, day) {
  var F = ndlFound(id, dept, day), staff = ndStaff(), X = ndlXs(id, dept, day), lp = {}, lead = ndLead(dept) || ndMob();
  var add = function (m, k) { if (!m) return; lp[m] = lp[m] ? lp[m] + ',' + k : String(k); };
  F.forEach(function (f) {
    if (!f.miss) return; var it = f.g.it, k = f.g.k0 + 1;
    if (it.k === 'mcq') { var W = Object.keys(f.wrong); if (!W.length) W = Object.keys(X); if (!W.length) W = [lead]; W.forEach(function (m) { add(m, k); }); return; }
    var notIn = Object.keys(X).filter(function (m) { return f.g.ks.some(function (k2) { var ch = X[m].charAt(k2); return ch && ch !== '1' && ch !== '-'; }); });   // who found it not in place
    var who = Object.keys(X).filter(function (m) { return it.o && ndRole(m) === it.o; })[0] || (it.o ? Object.keys(staff).filter(function (m) { return ndRole(m) === it.o; })[0] : '') || notIn[0] || Object.keys(X)[0] || lead;
    add(who, k);
  });
  return lp;
}
function ndlFixSteps(id, k) { var f = typeof ndFix === 'function' ? ndFix(id, k) : null; return f ? f : null; }
function ndlHowText(id, lp) {   // the action's text (stored), in English, line by line
  var its = ndCt(id).items, seen = {}, out = [];
  Object.keys(lp).forEach(function (m) { String(lp[m]).split(',').forEach(function (k) { if (seen[k]) return; seen[k] = 1; var it = its[+k - 1]; if (!it) return; var e = typeof ndFixEntry === 'function' ? ndFixEntry(id, +k) : null;
    out.push(it.k === 'mcq' ? 'Learn: ' + ((it.tp || [])[0] || it.t) : (ndlList(it.k) ? it.g : it.t) + (e && e.f ? ' — ' + String(e.f).replace(/\n/g, ' ') : ' — put it in place')); }); });
  return out.join('\n').slice(0, 1500) || 'Put the missing lines in place';
}
function ndlMyKs(a, me) { if (a.lp) return String(a.lp[me] || '').split(',').filter(Boolean).map(Number); return []; }
function ndlLearnOnly(id, a, me) { var ks = ndlMyKs(a, me), its = ndCt(id).items; return ks.length > 0 && ks.every(function (k) { return (its[k - 1] || {}).k === 'mcq'; }); }

// ── H1 / H2: the action card ──
function ndlStepsHTML(t) { var L = String(t || '').split(/\n+|(?:^|\s)\d+[.)]\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
  if (L.length < 2) return '<span class="ncs-do">' + ndlE(t) + '</span>';
  return '<ol class="ndl-st">' + L.map(function (x) { return '<li>' + ndlE(x) + '</li>'; }).join('') + '</ol>'; }
function ndlTry(id, k, j) { _ndlTry[id + '|' + k] = j; ndKeepScroll(); }
function ndlLearnHTML(id, k, myCh) {
  var it = ndCt(id).items[k - 1], r = +it.a || 0, h = '<div class="ndl-learn">';
  h += '<span class="ncs-k2">' + ndlE(ndlT('THE QUESTION', 'प्रश्न')) + '</span><span class="ndl-txt">' + ndlE(ndlT(it.t, it.h)) + '</span>';
  var mine = myCh && myCh !== '-' ? ('abcdeABCDE'.indexOf(myCh) % 5) : -1;
  if (mine >= 0 && mine !== r && it.opts[mine]) h += '<span class="ndl-ans n">✗ ' + ndlE(ndlT(it.opts[mine][0], it.opts[mine][1])) + ' — ' + ndlE(ndlT('your answer', 'आपका उत्तर')) + '</span>';
  else if (myCh === 'q') h += '<span class="ndl-ans n">✗ ' + ndlE(ndlT('You did not know', 'आपको नहीं पता था')) + '</span>';
  h += '<span class="ndl-ans y">✓ ' + ndlE(ndlT(it.opts[r][0], it.opts[r][1])) + ' — ' + ndlE(ndlT('the right answer', 'सही उत्तर')) + '</span>';
  if (it.y && (it.y[0] || it.y[1])) h += '<span class="ncs-k2">' + ndlE(ndlT('WHY', 'क्यों')) + '</span><div class="ndl-why">' + ndlE(ndlT(it.y[0], it.y[1])) + '</div>';
  var A = it.alt; if (A && A.t && (A.opts || []).length) {
    var pick = _ndlTry[id + '|' + k], ra = +A.a || 0;
    h += '<span class="ncs-k2">' + ndlE(ndlT('TRY ONE MORE', 'एक और कोशिश')) + '</span><span class="ndl-txt">' + ndlE(ndlT(A.t, A.h)) + '</span>'
      + A.opts.map(function (o, j) { var st = pick === undefined ? '' : j === ra ? ' ok' : j === pick ? ' no' : ''; return '<button type="button" class="ndl-opt' + st + '" onclick="ndlTry(\'' + id + '\',' + k + ',' + j + ')">' + (st === ' ok' ? '✓' : st === ' no' ? '✗' : '○') + ' ' + ndlE(ndlT(o[0], o[1])) + (st === ' ok' && pick === j ? ' — ' + ndlE(ndlT('right!', 'सही!')) : '') + '</button>'; }).join('');
  }
  return h + '<span class="ncs-dim">' + ndlE(ndlT('On the re-check you are asked a question on ', 'दोबारा जाँच में आपसे इस विषय पर फिर प्रश्न पूछा जाएगा: ') + ndlT((it.tp || [])[0] || '', (it.tp || [])[1]) + (ndlHi() ? '' : ' again.')) + '</span></div>';
}
function ndlActBodyHTML(id, a) {
  var me = ndMob(), o = typeof nxOrigin === 'function' ? nxOrigin(id, a) : null, F = o ? ndlFound(id, a.dept, o) : [], X = o ? ndlXs(id, a.dept, o) : {};
  var mine = ndlMyKs(a, me), ic = ndIsInCharge(me), its = ndCt(id).items, ck = ndChecker(a.dept), h = '';
  if (!a.lp && (a.owner === me || ic)) mine = F.filter(function (f) { return f.miss; }).map(function (f) { return f.g.k0 + 1; });
  if (F.length) {
    var bad = F.filter(function (f) { return f.miss; }), ok = F.filter(function (f) { return !f.miss; });
    h += '<span class="ncs-k2">' + ndlE(ndlT('WHAT THE BASELINE FOUND · DAY ', 'बेसलाइन में क्या मिला · दिन ') + o) + '</span><div class="ndl-fd">'
      + bad.map(function (f) { var y = mine.indexOf(f.g.k0 + 1) >= 0, sub = [f.neg || '', y ? ndlT('Yours', 'आपका') : ''].filter(Boolean).join(' · '); return '<div class="ndl-fr n"><i>✗</i><span><b>' + ndlE(ndlFoundShort(f)) + '</b>' + (sub ? '<small>' + ndlE(sub) + '</small>' : '') + '</span></div>'; }).join('');
    var okT = []; ok.forEach(function (f) { okT.push(f.g.it.k === 'mcq' ? ndlT((f.g.it.tp || [])[0] || 'question', (f.g.it.tp || [])[1]) : ndlGroupLabel(f.g)); }); bad.forEach(function (f) { (f.okItems || []).forEach(function (t) { okT.push(t); }); });
    h += (okT.length ? '<div class="ndl-fr y"><i>✓</i><span>' + ndlE(ndlT('In place: ', 'पूरा: ') + okT.slice(0, 3).join(' · ') + (okT.length > 3 ? ' +' + (okT.length - 3) : '')) + '</span></div>' : '') + '</div>';
  }
  var over = a.status === 'open' && a.due < ndToday(), ev = [], lines = mine.filter(function (k) { return (its[k - 1] || {}).k !== 'mcq'; }), qs = mine.filter(function (k) { return (its[k - 1] || {}).k === 'mcq'; });
  h += '<div class="ncs-wh"><span class="ncs-k2">' + ndlE(lines.length ? ndlT('YOUR FIX', 'आपका सुधार') : qs.length ? ndlT('LEARN IT', 'इसे सीखें') : ndlT('THE FIX', 'सुधार')) + '</span><span class="ncs-due' + (over ? ' r' : '') + '">' + (over ? ndlE(ndlT('OVERDUE · ', 'देर · ')) : ndlE(ndlT('DUE ', 'तारीख ')) ) + ndlE(ndShortDate(a.due).toUpperCase()) + '</span></div>';
  lines.forEach(function (k) {
    var it = its[k - 1], g = ndlGroups(id).find(function (x) { return x.k0 === k - 1; }) || { it: it }, f = ndlFixSteps(id, k);
    h += '<div class="ndl-part"><b class="ncs-fl">' + ndlE(ndlGroupLabel(g)) + '</b>' + (f ? ndlStepsHTML(f.steps) + (f.tm ? '<span class="ncs-dim">' + ndlE(ndlT('About ', 'लगभग ') + f.tm) + '</span>' : '') : '<span class="ncs-do">' + ndlE(ndlT('Put this in place.', 'इसे पूरा करें।')) + '</span>') + '</div>';
    var e = (f && f.ev) || it.ev; if (e) ev.push(e);
  });
  qs.forEach(function (k) { h += ndlLearnHTML(id, k, (X[me] || '').charAt(k - 1)); });
  if (!mine.length) h += '<span class="ncs-do">' + ndlE(a.how || '') + '</span>';
  var others = a.lp ? Object.keys(a.lp).filter(function (m) { return m !== me; }) : [];
  var why = lines.length && its[lines[0] - 1].o && ndRole(me) === its[lines[0] - 1].o ? ndlT('Assigned to you because you answer this line (', 'आपको दिया गया क्योंकि यह लाइन आप भरते हैं (') + ndRoleLabel(ndRole(me)) + ') · ' : '';
  h += '<span class="ncs-dim">' + ndlE(why + ndlT('set by ', 'तय किया: ') + (a.level === 'sup' ? ndlT('the Facility Supervisor', 'फ़ैसिलिटी सुपरवाइज़र') : (a.byName || ndName(a.by)) + ndlT(' (lead)', ' (लीड)'))) + '</span>';
  if (others.length) h += '<span class="ncs-dim">' + ndlE(ndlT('Other parts: ', 'बाकी हिस्से: ') + others.map(function (m) { return nxFirst(m) + ((a.dn || {})[m] ? ' ✓' : ''); }).join(' · ')) + '</span>';
  var see = ev.slice(0, 3).join('; ') + (qs.length ? (ev.length ? '; ' : '') + ndlT('a question on ', 'इस विषय पर एक प्रश्न: ') + qs.map(function (k) { var it = its[k - 1]; return ndlT((it.tp || [])[0] || '', (it.tp || [])[1]); }).join(', ') : '');
  if (see) h += '<div class="ncs-see"><i class="ti ti-search"></i><span><b>' + ndlE(ndlT((nxFirst(ck) || 'The checker') + ' will ask to see:', (nxFirst(ck) || 'जाँचकर्ता') + ' देखना चाहेंगे:')) + '</b> ' + ndlE(see) + '</span></div>';
  if (a.status === 'fixed') h += '<div class="ncs-note b">' + ndlE(ndlT('Marked fixed — ', 'सुधार हो गया — ') + nxFirst(ck) + ndlT(' re-checks it on the next card.', ' अगले कार्ड पर दोबारा जाँचेंगे।')) + '</div>';
  return h;
}
// H4: on the re-check, the lines in place carry their answer: carry[k] = the answer (or '' = asked again)
function ndlCarry(id, dept, day) {
  try { if (!ndCt(id).lines) return null; var a = (_nd.actions || {})[id]; if (!a || a.status !== 'fixed' || ndRecheckIds(dept, day).indexOf(id) < 0) return null;
    var o = typeof nxOrigin === 'function' ? nxOrigin(id, a) : null; if (!o) return null;
    var F = ndlFound(id, dept, o), its = ndCt(id).items, cy = []; if (!F.some(function (f) { return f.miss; })) return null;
    F.forEach(function (f) { f.g.ks.forEach(function (k) { var it = its[k]; cy[k] = f.bad.indexOf(k) >= 0 ? '' : it.k === 'mcq' ? ndlRight(it) : it.k === 'sample' ? '5' : '1'; }); });   // a list asks again only the entries not in place
    return cy; } catch (e) { return null; }
}
function ndlFixesDoneHTML(id) {
  var a = (_nd.actions || {})[id]; if (!a) return ''; var its = ndCt(id).items, rows = [];
  var lp = a.lp || {}; Object.keys(lp).forEach(function (m) { var ks = String(lp[m]).split(',').filter(Boolean).map(Number), q = ks.every(function (k) { return (its[k - 1] || {}).k === 'mcq'; }), d = (a.dn || {})[m] || (a.fixed && a.fixed.by === m ? a.fixed : null);
    rows.push('<div class="ndl-fr ' + (d ? 'y' : 'a') + '"><i>' + (d ? '✓' : '…') + '</i><span>' + ndlE(nxFirst(m) + ' · ' + (q ? ndlT('learnt it', 'सीख लिया') : ndlT('marked the fix done', 'सुधार पूरा किया')) + (d && d.at ? ' · ' + ndShortDate(String(d.at).slice(0, 10)) : '')) + '</span></div>'); });
  if (!rows.length && a.fixed) rows.push('<div class="ndl-fr y"><i>✓</i><span>' + ndlE(nxFirst(a.fixed.by) + ndlT(' marked it fixed', ' ने सुधार पूरा किया') + (a.fixed.note ? ' · “' + a.fixed.note + '”' : '')) + '</span></div>');
  return '<div class="ndl-rc"><span class="ncs-k2">' + ndlE(ndlT('RE-CHECK · ONLY WHAT WAS NOT IN PLACE', 'दोबारा जाँच · केवल जो पूरा नहीं था')) + '</span>' + rows.join('') + '</div>';
}

// ── wiring ──
(function () {
  // a missed question reads "Did not know: <topic>" wherever missed things are listed (results, compare, history)
  if (typeof ndItemTxt === 'function') { var oT = ndItemTxt; ndItemTxt = function (it) { if (it && it.k === 'mcq') return ndlT('Did not know: ', 'नहीं पता: ') + ndlT((it.tp || [])[0] || 'the question', (it.tp || [])[1]); if (it && ndlList(it.k) && it.g) return ndlT(it.t, it.h); return oT.apply(this, arguments); }; }
  // H3: the ready-made action splits into one part per line not in place
  if (typeof ndSuggest === 'function') { var oS = ndSuggest; ndSuggest = function (id, dept, day) {
    var s = oS.apply(this, arguments);
    try { if (!ndCt(id).lines) return s; var lp = ndlParts(id, dept, day), ms = Object.keys(lp); if (!ms.length) return s;
      var due = s.due; Object.keys(lp).forEach(function (m) { String(lp[m]).split(',').forEach(function (k) { var e = typeof ndFixEntry === 'function' ? ndFixEntry(id, +k) : null; if (e && e.tm) { var d = ndAddDays(ndToday(), ndDueDays(e.tm)); if (d > due) due = d; } }); });
      return Object.assign({}, s, { how: ndlHowText(id, lp), owner: ms[0], lp: lp, due: due, each: false, src: null, k: null }); } catch (e) { return s; } }; }
  if (typeof ndAssignUp === 'function') { var oA = ndAssignUp; ndAssignUp = function (up, id, dept, x) {
    oA.apply(this, arguments);
    try { var r = up['sc_dactions/' + _nd.code + '/' + id]; if (!r || !x.lp) return; var ms = Object.keys(x.lp); r.lp = x.lp; r.owner = ms[0];
      var ks = {}; ms.forEach(function (m) { String(x.lp[m]).split(',').forEach(function (k) { ks[k] = 1; }); }); r.k = Object.keys(ks).sort(function (p, q) { return p - q; }).join(',');
      if (ms.length > 1) { r.owners = {}; ms.forEach(function (m) { r.owners[m] = true; }); } else delete r.owners; } catch (e) {} }; }
  // the lead changes who fixes each line (one question per line, then the due date)
  if (typeof ndAssign === 'function') { var oG = ndAssign; ndAssign = async function (id) {
    try { var r0 = _nd.byId[id]; if (!r0 || _nd.view === 'sup' || !ndCt(id).lines) return oG.apply(this, arguments);
      await ndFixReady(); var dept = r0[1], it0 = ndUnassigned(ndMob()).find(function (x) { return x.id === id; }), a = (_nd.actions || {})[id], day = it0 ? it0.day : (a ? nxOrigin(id, a) : ndDay());
      var sug = ndSuggest(id, dept, day); if (!sug.lp) return oG.apply(this, arguments);
      var staff = ndStaff(), opts = Object.keys(staff).map(function (m) { return { value: m, label: (staff[m].name || m) + ' · ' + ndRoleLabel(staff[m].role || _nd.cfg.inCharge) }; });
      var its = ndCt(id).items, F = ndlFound(id, dept, day).filter(function (f) { return f.miss; }), fields = [], qtxt = [];
      F.forEach(function (f) { var k = f.g.k0 + 1, who = Object.keys(sug.lp).filter(function (m) { return String(sug.lp[m]).split(',').indexOf(String(k)) >= 0; });
        if (f.g.it.k === 'mcq') { qtxt.push(ndlFoundShort(f) + ' — ' + who.map(nxFirst).join(', ') + ndlT(' learn it', ' इसे सीखेंगे')); return; }
        fields.push({ key: 'k' + k, label: ndlFoundShort(f).slice(0, 90), type: 'select', options: opts, value: who[0] || ndLead(dept) }); });
      fields.push({ key: 'due', label: ndlT('Due date', 'पूरा करने की तारीख़'), type: 'date', value: sug.due || ndAddDays(ndToday(), 7) });
      var r = null; try { r = await scDialog({ title: ndlT('Assign the fixes · ', 'सुधार सौंपें · ') + id, icon: '🔧', message: (typeof ndCpTextL === 'function' ? ndCpTextL(id) : ndCpText(id)) + '\n' + ndlT('Each line goes to the person who answers it — change it if needed.', 'हर लाइन उसी व्यक्ति को जाती है जो उसका जवाब देता है — ज़रूरत हो तो बदलें।') + (qtxt.length ? '\n' + qtxt.join('\n') : ''), fields: fields, okLabel: ndlT('Assign', 'सौंपें'), cancelLabel: ndlT('Cancel', 'रद्द करें') }); } catch (e) { r = null; }
      if (!r || !/^\d{4}-\d{2}-\d{2}$/.test(r.due || '')) return;
      var lp = {}; Object.keys(sug.lp).forEach(function (m) { String(sug.lp[m]).split(',').forEach(function (k) { if ((its[+k - 1] || {}).k === 'mcq') lp[m] = lp[m] ? lp[m] + ',' + k : k; }); });
      fields.forEach(function (fd) { if (fd.key.charAt(0) !== 'k') return; var m = r[fd.key]; if (!/^\d{10}$/.test(m || '')) return; var k = fd.key.slice(1); lp[m] = lp[m] ? lp[m] + ',' + k : k; });
      var up = {}; ndAssignUp(up, id, dept, Object.assign({}, sug, { lp: lp, owner: Object.keys(lp)[0], due: r.due, how: ndlHowText(id, lp) })); ndPut(up); ndToast(ndlT('Fixes assigned.', 'सुधार सौंप दिए गए।'), 'ok'); ndKeepScroll();
    } catch (e) { console.warn('[NDL]', e); return oG.apply(this, arguments); } }; }
  // H1 / H2: the action card shows the lines; "I have learnt it" for a question needs no note
  if (typeof ncsActsHTML === 'function') { var oC = ncsActsHTML; ncsActsHTML = function () {
    var h = oC.apply(this, arguments);
    try { var L = ncsActs(); if (!L.length) return h; var id = L[Math.min(_ncs.aix || 0, L.length - 1)], a = (_nd.actions || {})[id]; if (!a || !ndCt(id).lines) return h;
      var i = h.indexOf('<div class="ncs-bd">'), j = h.indexOf('<div class="ncs-sp"></div>'); if (i < 0 || j < 0) return h;
      h = h.slice(0, i) + '<div class="ncs-bd">' + ndlActBodyHTML(id, a) + '</div></div>' + h.slice(j);
      if (ndlLearnOnly(id, a, ndMob())) h = h.replace(/(<button type="button" class="ncs-b p" onclick="ncsFix\([^"]*\)">)[^<]*/, '$1' + ndlE(ndlT('I have learnt it ›', 'मैंने सीख लिया ›')));
      return h.replace(/(<span class="ncs-kk">[^<]*)/, function (m0) { return m0 + ' · ' + ndlKick(id); });
    } catch (e) { console.warn('[NDL]', e); return h; } }; }
  if (typeof ndFixAction === 'function') { var oF = ndFixAction; ndFixAction = async function (id) {
    try { var a = (_nd.actions || {})[id] || {}, me = ndMob(); if (!ndCt(id).lines || !ndlLearnOnly(id, a, me)) return oF.apply(this, arguments);
      var at = new Date().toISOString(), b = 'sc_dactions/' + _nd.code + '/' + id, up = {};
      var left = a.owners ? Object.keys(a.owners).filter(function (m) { return m !== me && !(a.dn || {})[m]; }) : [];
      if (a.owners && a.owners[me]) up[b + '/dn/' + me] = { at: at, learnt: true };
      if (!left.length) { up[b + '/status'] = 'fixed'; up[b + '/fixed'] = { at: at, by: me, day: ndDay(), note: 'Learnt it' }; }
      ndPut(up); ndToast(left.length ? ndlT('Learnt. ', 'सीख लिया। ') + left.length + ndlT(' more to finish their part.', ' और का हिस्सा बाकी है।') : ndlT('Learnt — you are asked again on the re-check.', 'सीख लिया — दोबारा जाँच में फिर पूछा जाएगा।'), 'ok'); ndKeepScroll();
    } catch (e) { console.warn('[NDL]', e); return oF.apply(this, arguments); } }; }
})();
