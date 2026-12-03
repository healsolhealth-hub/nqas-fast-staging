// ══════════════════════════════════════════════════════════════
// UPHC / PHC / CHC LINES AND KNOWLEDGE QUESTIONS, LIKE THE SUB-CENTRE (approved 1 Dec 2026, canvas G1–G3)
//   A checkpoint's items can be "lines" (HealSol's Content Manager, after clinical review): item = {t, h, m[], k, o, g, gh, opts, a, tp, ev, hn}
//     k  line type: rec obs disp avail know do use client people (two answers) · stock equip tests yn (a list: one entry per item,
//        grouped by g/gh, the list's question) · sample (how many of 5 records) · mcq (a knowledge question: opts [[en,hi]…], a = right one)
//     o  who answers it best (a role id) · ev what the checker asks to see · hn a hint · tp a question's topic [en, hi]
//   Answers: x/{cp} = one character per item (1 yes · 0 no · q not sure · 0–5 a sample · a–e the option chosen);
//            t/{cp} = the same as 1/0/q (yes only when fully in place), so the compare, result and history screens keep working;
//            s/{cp} = the score: every line in place = Met, half or more = Partly, else Not met (a sample counts n/5).
//   Which facilities: lines apply to a facility whose Day 1 is on or after the date they were published (item edit linesFrom),
//   for its whole programme — a facility that started earlier keeps the checklist's things to check to its end-line, so its
//   baseline and end-line are asked the same questions.
// ══════════════════════════════════════════════════════════════
var NDL_BTN = {
  disp: [['Displayed', 'लगा है'], ['Not displayed', 'नहीं लगा']], avail: [['Available & working', 'उपलब्ध और चालू'], ['Not available', 'उपलब्ध नहीं / ख़राब']],
  obs: [['Yes, I can see it', 'हाँ, दिख रहा है'], ['No', 'नहीं']], rec: [['Records show it', 'रिकॉर्ड में है'], ["Records don't show it", 'रिकॉर्ड में नहीं']],
  client: [['Client confirmed', 'लाभार्थी ने पुष्टि की'], ['Client did not', 'पुष्टि नहीं की']], people: [['Confirmed', 'पुष्टि हुई'], ['Not confirmed', 'पुष्टि नहीं हुई']],
  use: [['Yes, I use it', 'हाँ, उपयोग करते हैं'], ['No', 'नहीं']], 'do': [['Yes, I can do it', 'हाँ, कर सकते हैं'], ['No', 'नहीं']], know: [['Yes, I know it', 'हाँ, जानते हैं'], ['No', 'नहीं']],
  '': [['Yes', 'हाँ'], ['No', 'नहीं']] };
