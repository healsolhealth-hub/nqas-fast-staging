// ══════════════════════════════════════════════════════════════
// END-LINE DAYS (Days 50–56) — 7 Dec 2026, design "Remaining items" A1–A3
//  • the same one-item-at-a-time carousel as the baseline (sc/bl-simple.js, elOn): each end-line day repeats its
//    baseline day (Day 50 = baseline Day 1 …). Answers start blank — a fresh look — and are saved as blAns on the
//    end-line day's own record, so the Champion's end-line check (sc/checks.js rqEndOpen) and graduation read them.
//  • each line shows the person's baseline answer; each checkpoint its baseline result and the fix, if one was done
//  • a submitted day shows baseline → end-line for that day (A2); Today shows the end-line week in purple (A3)
// ══════════════════════════════════════════════════════════════
function elT(en, hi) { return blsT(en, hi); }
function elE(s) { return blsE(s); }
function elBaseCard(di) { try { return (choState.cards || {})[di - 49] || null; } catch (e) { return null; } }
function elNorm(v) { return v === 0 || v === 1 || v === 2 ? v : null; }
function elValTxt(s, v) {
  if (v == null || v === '') return null;
  if (s.kind === 'mcq') return blsVal(s, v) === 1 ? ['y', elT('answered right', 'सही उत्तर')] : ['n', elT('answered wrong', 'गलत उत्तर')];
  if (s.kind === 'tri') return v === '1' ? ['y', elT('Met', 'पूरा')] : v === '0' ? ['n', elT('Not met', 'पूरा नहीं')] : ['q', elT('Not sure', 'पता नहीं')];
  var x = blsVal(s, v); if (x == null) return null;
  return x >= 0.9999 ? ['y', elT('all met', 'सब पूरा')] : x <= 0 ? ['n', elT('none met', 'कोई पूरा नहीं')] : ['q', Math.round(x * 100) + '%'];
}
function elScLab(v) { v = elNorm(v); return v === 2 ? ['y', elT('Met', 'पूरा')] : v === 1 ? ['q', elT('Partly met', 'आंशिक')] : v === 0 ? ['n', elT('Not met', 'पूरा नहीं')] : null; }
// under each line: what this person answered on the baseline day
function elBaseTag(di, ci, s) {
  var b = elBaseCard(di), A = (b && b.blAns && b.blAns[ci]) || {}, t = elValTxt(s, A[s.id]); if (!t) return '';
  return '<div class="el-bt ' + t[0] + '"><small>' + elE(elT('Baseline', 'बेसलाइन')) + '</small>' + elE(t[1]) + '</div>';
}
// the fix done for a checkpoint in the implementation weeks (own records)
function elFixOf(cpId) {
  try { var P = (typeof _nfFac !== 'undefined' && _nfFac && _nfFac.code === choState.facilityCode && _nfFac.progress && _nfFac.progress[choState.staffMobile]) || null; if (!P) return null; var out = null;
    for (var di = 7; di <= 48; di++) { var r = P['day_' + di]; if (!r || !r.fx) continue; var d = typeof scImplDay === 'function' ? scImplDay(choState.progId, di) : null; if (!d) continue;
      Object.keys(r.fx).forEach(function (k) { var ci = +String(k).replace(/^c/, ''), fx = r.fx[k] || {}; if (fx.st !== 'done' || !d.cps[ci] || d.cps[ci].id !== cpId) return; var vf = (r.fxv || {})['c' + ci]; out = { day: di + 1, ok: !!(vf && vf.ok) }; }); }
    return out; } catch (e) { return null; }
}
function elCpBox(di, ci) {
  var b = elBaseCard(di), cp = (getDay(di).cps || [])[ci] || {}, lab = elScLab(b && b.cpScores ? b.cpScores[ci] : null), fx = elFixOf(cp.id);
  return '<div class="el-cb"><small>' + elE(elT('AT BASELINE · DAY ', 'बेसलाइन पर · दिन ') + (di - 48)) + '</small><div>'
    + (lab ? '<span class="' + lab[0] + '">' + elE(lab[1]) + '</span>' : '<span>' + elE(elT('not answered', 'उत्तर नहीं')) + '</span>')
    + (fx ? '<span class="f">' + elE(elT('Fixed on Day ' + fx.day + (fx.ok ? ' · checked' : ''), 'दिन ' + fx.day + ' को सुधारा' + (fx.ok ? ' · जाँचा गया' : ''))) + '</span>' : '') + '</div>'
    + '<p>' + elE(elT('Look again as if for the first time. Mark what you see today, not what was fixed.', 'पहली बार की तरह फिर देखें। आज जो दिखे वही चुनें, जो सुधारा गया वह नहीं।')) + '</p></div>';
}
// baseline → end-line for one day (my checkpoints)
function elStats(di) {
  var mine = blsMine(di), d = getDay(di), c = getCHOCard(di) || {}, b = elBaseCard(di) || {}, sb = 0, nb = 0, se = 0, ne = 0, met = 0, not = 0, ns = 0, rows = [];
  mine.forEach(function (ci) { var vb = elNorm((b.cpScores || [])[ci]), ve = elNorm((c.cpScores || [])[ci]); if (vb !== null) { sb += vb; nb++; } if (ve !== null) { se += ve; ne++; }
    var A = ((c.blAns || {})[ci]) || {}; blsSlotsMine(d.cps[ci]).forEach(function (s) { if (s.kind !== 'tri') return; var v = A[s.id]; if (v === '1') met++; else if (v === '0') not++; else if (v === '?') ns++; });
    rows.push({ cp: d.cps[ci], b: vb, e: ve }); });
  return { b: nb ? Math.round(sb / (2 * nb) * 100) : null, e: ne ? Math.round(se / (2 * ne) * 100) : null, met: met, not: not, ns: ns, rows: rows, left: rows.filter(function (r) { return r.e !== null && r.e < 2; }).length };
}
function elPill(v) { var l = elScLab(v); return l ? '<span class="el-p ' + l[0] + '">' + elE(l[1]) + '</span>' : '<span class="el-p">—</span>'; }
function elResultHTML(di) {
  var S = elStats(di), g = S.b !== null && S.e !== null ? S.e - S.b : null;
  var rows = S.rows.map(function (r) { return '<div class="el-r"><span class="el-rt"><b>' + elE(r.cp.id || '') + '</b> ' + (typeof getCPText === 'function' ? getCPText(r.cp) : elE(r.cp.t)) + '</span><span class="el-rs">' + elPill(r.b) + '<i>→</i>' + elPill(r.e) + '</span></div>'; });
  return '<div class="el-hero"><small>' + elE(elT('Your ' + S.rows.length + ' checkpoints on Day ' + (di + 1), 'दिन ' + (di + 1) + ' के आपके ' + S.rows.length + ' चेकपॉइंट')) + '</small>'
    + '<div class="el-nums"><span><small>' + elE(elT('Baseline', 'बेसलाइन')) + '</small><b>' + (S.b === null ? '—' : S.b + '%') + '</b></span><i>→</i><span><small>' + elE(elT('End-line', 'एंड-लाइन')) + '</small><b class="big">' + (S.e === null ? '—' : S.e + '%') + '</b></span>'
    + (g !== null ? '<em>' + (g >= 0 ? '+' : '') + g + '</em>' : '') + '</div>'
    + '<p>' + elE(elT(S.met + ' met · ' + S.not + ' not met · ' + S.ns + ' not sure. The Quality Champion checks a sample on Days 57–58.', S.met + ' पूरा · ' + S.not + ' पूरा नहीं · ' + S.ns + ' पता नहीं। क्वालिटी चैंपियन दिन 57–58 में नमूना जाँचेंगे।')) + '</p></div>'
    + '<div class="bls-card el-list"><b>' + elE(elT('By checkpoint · baseline → now', 'चेकपॉइंट अनुसार · बेसलाइन → अब')) + '</b>' + rows.slice(0, 6).join('')
    + (rows.length > 6 ? '<details><summary>' + elE(elT('See all ' + rows.length, 'सभी ' + rows.length + ' देखें')) + '</summary>' + rows.slice(6).join('') + '</details>' : '') + '</div>'
    + (S.left ? '<div class="el-note"><b>' + elE(elT(S.left + ' not fully met', S.left + ' पूरे नहीं')) + '</b> ' + elE(elT('go to your CHO\'s list for the readiness week.', 'तैयारी सप्ताह के लिए CHO की सूची में जाएँगे।')) + '</div>' : '');
}
function elDayDoneShow(di) { try { showToast(elT('Day ' + (di + 1) + ' submitted — your end-line for this day is ready.', 'दिन ' + (di + 1) + ' जमा — इस दिन की एंड-लाइन तैयार।'), 'ok'); window.scrollTo(0, 0); } catch (e) {} }
// Today in the end-line week (A3)
function elTodayHTML(today) {
  var strip = '', open = null, sb = 0, nb = 0, se = 0, ne = 0, ans = 0, tot = 0;
  for (var di = 49; di <= 55; di++) { var c = (choState.cards || {})[di], mine = []; try { mine = blsMine(di); } catch (e) {}
    var done = !!(c && c.taskDone), cls = done ? 'ok' : !mine.length ? 'na' : di === today ? 'now' : di < today ? 'late' : '';
    if (!done && mine.length && di <= today && open === null) open = di;
    strip += '<span class="' + cls + '"><b>' + (di + 1) + '</b><small>' + elE(done ? elT('done', 'पूरा') : !mine.length ? '–' : di === today ? elT('today', 'आज') : di < today ? elT('due', 'बाकी') : '') + '</small></span>';
    if (done) { var S = elStats(di); if (S.b !== null) { sb += S.b * S.rows.length; nb += S.rows.length; } if (S.e !== null) { se += S.e * S.rows.length; ne += S.rows.length; } ans += S.rows.length; } tot += mine.length; }
  var od = open === null ? today : open, n = 0; try { n = blsMine(od).length; } catch (e) {}
  var cta = open === null ? '<button type="button" class="el-cta done" disabled>✓ ' + elE(elT('All end-line days so far are done', 'अब तक के सभी एंड-लाइन दिन पूरे')) + '</button>'
    : '<button type="button" class="el-cta" onclick="nfTab(\'cards\');try{selectDay(' + (od + 1) + ')}catch(e){}">' + elE(elT('Open Day ' + (od + 1) + ' · ' + n + ' checkpoints', 'दिन ' + (od + 1) + ' खोलें · ' + n + ' चेकपॉइंट')) + '</button>';
  var B = nb ? Math.round(sb / nb) : null, E = ne ? Math.round(se / ne) : null;
  var sofar = ans ? '<div class="nf-card el-sofar"><b>' + elE(elT('So far in the end-line', 'अब तक की एंड-लाइन')) + '</b><div><span><small>' + elE(elT('Baseline', 'बेसलाइन')) + '</small><b>' + B + '%</b></span><span class="e"><small>' + elE(elT('End-line', 'एंड-लाइन')) + '</small><b>' + E + '%</b></span><span class="g"><small>' + elE(elT('Gain', 'सुधार')) + '</small><b>' + (E - B >= 0 ? '+' : '') + (E - B) + '</b></span></div><small>' + elE(elT('From the days you have submitted · ' + ans + ' of ' + tot + ' checkpoints', 'जमा किए दिनों से · ' + tot + ' में से ' + ans + ' चेकपॉइंट')) + '</small></div>' : '';
  var nx = function (d, c, en, hi) { return '<div class="el-nx"><span class="' + c + '">' + d + '</span><span>' + elE(elT(en, hi)) + '</span></div>'; };
  return '<div class="el-today" id="el-today"><div class="el-wk"><small>' + elE(elT('DAY ' + (today + 1) + ' / 60 · END-LINE WEEK', 'दिन ' + (today + 1) + ' / 60 · एंड-लाइन सप्ताह')) + '</small><b>' + elE(elT('Look at everything again, as on your baseline days', 'बेसलाइन दिनों की तरह सब कुछ फिर देखें')) + '</b><div class="el-strip">' + strip + '</div>' + cta + '</div>'
    + sofar + '<div class="nf-card el-next">' + nx(57, 'p', 'Days 57–58 · the Quality Champion checks a sample of your end-line', 'दिन 57–58 · क्वालिटी चैंपियन आपकी एंड-लाइन का नमूना जाँचेंगे') + nx(59, 'r', 'Day 59 · final team review with your CHO', 'दिन 59 · CHO के साथ अंतिम टीम समीक्षा') + nx(60, 'r', 'Day 60 · graduation result and certificate', 'दिन 60 · ग्रेजुएशन परिणाम और प्रमाणपत्र') + '</div></div>';
}
(function () {
  if (typeof nfRenderToday !== 'function') return; var o = nfRenderToday;
  nfRenderToday = function () { var r = o.apply(this, arguments);
    try { var today = scb1TodayIdx(), host = document.getElementById('nf-today'); if (host) host.classList.remove('el-on'); if (!elOn(today) || !host) return r;
      var old = document.getElementById('el-today'); if (old) old.remove(); host.classList.add('el-on'); var top = host.querySelector('.nf-top');
      if (top) top.insertAdjacentHTML('afterend', elTodayHTML(today)); else host.insertAdjacentHTML('afterbegin', elTodayHTML(today)); } catch (e) { console.warn('[EL] today', e); }
    return r; };
})();