var NDL_ITEM = { stock: [['In stock', 'स्टॉक में'], ['Out / expired', 'खत्म / एक्सपायर']], equip: [['Working', 'चालू'], ['Not working', 'ख़राब / नहीं']], tests: [['Available', 'उपलब्ध'], ['Not available', 'उपलब्ध नहीं']], yn: [['Yes', 'हाँ'], ['No', 'नहीं']] };
var NDL_KM = { rec: 'RR', obs: 'OB', disp: 'OB', avail: 'OB', stock: 'OB', equip: 'OB', tests: 'OB', yn: 'RR', client: 'PI', people: 'SI', know: 'SI', 'do': 'SI', use: 'SI', sample: 'RR', mcq: 'SI' };
function ndlHi() { return typeof ndLang === 'function' && ndLang() === 'hi'; }
function ndlT(en, hi) { return ndlHi() && hi ? hi : en; }
function ndlE(s) { return ndEsc(s == null ? '' : s); }
function ndlIsLines(items) { return (items || []).some(function (it) { return it && it.k; }); }
function ndlList(k) { return !!NDL_ITEM[k]; }
// the value of one answer (0–1), or null when not answered
function ndlVal(it, ch) {
  if (!ch || ch === '-') return null;
  if (it.k === 'sample') { var d = +ch; return isNaN(d) ? null : Math.max(0, Math.min(5, d)) / 5; }
  if (it.k === 'mcq') { var i = 'abcde'.indexOf(ch), I = 'ABCDE'.indexOf(ch); if (I >= 0 && it.alt) return I === +it.alt.a ? 1 : 0; return i < 0 ? (I >= 0 ? (I === +it.a ? 1 : 0) : null) : (i === +it.a ? 1 : 0); }
  return ch === '1' ? 1 : (ch === '0' || ch === 'q') ? 0 : null;
}
function ndlScore(its, x) {   // 2 every line in place · 1 half or more · 0 less · null not all answered
  if (!its.length) return null; var sum = 0;
  for (var k = 0; k < its.length; k++) { var v = ndlVal(its[k], x.charAt(k)); if (v === null) return null; sum += v; }
  var m = sum / its.length; return m >= 0.999 ? 2 : m >= 0.5 ? 1 : 0;
}
function ndlTstr(its, x) { var t = ''; for (var k = 0; k < its.length; k++) { var ch = x.charAt(k), v = ndlVal(its[k], ch); t += v === null ? '-' : ch === 'q' ? 'q' : v >= 0.999 ? '1' : '0'; } return t; }
// write one answer (tap the same answer again to clear it)
function ndlSet(id, k, ch) {
  var me = ndMob(), cc = ndCur(), c = ndPc(cc.dept, cc.day)[me] || {}, its = ndCt(id).items, n = its.length;
  var x = String((c.x || {})[id] || ''); while (x.length < n) x += '-'; x = x.slice(0, n).split(''); x[k] = x[k] === ch ? '-' : ch;
  var cy = typeof ndlCarry === 'function' ? ndlCarry(id, cc.dept, cc.day) : null; if (cy) for (var j = 0; j < n; j++) if (cy[j] && x[j] === '-') x[j] = cy[j];
  x = x.join('');
  var sc = ndlScore(its, x), rel = {}; rel['x/' + id] = /^-+$/.test(x) ? null : x; rel['t/' + id] = /^-+$/.test(x) ? null : ndlTstr(its, x); rel['s/' + id] = sc === null ? null : sc;
  if (sc === 2) { rel['r/' + id] = null; rel['note/' + id] = null; }
  ndCardWrite(rel); ndKeepScroll();
}
function ndlOwnChip(it) {
  if (!it.o) return ''; var mine = ndRole(ndMob()) === it.o, lab = typeof ndRoleLabel === 'function' ? ndRoleLabel(it.o) : it.o;
  return '<span class="ndl-own' + (mine ? ' me' : '') + '">' + ndlE(mine ? ndlT('You · ', 'आप · ') + lab : ndlT('Best answered by ', 'बेहतर उत्तर: ') + lab) + '</span>';
}
function ndlMeth(it) { var m = (it.m && it.m.length ? it.m : [NDL_KM[it.k] || '']).filter(Boolean); return m.map(function (x) { return (typeof NCS_M !== 'undefined' && NCS_M[x]) || x; }).join(' · '); }
// the lines of a checkpoint on the staff card
function ndlCardHTML(id, c, locked) {
  var its = ndCt(id).items, x = String((c.x || {})[id] || ''), h = '', n = its.length, qi = 0, ln = 0, nl = 0, k, cc = ndCur();
  var cy = typeof ndlCarry === 'function' ? ndlCarry(id, cc.dept, cc.day) : null, ask = function (k2) { return !cy || !cy[k2]; };
  var qn = its.filter(function (it, k2) { return it.k === 'mcq' && ask(k2); }).length;
  for (k = 0; k < n; k++) { if (!ask(k) || its[k].k === 'mcq') continue; var p0 = k - 1; while (p0 >= 0 && !ask(p0) && its[p0].g === its[k].g && its[p0].k === its[k].k) p0--;
    if (!ndlList(its[k].k) || p0 < 0 || its[p0].g !== its[k].g || its[p0].k !== its[k].k) nl++; }
  if (cy && typeof ndlFixesDoneHTML === 'function') h += ndlFixesDoneHTML(id);
  var dis = locked ? ' disabled' : '', go = function (k2, ch) { return ' onclick="ndlSet(\'' + id + '\',' + k2 + ',\'' + ch + '\')"' + dis; };
  for (k = 0; k < n; k++) {
    var it = its[k], ch = x.charAt(k), sep = h ? '<i class="ndl-hr"></i>' : '';
    if (!ask(k)) continue;
    if (it.k === 'mcq') {
      qi++; var Q = cy && it.alt && it.alt.t ? it.alt : it, AB = Q === it ? 'abcde' : 'ABCDE', opts = Q.opts || [];
      h += sep + '<div class="ndl-q"><div class="ndl-qh"><span class="ndl-ask">' + ndlE(ndlT('Ask staff · ' + qi + ' of ' + qn, 'स्टाफ़ से पूछें · ' + qi + ' / ' + qn)) + '</span>' + (it.tp ? '<span class="ndl-tp">' + ndlE(ndlT(it.tp[0], it.tp[1])) + '</span>' : '') + '</div>'
        + '<span class="ndl-txt"' + (ndlHi() && Q.h ? ' lang="hi"' : '') + '>' + ndlE(ndlT(Q.t, Q.h)) + '</span>'
        + opts.map(function (o, j) { var L = AB.charAt(j), on = ch === L; return '<button type="button" class="ndl-opt' + (on ? ' on' : '') + '"' + go(k, L) + '>' + (on ? '●' : '○') + ' ' + ndlE(ndlT(o[0], o[1])) + '</button>'; }).join('')
        + '<button type="button" class="ndl-nsq' + (ch === 'q' ? ' on' : '') + '"' + go(k, 'q') + '>' + ndlE(ndlT('They did not know', 'उन्हें नहीं पता था')) + '</button></div>';
      continue;
    }
    if (ndlList(it.k)) {
      var pa = k - 1; while (pa >= 0 && !ask(pa) && its[pa].g === it.g && its[pa].k === it.k) pa--;   // on a re-check the asked entries of a list stay one line
      var first = pa < 0 || its[pa].g !== it.g || its[pa].k !== it.k;
      if (first) { ln++; h += sep + '<div class="ndl-ln"><div class="ndl-mh"><span class="ncs-m">' + ndlE(ndlMeth(it)) + '</span>' + ndlOwnChip(it) + '</div><span class="ndl-k">' + ndlE(ndlT('LINE ' + ln + ' OF ' + nl, 'लाइन ' + ln + ' / ' + nl)) + '</span><span class="ndl-txt">' + ndlE(ndlT(it.g || '', it.gh)) + '</span><div class="ndl-list">'; }
      var W = NDL_ITEM[it.k];
      h += '<div class="ndl-li"><span' + (ndlHi() && it.h ? ' lang="hi"' : '') + '>' + ndlE(ndlT(it.t, it.h)) + '</span><button type="button" class="y' + (ch === '1' ? ' on' : '') + '"' + go(k, '1') + '>' + ndlE(ndlT(W[0][0], W[0][1])) + '</button><button type="button" class="n' + (ch === '0' ? ' on' : '') + '"' + go(k, '0') + '>' + ndlE(ndlT(W[1][0], W[1][1])) + '</button><button type="button" class="q' + (ch === 'q' ? ' on' : '') + '" aria-label="Not sure"' + go(k, 'q') + '>?</button></div>';
      var na = k + 1; while (na < n && !ask(na) && its[na].g === it.g && its[na].k === it.k) na++;
      var last = na >= n || its[na].g !== it.g || its[na].k !== it.k;
      if (last) h += '</div>' + (it.hn ? '<span class="ncs-dim">' + ndlE(it.hn) + '</span>' : '') + '</div>';
      continue;
    }
    ln++;
    h += sep + '<div class="ndl-ln"><div class="ndl-mh"><span class="ncs-m">' + ndlE(ndlMeth(it)) + '</span>' + ndlOwnChip(it) + '</div><span class="ndl-k">' + ndlE(ndlT('LINE ' + ln + ' OF ' + nl, 'लाइन ' + ln + ' / ' + nl)) + '</span><span class="ndl-txt"' + (ndlHi() && it.h ? ' lang="hi"' : '') + '>' + ndlE(ndlT(it.t, it.h)) + '</span>';
    if (it.k === 'sample') {
      h += '<div class="ndl-num">' + [0, 1, 2, 3, 4, 5].map(function (d) { return '<button type="button" class="' + (ch === String(d) ? 'on' : '') + '"' + go(k, String(d)) + '>' + d + '</button>'; }).join('') + '</div>'
        + '<span class="ncs-dim">' + ndlE(ndlT('How many of the 5 meet it? 5 of 5 = in place.', '5 में से कितने में है? 5/5 = पूरा।')) + '</span>';
    } else {
      var B = NDL_BTN[it.k] || NDL_BTN[''];
      h += '<div class="ndl-2"><button type="button" class="y' + (ch === '1' ? ' on' : '') + '"' + go(k, '1') + '>' + ndlE(ndlT(B[0][0], B[0][1])) + '</button><button type="button" class="n' + (ch === '0' ? ' on' : '') + '"' + go(k, '0') + '>' + ndlE(ndlT(B[1][0], B[1][1])) + '</button></div>'
        + '<button type="button" class="ncs-ns' + (ch === 'q' ? ' on' : '') + '"' + go(k, 'q') + '>' + (ch === 'q' ? '<b>' + ndlE(ndlT('Not sure', 'पक्का नहीं')) + '</b> — ' + ndlE(ndlT('counts as not in place · on your learning list', 'पूरा नहीं माना जाएगा · सीखने की सूची में')) : ndlE(ndlT('Not sure? ', 'पक्का नहीं? ')) + '<b>' + ndlE(ndlT('Mark Not sure', 'पक्का नहीं चुनें')) + '</b>') + '</button>';
    }
    if (it.hn) h += '<span class="ncs-dim">' + ndlE(it.hn) + '</span>';
    h += '</div>';
  }
  return h;
}
function ndlKick(id) { var its = ndCt(id).items, q = its.filter(function (it) { return it.k === 'mcq'; }).length, l = 0;
  its.forEach(function (it, k) { if (it.k !== 'mcq' && (!ndlList(it.k) || k === 0 || its[k - 1].g !== it.g)) l++; });
  return [l ? l + (l === 1 ? ' LINE' : ' LINES') : '', q ? q + (q === 1 ? ' KNOWLEDGE QUESTION' : ' KNOWLEDGE QUESTIONS') : ''].filter(Boolean).join(' · '); }

// ── wiring ──
(function () {
  // which facilities get lines: Day 1 on or after the date they were published (linesFrom); others keep the checklist's things
  // (demo facilities always get them, so every screen can be checked with the newest content)
  if (typeof ndCt === 'function') { var o = ndCt; ndCt = function (id) {
    _nd.ct = _nd.ct || {}; if (_nd.ct[id]) return _nd.ct[id];
    var c = o.apply(this, arguments);
    try { if (ndlIsLines(c.items)) {
      var L = _nd.live || {}, e = (L.added || {})[id] || (L.edits || {})[id] || {}, from = e.linesFrom || '', st = (_nd.fac && _nd.fac.startDate) || '';
      var demo = !!((_nd.fac || {}).showcase || /-DMO-/.test(_nd.code || ''));   // demo facilities always show the newest content (2 Dec 2026)
      if (from && st && st < from && !demo) { var b = (_nd.base0 || {})[id], row = _nd.byId[id] || [], m = String(row[6] || '').split('/').filter(Boolean);
        c.items = nfMovSplit(b ? b[7] : '').map(function (t) { return { t: t, h: (typeof nfDeptHi === 'function' ? nfDeptHi(t) : ''), m: m.slice() }; }); c.lines = false; }
      else c.lines = true; } } catch (e2) {}
    return c; }; }
  // the staff slide: lines in place of the ✓ ✗ ? rows
  if (typeof ncsStaffHTML === 'function') { var oS = ncsStaffHTML; ncsStaffHTML = function (dept, day, ids, c, locked) {
    var h = oS.apply(this, arguments);
    try { var i = h.indexOf('<div class="ncs-tl">'), sl = h.indexOf('id="ncs-sl"'); if (sl < 0 || i < 0) return h;
      var m = /<span class="ncs-kk">([A-Z]+-\d+[^·<]*)/.exec(h), id = m ? m[1].trim().split(' ')[0] : ''; if (!id || !ndCt(id).lines) return h;
      var end = h.indexOf('<button type="button" class="ncs-how"', i); if (end < 0) return h;
      var body = h.slice(i, end), res = body.indexOf('<div class="ncs-res'), keep = res >= 0 ? body.slice(res) : '';
      h = h.slice(0, i) + ndlCardHTML(id, c, locked) + keep + h.slice(end);
      h = h.replace(/(<span class="ncs-kk">[^<]*?)(\d+ THINGS? TO CHECK)/, function (all, a) { return a + ndlKick(id); });
      return h.replace(/<span class="ncs-m">[^<]*<\/span>(?=<div class="ndl-)/, '');
    } catch (e) { console.warn('[NDL]', e); return h; } }; }
})();
