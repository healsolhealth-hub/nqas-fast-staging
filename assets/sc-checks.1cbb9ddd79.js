// ══════════════════════════════════════════════════════════════
// CHECKS THAT SHOW THEIR WORK (30 Nov 2026, HealSol: canvas Q1–Q6 and S1–S5 approved)
//  Sub-Centres in the implementation (fixes, Days 8–49) and the end-line.
//  • A check is line by line: each line the person fixed shows baseline → now; the checker marks Seen or Doubt
//    (with a reason) and how it checked (call / video / visit / session). Only a doubted line goes back.
//      fxv/c{ci} = {ok, by, byRole, at, via, ln:{slot:1|0}, why:{slot:reason}, note, fixAt}   (the checker in the matrix)
//      fxq/c{ci} = same shape — a second look: the Champion's sample of staff fixes the CHO passed, or the
//                  Supervisor's decision on a line doubted twice. The newest of fxv / fxq counts.
//      fxh/c{ci}/{id} = every check, kept for the checkpoint history.
//  • The app picks 2 staff fixes per person per week the CHO passed (4 when the Champion agrees with the CHO
//    on less than 80%); agreement = second looks that agree with the CHO's "Looks right".
//  • Champion: Today (Q1), the check sheet (Q2/Q3), checkpoint history (Q4), the weekly session agenda (Q5),
//    the facility page (Q6). Supervisor: Today with exceptions first (S1), the facility page (S2), escalations (S3,
//    sc_escal), the mock assessment visit (S4, sc_mock), the end-line check by sample and the sign-off (S5, sc_endchk).
// ══════════════════════════════════════════════════════════════
var RQ = { perWeek: 2, more: 4, agreeMin: 80, endN: 20, endMore: 10, endDiff: 3, mockN: 10 };
var RQ_WHY = [['notseen', 'MoV not seen', 'MoV नहीं दिखा'], ['incomplete', 'Record incomplete', 'रिकॉर्ड अधूरा'], ['explain', 'Could not explain', 'समझा नहीं सके'], ['notfunc', 'Not functional', 'काम नहीं कर रहा']];
var RQ_VIA = [['call', 'Call', 'कॉल'], ['video', 'Video', 'वीडियो'], ['visit', 'Visit', 'विज़िट']];
var _rq = { items: [], i: 0, via: '', sel: {}, why: {}, note: {}, open: '', back: null, session: false };
function rqHi() { return typeof _appLang !== 'undefined' && _appLang === 'hi'; }
function rqT(en, hi) { return rqHi() && hi ? hi : en; }
function rqE(s) { return typeof scEsc === 'function' ? scEsc(s == null ? '' : s) : String(s == null ? '' : s); }
function rqJ(s) { return typeof scJs === 'function' ? scJs(String(s == null ? '' : s)) : String(s); }
function rqIc(n, c, sz) { return '<i class="ti ti-' + n + '"' + (c || sz ? ' style="' + (c ? 'color:' + c + ';' : '') + (sz ? 'font-size:' + sz + 'px;' : '') + '"' : '') + '></i>'; }
function rqNow() { return typeof scNowIso === 'function' ? scNowIso() : new Date().toISOString(); }
function rqIst(iso) { return typeof imfIst === 'function' ? imfIst(iso) : String(iso || '').slice(0, 10); }
function rqDate(iso) { var d = rqIst(iso); try { return scFmtDate(d); } catch (e) { return d; } }
function rqAddDays(ymd, n) { var d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function rqHash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rqOn(f) { return typeof rfFixMode === 'function' ? rfFixMode(f) : !!(f && /^nqas_12[AB]$/.test(f.progId || '') && f.blDoneOn); }
function rqDay(f) { try { return nfDayOf(f); } catch (e) { return null; } }

// ── who am I as a checker ──
function rqMe() {
  if (typeof appMode === 'undefined') return { name: '', role: '' };
  if (appMode === 'sc-champion') { var m = (typeof _scq !== 'undefined' && _scq.me) || {}; return { name: m.name || m.id || '', role: 'Quality Champion', id: m.id || '' }; }
  if (appMode === 'sc-supervisor' || appMode === 'sc-admin') { var a = (typeof scActor === 'function' && scActor()) || {}; return { name: a.name || '', role: appMode === 'sc-admin' ? 'HealSol' : 'Supervisor', id: a.id || '' }; }
  return { name: (typeof choState !== 'undefined' && choState.staffName) || '', role: (typeof choState !== 'undefined' && choState.roleId) || 'CHO', id: (typeof choState !== 'undefined' && String(choState.staffMobile || '')) || '' };
}

// ── the newest look at a fix (the checker's, or a second look) ──
function rqLast(r, ci) {
  if (!r) return null; var a = cOf(r.fxv, ci), b = cOf(r.fxq, ci);
  if (!a) return b || null; if (!b) return a; return String(b.at || '') > String(a.at || '') ? b : a;
}

// ── the lines of one fix: what the person fixed, baseline → now, and what else is open on the checkpoint ──
function rqLineKind(s) { var m = String(s.m || ''); return s.kind === 'mcq' ? 'Q' : /RR/.test(m) ? 'Record' : /SI|PI/.test(m) ? 'Ask' : /OB/.test(m) ? 'See' : 'MoV'; }
function rqLineText(s) { var hi = rqHi(); if (s.kind === 'mcq' && s.q) return '“' + (hi && s.q.qh ? s.q.qh : (s.q.q || s.q.t || '')) + '”'; return String((hi && s.h) ? s.h : (s.t || '')); }
function rqFixLines(x) {
  var ctx = x.ctx, r = ((ctx.P[x.mob] || {})['day_' + x.di]) || {}, A = cOf(r.fxAns, x.ci) || {}, S = blsSlots(x.cp, ctx.flags), L = imfLines(ctx, x.cp);
  var prev = null; ((cOf(r.fxh, x.ci) && Object.keys(cOf(r.fxh, x.ci)).map(function (k) { return cOf(r.fxh, x.ci)[k]; })) || []).forEach(function (h) { if (h && (!prev || String(h.at) > String(prev.at))) prev = h; });
  var mine = S.filter(function (s) { return A[s.id] !== undefined; }).map(function (s) { var b = L.st[s.id] || {};
    var seenB = !!(prev && prev.ln && (prev.ln[s.id] === 1 || prev.ln.all === 1) && prev.ok !== undefined && String(prev.fixAt || '') !== String(x.at || ''));
    return { s: s, kind: rqLineKind(s), t: rqLineText(s), base: b.base, now: blsVal(s, A[s.id]), seenBefore: seenB }; });
  var open = S.filter(function (s) { return A[s.id] === undefined; }).map(function (s) { var b = L.st[s.id] || {}; return { s: s, t: rqLineText(s), now: b.now, own: blsOwnLabel(s.own) || 'CHO' }; }).filter(function (o) { return o.now === null || o.now < 0.9999; });
  return { mine: mine, open: open, im: L.impl };
}

// ── what to check: the matrix (fxv) and the sample (fxq) ──
function rqCtx(code, f, P) { return { code: code, progId: f.progId, P: P || {}, staff: f.staff || {}, me: '', role: '', flags: f.clFlags || ((typeof _blsFlagsFor !== 'undefined' && _blsFlagsFor) || {}), present: typeof scRolesFromRoster === 'function' ? scRolesFromRoster(f.staff || {}) : {}, mine: false, loaded: true, fac: f }; }
function rqWeekStart(f) { var d = rqDay(f); if (d == null || !f.startDate) return ''; var idx = Math.max(7, d - 1); return rqAddDays(f.startDate, 7 + Math.floor((idx - 7) / 7) * 7); }
function rqToCheck(ctx, who) {
  var L = imfToCheck(ctx, who);   // fixes done since the newest look (see the imfToCheck patch below)
  return L.map(function (x) { x.kind = 'check'; x.ctx = ctx; return x; });
}
function rqAgree(P, staff) {
  var n = 0, ok = 0; Object.keys(P || {}).forEach(function (m) { var role = ((staff || {})[m] || {}).role || ''; if (role === 'CHO' || role === 'MO') return;
    Object.keys(P[m] || {}).forEach(function (k) { var r = P[m][k]; if (!r || !r.fxq) return; Object.keys(r.fxq).forEach(function (c) { var q = r.fxq[c], v = r.fxv && r.fxv[c]; if (!q || !v || v.ok !== true || q.byRole === 'Supervisor decision') return; n++; if (q.ok) ok++; }); }); });
  return { n: n, ok: ok, pct: n ? Math.round(ok * 100 / n) : null };
}
function rqSample(ctx) {
  var f = ctx.fac || {}, ws = rqWeekStart(f); if (!ws) return [];
  var ag = rqAgree(ctx.P, ctx.staff), want = ag.n >= 5 && ag.pct < RQ.agreeMin ? RQ.more : RQ.perWeek, out = [];
  Object.keys(ctx.staff || {}).forEach(function (mob) { var s = ctx.staff[mob] || {}; if (s.disabled || s.role === 'CHO' || s.role === 'MO') return;
    var cand = [], done = 0;
    for (var di = 7; di <= 48; di++) { var r = ((ctx.P[mob] || {})['day_' + di]); if (!r || !r.fx) continue; var day = scImplDay(ctx.progId, di); if (!day) continue;
      Object.keys(r.fx).forEach(function (k) { var ci = +String(k).replace(/^c/, ''), fx = r.fx[k] || {}, v = cOf(r.fxv, ci), q = cOf(r.fxq, ci); if (fx.st !== 'done' || !v || v.ok !== true || String(v.at || '') < String(fx.at || '')) return;
        if (q && String(q.at || '') >= String(fx.at || '')) { if (rqIst(q.at) >= ws) done++; return; }
        var cp = day.cps[ci]; if (!cp) return; cand.push({ code: ctx.code, mob: mob, name: imfNameOf(ctx, mob), role: s.role || '', di: di, ci: ci, cp: cp, at: fx.at, prev: fx.prev, ev: '', kind: 'sample', ctx: ctx, recent: rqIst(v.at) >= ws, h: rqHash(ctx.code + '|' + mob + '|' + di + '|' + ci + '|' + ws) }); }); }
    cand.sort(function (a, b) { return (b.recent - a.recent) || (a.h - b.h); });
    cand.slice(0, Math.max(0, want - done)).forEach(function (x) { out.push(x); }); });
  return out;
}
function rqChampItems(code, f, P) {
  if (!rqOn(f)) return { check: [], sample: [] }; var ctx = rqCtx(code, f, P);
  return { check: rqToCheck(ctx, function (mob, role) { return role === 'CHO' || role === 'MO'; }).map(function (x) { x.fac = f.name || code; return x; }), sample: rqSample(ctx).map(function (x) { x.fac = f.name || code; return x; }), ctx: ctx };
}

// ── lines doubted twice (for the Supervisor) ──
function rqTwice(code, f, P) {
  var out = []; if (!rqOn(f)) return out; var ctx = rqCtx(code, f, P);
  Object.keys(P || {}).forEach(function (mob) { Object.keys(P[mob] || {}).forEach(function (k) { var mm = /^day_(\d+)$/.exec(k), r = P[mob][k]; if (!mm || !r || !r.fxh) return;
    Object.keys(r.fxh).forEach(function (c) { var ci = +String(c).replace(/^c/, ''), H = r.fxh[c] || {}, cnt = {};
      Object.keys(H).forEach(function (id) { var h = H[id]; if (h && h.ok === false && h.ln) Object.keys(h.ln).forEach(function (s) { if (h.ln[s] === 0) cnt[s] = (cnt[s] || 0) + 1; }); });
      var last = rqLast(r, ci); if (!last || last.ok !== false) return;
      var twice = Object.keys(cnt).filter(function (s) { return cnt[s] >= 2 && last.ln && last.ln[s] === 0; }); if (!twice.length) return;
      var day = scImplDay(f.progId, +mm[1]), cp = day && day.cps[ci]; if (!cp) return;
      out.push({ code: code, fac: f.name || code, mob: mob, name: imfNameOf(ctx, mob), role: imfRoleOf(ctx, mob), di: +mm[1], ci: ci, cp: cp, slots: twice, last: last, ctx: ctx }); }); }); });
  return out;
}

// ══ the check sheet (Q2 / Q3) ══
function rqStart(items, opts) {
  opts = opts || {}; _rq.items = items || []; _rq.i = opts.i || 0; _rq.via = opts.session ? 'session' : ''; _rq.session = !!opts.session; _rq.back = opts.back || null; rqReset(); rqPaint();
}
function rqReset() { _rq.sel = {}; _rq.why = {}; _rq.note = {}; _rq.open = ''; if (!_rq.session) _rq.via = _rq.via || ''; }
function rqClose() { var o = document.getElementById('rq-ov'); if (o) o.remove(); document.body.classList.remove('rq-lock'); var b = _rq.back; _rq.back = null; if (typeof b === 'function') { try { b(); } catch (e) {} } }
function rqPaint() {
  var x = _rq.items[_rq.i], ov = document.getElementById('rq-ov');
  if (!ov) { ov = document.createElement('div'); ov.id = 'rq-ov'; ov.className = 'rq-ov'; document.body.appendChild(ov); document.body.classList.add('rq-lock'); }
  if (!x) { ov.innerHTML = '<div class="rq-page"><div class="rq-top"><button type="button" class="rq-x" onclick="rqClose()" aria-label="Close">' + rqIc('arrow-left') + '</button><b>' + rqE(rqT('All checked', 'सब जाँच हो गई')) + '</b></div><div class="rq-card rq-done">' + rqIc('circle-check', '#1F7A4A', 40) + '<b>' + rqE(rqT('Nothing more to check right now.', 'अभी और कुछ जाँचना नहीं है।')) + '</b><small>' + rqE(rqT('Each check is saved with how you checked it. You can see it in the checkpoint history.', 'हर जाँच इस तरह सहेजी गई कि आपने कैसे जाँचा। यह चेकपॉइंट इतिहास में दिखती है।')) + '</small><button type="button" class="rq-btn" onclick="rqClose()">' + rqE(rqT('Done', 'पूरा')) + '</button></div></div>'; return; }
  var F = rqFixLines(x), n = _rq.items.length, who = x.name + ' · ' + x.role, first = x.name;
  var sample = x.kind === 'sample', anyDoubt = F.mine.some(function (l) { return _rq.sel[l.s.id] === 0; });
  var head = '<div class="rq-top"><button type="button" class="rq-x" onclick="rqClose()" aria-label="Close">' + rqIc('arrow-left') + '</button><span><small>' + rqE(who + ' · ' + (sample ? rqT('picked by the app', 'ऐप ने चुना') : rqT('fix', 'सुधार')) + ' ' + (_rq.i + 1) + ' ' + rqT('of', 'में से') + ' ' + n) + '</small><b>' + rqE(sample ? rqT('Second look at a fix', 'सुधार पर दूसरी नज़र') : rqT('Check a fix', 'सुधार जाँचें')) + '</b></span></div>';
  var rows = F.mine.map(function (l) {
    var st = _rq.sel[l.s.id], b = l.base === null || l.base === undefined ? '—' : l.base >= 0.9999 ? rqT('Met', 'पूरा') : l.kind === 'Q' ? rqT('wrong', 'गलत') : rqT('Not met', 'पूरा नहीं'), nw = l.now >= 0.9999 ? (l.kind === 'Q' ? rqT('right', 'सही') : rqT('Met', 'पूरा')) : rqT('Not met', 'पूरा नहीं');
    var h = '<div class="rq-line' + (st === 0 ? ' doubt' : st === 1 ? ' seen' : '') + '"><div class="rq-lt"><span class="rq-k">' + rqE(l.kind) + '</span><b>' + rqE(l.t) + '</b></div><div class="rq-lb"><span class="rq-bn"><span class="' + (l.base >= 0.9999 ? 'g' : 'r') + '">' + (l.base >= 0.9999 ? '✓ ' : '✗ ') + rqE(b) + '</span> → <span class="' + (l.now >= 0.9999 ? 'g' : 'r') + '">' + (l.now >= 0.9999 ? '✓ ' : '✗ ') + rqE(nw) + '</span>' + (l.seenBefore ? '<small>' + rqE(rqT('seen before', 'पहले देखा')) + '</small>' : '') + '</span>'
      + '<span class="rq-two"><button type="button" class="' + (st === 1 ? 'on' : '') + '" onclick="rqMark(\'' + rqJ(l.s.id) + '\',1)">' + rqE(rqT('Seen', 'देखा')) + ' ✓</button><button type="button" class="' + (st === 0 ? 'on d' : '') + '" onclick="rqMark(\'' + rqJ(l.s.id) + '\',0)">' + rqE(rqT('Doubt', 'संदेह')) + '</button></span></div>';
    if (st === 0) h += '<div class="rq-why"><small>' + rqE(rqT('What did you see?', 'आपने क्या देखा?')) + '</small><div class="rq-chips">' + RQ_WHY.map(function (w) { return '<button type="button" class="' + (_rq.why[l.s.id] === w[0] ? 'on' : '') + '" onclick="rqWhy(\'' + rqJ(l.s.id) + '\',\'' + w[0] + '\')">' + rqE(rqT(w[1], w[2])) + '</button>'; }).join('') + '</div>'
      + '<textarea rows="2" maxlength="300" placeholder="' + rqE(rqT('A short note — ' + first + ' will read it', 'छोटी टिप्पणी — ' + first + ' पढ़ेंगे')) + '" oninput="_rq.note[\'' + rqJ(l.s.id) + '\']=this.value">' + rqE(_rq.note[l.s.id] || '') + '</textarea></div>';
    return h + '</div>'; }).join('');
  var dueDay = F.im ? F.im.di + 1 : null, today = rqDay(x.ctx.fac || {});
  var open = F.open.length ? '<div class="rq-k2">' + rqE(rqT('STILL OPEN ON THIS CHECKPOINT', 'इस चेकपॉइंट पर अभी बाकी')) + '</div>' + F.open.map(function (o) { return '<div class="rq-open"><span>' + rqE(o.own + ' — ' + o.t) + '</span><b>' + rqE(dueDay && today && dueDay >= today ? rqT('fix on Day ' + dueDay, 'दिन ' + dueDay + ' को सुधार') : rqT('not fixed yet', 'अभी नहीं सुधरा')) + '</b></div>' + (typeof lmBtnHTML === 'function' ? lmBtnHTML(x, o) : ''); }).join('') : '';
  var ev = x.ev || (function () { try { var f2 = nfFixOf(x.cp, null); return f2 ? (rqHi() && f2.evh ? f2.evh : f2.ev) : ''; } catch (e) { return ''; } })();
  var via = _rq.session ? '<div class="rq-sess">' + rqIc('presentation', '#1E6B5E', 18) + rqE(rqT('Weekly session — saved as “video · session”', 'साप्ताहिक सत्र — “वीडियो · सत्र” के रूप में')) + '</div>'
    : '<div class="rq-k2">' + rqE(rqT('HOW DID YOU CHECK?', 'आपने कैसे जाँचा?')) + '</div><div class="rq-chips via">' + RQ_VIA.map(function (v) { return '<button type="button" class="' + (_rq.via === v[0] ? 'on' : '') + '" onclick="_rq.via=\'' + v[0] + '\';rqPaint()">' + rqE(rqT(v[1], v[2])) + '</button>'; }).join('') + '</div>';
  var nD = F.mine.filter(function (l) { return _rq.sel[l.s.id] === 0; }).length;
  var go = anyDoubt ? rqT('Send ' + nD + ' line' + (nD === 1 ? '' : 's') + ' back', nD + ' पंक्ति वापस भेजें') : rqT('Looks right — all ' + F.mine.length + ' line' + (F.mine.length === 1 ? '' : 's'), 'सही है — सभी ' + F.mine.length + ' पंक्तियाँ');
  ov.innerHTML = '<div class="rq-page">' + head
    + '<div class="rq-card"><span class="rq-meta">' + rqE([x.cp.id, x.fac || '', rqT('fixed ', 'सुधारा ') + rqDate(x.at)].filter(Boolean).join(' · ')) + '</span><b class="rq-title">' + rqE(imfTitle(x.cp)) + '</b>'
    + '<div class="rq-k2">' + rqE(rqT('LINES ' + first.toUpperCase() + ' FIXED · BASELINE → NOW', first + ' ने सुधारीं · बेसलाइन → अब')) + '</div>' + rows + open + '</div>'
    + '<div class="rq-card">' + via + (ev ? '<div class="rq-ask">' + rqIc('zoom-in', '#1E6B5E', 18) + '<span>' + rqE(rqT('Ask to see: ', 'देखने को कहें: ') + ev) + '</span></div>' : '') + '</div>'
    + '<button type="button" class="rq-btn' + (anyDoubt ? ' warn' : '') + '" onclick="rqSave()">' + rqE(go) + '</button>'
    + '<small class="rq-hint">' + rqE(anyDoubt ? rqT('Only the doubted lines go back to ' + first + '. The others stay checked.', 'सिर्फ़ संदेह वाली पंक्तियाँ ' + first + ' को वापस जाएँगी।') : rqT('Or tap Doubt on one line — only that line goes back to ' + first + '.', 'या किसी एक पंक्ति पर संदेह दबाएँ — सिर्फ़ वही ' + first + ' को वापस जाएगी।')) + '</small>'
    + '<div class="rq-foot"><button type="button" class="rq-link" onclick="rqHistOpen(\'' + rqJ(x.code) + '\',\'' + rqJ(x.cp.id) + '\')">' + rqIc('timeline') + ' ' + rqE(rqT('Checkpoint history', 'चेकपॉइंट इतिहास')) + '</button>' + (n > 1 ? '<button type="button" class="rq-link" onclick="rqSkip()">' + rqE(rqT('Skip for now', 'अभी छोड़ें')) + ' ' + rqIc('chevron-right') + '</button>' : '') + '</div></div>';
  ov.scrollTop = 0;
}
function rqMark(id, v) { _rq.sel[id] = _rq.sel[id] === v ? undefined : v; var y = (document.getElementById('rq-ov') || {}).scrollTop || 0; rqPaint(); var o = document.getElementById('rq-ov'); if (o) o.scrollTop = y; }
function rqWhy(id, w) { _rq.why[id] = w; var y = (document.getElementById('rq-ov') || {}).scrollTop || 0; rqPaint(); var o = document.getElementById('rq-ov'); if (o) o.scrollTop = y; }
function rqSkip() { _rq.i = (_rq.i + 1) % _rq.items.length; rqReset(); rqPaint(); }
async function rqSave() {
  var x = _rq.items[_rq.i]; if (!x) return; var F = rqFixLines(x), me = rqMe(), at = rqNow();
  var dbt = F.mine.filter(function (l) { return _rq.sel[l.s.id] === 0; });
  if (!_rq.via) { showToast(rqT('Tap how you checked: call, video or visit.', 'बताएँ आपने कैसे जाँचा: कॉल, वीडियो या विज़िट।'), 'err'); return; }
  if (dbt.some(function (l) { return !_rq.why[l.s.id]; })) { showToast(rqT('Tap what you saw for each doubted line.', 'हर संदेह वाली पंक्ति के लिए बताएँ आपने क्या देखा।'), 'err'); return; }
  var ln = {}, why = {}, notes = []; F.mine.forEach(function (l) { ln[l.s.id] = _rq.sel[l.s.id] === 0 ? 0 : 1; if (_rq.sel[l.s.id] === 0) { why[l.s.id] = _rq.why[l.s.id]; var t = String(_rq.note[l.s.id] || '').trim(); var wl = (RQ_WHY.filter(function (w) { return w[0] === _rq.why[l.s.id]; })[0] || [])[1] || ''; notes.push(l.t + ': ' + (t || wl)); } });
  var ok = !dbt.length, v = scClean({ ok: ok, by: me.name, byRole: me.role, at: at, via: _rq.via, ln: ln, why: ok ? null : why, note: ok ? null : notes.join(' · ').slice(0, 300), fixAt: x.at || null });
  var base = scProgressPath(x.code, x.mob, x.di), up = {}, field = x.kind === 'sample' || x.kind === 'decide' ? 'fxq' : 'fxv', hid = db.ref(base + '/fxh/c' + x.ci).push().key;
  up[field + '/c' + x.ci] = v; up['fxh/c' + x.ci + '/' + hid] = Object.assign({ k: field }, v);
  if (!ok && field === 'fxv') { up['fx/c' + x.ci + '/st'] = 'redo'; if (x.prev != null) up['cpScores/' + x.ci] = x.prev; up.updatedAt = at; }
  var btn = document.querySelector('#rq-ov .rq-btn'); if (btn) btn.disabled = true;
  try { await db.ref(base).update(up); } catch (e) { if (btn) btn.disabled = false; showToast(rqT('Could not save — check the internet and try again.', 'सेव नहीं हुआ — इंटरनेट जाँचकर फिर कोशिश करें।'), 'err'); return; }
  try { var r = ((x.ctx.P[x.mob] = x.ctx.P[x.mob] || {})['day_' + x.di] = (x.ctx.P[x.mob] || {})['day_' + x.di] || {}); r[field] = r[field] || {}; r[field]['c' + x.ci] = v; r.fxh = r.fxh || {}; r.fxh['c' + x.ci] = r.fxh['c' + x.ci] || {}; r.fxh['c' + x.ci][hid] = Object.assign({ k: field }, v);
    if (!ok && field === 'fxv') { r.fx = r.fx || {}; r.fx['c' + x.ci] = Object.assign({}, r.fx['c' + x.ci] || {}, { st: 'redo' }); } } catch (e) {}
  showToast(ok ? rqT('Checked — thank you.', 'जाँच हो गई — धन्यवाद।') : rqT('Sent back with your note.', 'आपकी टिप्पणी के साथ वापस भेजा।'), 'ok');
  _rq.items.splice(_rq.i, 1); if (_rq.i >= _rq.items.length) _rq.i = 0; rqReset(); rqPaint(); rqRefresh();
}
function rqRefresh() { try { if (appMode === 'sc-champion' && typeof nfRenderChampOverview === 'function') nfRenderChampOverview(); else if (appMode === 'sc-supervisor' && typeof nfRenderOverview === 'function') nfRenderOverview(); else if (typeof nfRenderToday === 'function') nfRenderToday(); } catch (e) {} }

// ══ checkpoint history (Q4) ══
function rqFindCtx(code) {
  if (typeof appMode !== 'undefined' && appMode === 'sc-champion') { var f = (_scq.facs || {})[code]; return f ? rqCtx(code, f, (_scq.prog || {})[code] || {}) : null; }
  if (typeof appMode !== 'undefined' && (appMode === 'sc-supervisor' || appMode === 'sc-admin')) { var f2 = (scMasterFacilities || {})[code]; return f2 ? rqCtx(code, f2, (scMasterProgress || {})[code] || {}) : null; }
  var c = imfCtxMine(); c.fac = (choState && choState.facility) || {}; return c;
}
function rqHistOf(ctx, cpId) {
  var loc = imfImplLoc(ctx.progId, cpId); if (!loc) return null; var day = scImplDay(ctx.progId, loc.di), cp = day && day.cps[loc.ci]; if (!cp) return null;
  var L = imfLines(ctx, cp), S = L.S, ev = [], f = ctx.fac || {}, start = f.startDate || '';
  var notMet = S.filter(function (s) { var b = L.st[s.id].base; return b !== null && b < 0.9999; }), by = {};
  notMet.forEach(function (s) { var n = L.st[s.id].by || '—'; var t = rqLineText(s); (by[n] = by[n] || []).push(t.length > 42 ? t.slice(0, 40) + '…' : t); });
  if (L.base) ev.push({ at: start ? rqAddDays(start, L.base.di) + 'T00:00:00' : '', dot: 'r', k: rqT('BASELINE', 'बेसलाइन') + (start ? ' · ' + rqDate(rqAddDays(start, L.base.di)) : ''), t: notMet.length ? rqT(notMet.length + ' of ' + S.length + ' lines not met', S.length + ' में से ' + notMet.length + ' पंक्तियाँ पूरी नहीं') : rqT('All lines met', 'सभी पंक्तियाँ पूरी'), s: Object.keys(by).map(function (k) { return k + ': ' + by[k].join(', '); }).join(' · ') });
  var checked = {};
  imfMobs(ctx).forEach(function (mob) { var r = L.impl ? ((ctx.P[mob] || {})['day_' + L.impl.di]) : null; if (!r) return; var ci = L.impl.ci, nm = imfNameOf(ctx, mob), fx = cOf(r.fx, ci), H = cOf(r.fxh, ci) || {}, A = cOf(r.fxAns, ci) || {};
    var hs = Object.keys(H).map(function (k) { return H[k]; }).filter(Boolean); if (!hs.length) { var v0 = cOf(r.fxv, ci); if (v0) hs.push(Object.assign({ fixAt: fx && fx.at }, v0)); }
    var fixes = {}; hs.forEach(function (h) { if (h.fixAt) fixes[h.fixAt] = 1; }); if (fx && fx.at && fx.st === 'done') fixes[fx.at] = 1;
    var nA = Object.keys(A).length, ks = Object.keys(fixes).sort();
    ks.forEach(function (a, i) { ev.push({ at: a, dot: 'o', k: (i ? rqT('RE-FIX', 'फिर सुधार') : rqT('FIX', 'सुधार')) + ' · ' + rqDate(a), t: rqT(nm + ' fixed ' + (i ? 'the lines sent back' : nA + ' line' + (nA === 1 ? '' : 's')), nm + ' ने सुधारा'), s: '' }); });
    hs.forEach(function (h) { var via = (RQ_VIA.filter(function (v) { return v[0] === h.via; })[0] || [])[1] || (h.via === 'session' ? 'Session' : '');
      var seen = h.ln ? Object.keys(h.ln).filter(function (k) { return h.ln[k] === 1; }).length : 0, nd = h.ln ? Object.keys(h.ln).filter(function (k) { return h.ln[k] === 0; }) : [];
      if (h.ok) { Object.keys(h.ln || {}).forEach(function (k) { if (h.ln[k] === 1) checked[k] = 1; }); if (h.ln && h.ln.all) Object.keys(A).forEach(function (k) { checked[k] = 1; }); if (!h.ln) Object.keys(A).forEach(function (k) { checked[k] = 1; }); }
      ev.push({ at: h.at, dot: h.ok ? 'g' : 'r', k: (h.ok ? rqT('CHECKED', 'जाँचा') : rqT('DOUBT', 'संदेह')) + ' · ' + rqDate(h.at) + (via ? ' · ' + via.toUpperCase() : ''), t: h.ok ? (h.by || '') + (h.byRole ? ' (' + h.byRole + ')' : '') + (seen ? ': ' + seen + ' line' + (seen === 1 ? '' : 's') + ' seen' : '') : rqT(nd.length + ' line' + (nd.length === 1 ? '' : 's') + ' sent back to ' + nm, nd.length + ' पंक्ति ' + nm + ' को वापस'), s: h.ok ? rqT('Looks right', 'सही') : (h.note ? '“' + h.note + '”' : '') + (h.by ? ' — ' + h.by : '') }); });
  });
  ev.sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
  var open = S.filter(function (s) { var n = L.st[s.id].now; return n === null || n < 0.9999; });
  open.forEach(function (s) { ev.push({ at: 'z', dot: 'n', k: L.impl ? rqT('DAY ' + (L.impl.di + 1), 'दिन ' + (L.impl.di + 1)) : '', t: (blsOwnLabel(s.own) || 'CHO') + ' · ' + rqLineText(s) + ' — ' + rqT('still open', 'अभी बाकी'), s: '' }); });
  var met = S.filter(function (s) { var n = L.st[s.id].now; return n !== null && n >= 0.9999; }).length, chk = S.filter(function (s) { var n = L.st[s.id].now; return n !== null && n >= 0.9999 && (checked[s.id] || (L.st[s.id].base >= 0.9999 && !L.st[s.id].at)); }).length;
  return { cp: cp, S: S, ev: ev, met: met, chk: chk, open: open.length };
}
function rqHistOpen(code, cpId) {
  var ctx = rqFindCtx(code), H = ctx && rqHistOf(ctx, cpId); if (!H) { showToast(rqT('No history for this checkpoint yet.', 'इस चेकपॉइंट का अभी इतिहास नहीं।'), 'err'); return; }
  var ov = document.createElement('div'); ov.className = 'rq-ov rq-hist'; ov.id = 'rq-hist';
  var tile = function (v, l, c) { return '<div><b class="' + c + '">' + v + '</b><small>' + rqE(l) + '</small></div>'; };
  ov.innerHTML = '<div class="rq-page"><div class="rq-top"><button type="button" class="rq-x" onclick="document.getElementById(\'rq-hist\').remove()" aria-label="Close">' + rqIc('arrow-left') + '</button><span><small>' + rqE(rqT('Checkpoint history', 'चेकपॉइंट इतिहास')) + '</small><b>' + rqE(H.cp.id + ' · ' + imfTitle(H.cp)) + '</b></span></div>'
    + '<div class="rq-tiles">' + tile(H.S.length, rqT('lines in all', 'कुल पंक्तियाँ'), '') + tile(H.chk, rqT('met and checked', 'पूरी और जाँची'), 'g') + tile(H.open, rqT('still open', 'बाकी'), 'a') + '</div>'
    + '<div class="rq-card rq-tl">' + H.ev.map(function (e, i) { return '<div class="rq-ev' + (i === H.ev.length - 1 ? ' last' : '') + '"><i class="rq-dot ' + e.dot + '"></i><span><small>' + rqE(e.k) + '</small><b>' + rqE(e.t) + '</b>' + (e.s ? '<small class="s">' + rqE(e.s) + '</small>' : '') + '</span></div>'; }).join('') + '</div>'
    + '<div class="rq-note">' + rqIc('info-circle', '#1E6B5E', 18) + '<span><b>' + rqE(rqT('Who sees this', 'यह कौन देखता है')) + '</b>' + rqE(rqT('The CHO, the Quality Champion and the Supervisor — from any checkpoint on the facility page.', 'CHO, क्वालिटी चैंपियन और सुपरवाइज़र — केंद्र पेज के किसी भी चेकपॉइंट से।')) + '</span></div></div>';
  document.body.appendChild(ov);
}
// the facility's checkpoints, to open any history
function rqCpList(code) {
  var ctx = rqFindCtx(code); if (!ctx) return; var plan = scImplPlan(ctx.progId), rows = [];
  for (var di = 7; di <= 48; di++) { var day = scImplDay(ctx.progId, di); if (!day) continue; day.cps.forEach(function (cp) { var L = imfLines(ctx, cp), S = L.S, open = S.filter(function (s) { var n = L.st[s.id].now; return n === null || n < 0.9999; }).length, was = S.filter(function (s) { var b = L.st[s.id].base; return b !== null && b < 0.9999; }).length; if (!was && !open) return; rows.push({ cp: cp, open: open, was: was, n: S.length }); }); }
  var ov = document.createElement('div'); ov.className = 'rq-ov rq-hist'; ov.id = 'rq-cpl';
  ov.innerHTML = '<div class="rq-page"><div class="rq-top"><button type="button" class="rq-x" onclick="document.getElementById(\'rq-cpl\').remove()" aria-label="Close">' + rqIc('arrow-left') + '</button><span><small>' + rqE((ctx.fac || {}).name || code) + '</small><b>' + rqE(rqT('Checkpoints · history', 'चेकपॉइंट · इतिहास')) + '</b></span></div>'
    + '<small class="rq-hint">' + rqE(rqT(rows.length + ' checkpoints had a gap at the baseline. Tap one to see what was, what is fixed and what remains.', rows.length + ' चेकपॉइंट में बेसलाइन पर कमी थी।')) + '</small>'
    + '<div class="rq-card">' + rows.map(function (r) { return '<button type="button" class="rq-cpr" onclick="rqHistOpen(\'' + rqJ(code) + '\',\'' + rqJ(r.cp.id) + '\')"><span><small>' + rqE(r.cp.id) + '</small><b>' + rqE(imfTitle(r.cp)) + '</b></span><em class="' + (r.open ? 'a' : 'g') + '">' + rqE(r.open ? rqT(r.open + ' open', r.open + ' बाकी') : rqT('all met', 'सब पूरा')) + '</em>' + rqIc('chevron-right', '#9AA8A5') + '</button>'; }).join('') + '</div></div>';
  document.body.appendChild(ov);
}

// ══ the engine: line-level doubts and second looks (patches the fix flow) ══
(function () {
  if (typeof imfLines === 'function') { var ol = imfLines; imfLines = function (ctx, cp) {
    // the original drops a whole fix when its newest check is "Doubtful"; a line-level doubt drops only those lines
    var keep = {}, res;
    try { var im = imfImplLoc(ctx.progId, cp.id); if (im) imfMobs(ctx).forEach(function (mob) { var r = imfRec(ctx, mob, im.di), fx = r && cOf(r.fx, im.ci), lc = r && rqLast(r, im.ci);
        if (fx && (fx.st === 'done' || fx.st === 'redo') && lc && lc.ok === false && String(lc.at || '') >= String(fx.at || '') && lc.ln && Object.keys(lc.ln).some(function (k) { return lc.ln[k] === 1; })) keep[mob] = { r: r, lc: lc, fx: fx, st0: fx.st }; }); } catch (e) {}
    var ks = Object.keys(keep); if (!ks.length) return ol.apply(this, arguments);
    // hide the doubt from the original for these records, then put the doubted lines back to their baseline
    ks.forEach(function (m) { var k = keep[m], im = imfImplLoc(ctx.progId, cp.id), c = 'c' + im.ci; k.sv = k.r.fxv; k.sq = k.r.fxq; k.r.fxv = Object.assign({}, k.r.fxv || {}); delete k.r.fxv[c]; delete k.r.fxv[im.ci]; k.r.fxq = Object.assign({}, k.r.fxq || {}); delete k.r.fxq[c]; delete k.r.fxq[im.ci]; k.fx.st = 'done'; });
    try { res = ol.apply(this, arguments); } finally { ks.forEach(function (m) { var k = keep[m]; k.fx.st = k.st0; k.r.fxv = k.sv; k.r.fxq = k.sq; if (k.r.fxv === undefined) delete k.r.fxv; if (k.r.fxq === undefined) delete k.r.fxq; }); }
    try { ks.forEach(function (m) { var ln = keep[m].lc.ln; Object.keys(ln).forEach(function (sid) { if (ln[sid] !== 0) return; var x = res.st[sid]; if (!x) return; x.now = x.base; x.nraw = x.raw; x.at = ''; x.who = ''; }); }); } catch (e) {}
    return res; }; }
  if (typeof imfToCheck === 'function') { var otc = imfToCheck; imfToCheck = function (ctx, who) {
    // a fix already looked at (by the checker or a second look) after it was done is not waiting
    var L = otc.apply(this, arguments);
    return L.filter(function (x) { var r = ((ctx.P[x.mob] || {})['day_' + x.di]) || {}, lc = rqLast(r, x.ci), fx = cOf(r.fx, x.ci) || {}; return !(lc && String(lc.at || '') >= String(fx.at || '')); }); }; }
  if (typeof imfItems === 'function') { var oit = imfItems; imfItems = function (ctx, di, mob, role) {
    var R = oit.apply(this, arguments);
    try { mob = mob || ctx.me; R.forEach(function (it) { var r = imfRec(ctx, mob, it.di), lc = rqLast(r, it.ci), fx = it.fx;
        if (fx && lc && lc.ok === false && String(lc.at || '') >= String(fx.at || '') && !it.doubt) { it.doubt = true; it.vf = lc; it.st = 'doubt'; it.touched = false; } }); } catch (e) {}
    return R; }; }
  // every check card opens the line-by-line sheet (the CHO's list on Today and the dashboards included)
  if (typeof imfCheckCardHTML === 'function') { imfCheckCardHTML = function (x, i) {
    var acc = BLS_ACC[i % BLS_ACC.length], id = 'imfv-' + i; _rqCards[id] = x;
    return '<div class="imf-vc rq-vc" id="' + id + '" style="--acc:' + acc[0] + ';--acc-t:' + acc[1] + '"><i class="bls-band"></i><div class="imf-vb"><div class="imf-vm"><span>' + rqE(x.name + ' · ' + x.role + ' · ' + rqT('fixed ', 'सुधारा ') + rqDate(x.at)) + '</span><span>' + rqE(x.cp.id || '') + '</span></div><b>' + rqE(imfTitle(x.cp)) + '</b>'
      + (x.ev ? '<div class="imf-ask">' + rqIc('zoom-in', '', 16) + '<span>' + rqE(rqT('Ask to see: ', 'देखने को कहें: ') + x.ev) + '</span></div>' : '')
      + '<button type="button" class="rq-open-b" onclick="rqCardOpen(\'' + id + '\')">' + rqE(rqT('Check line by line', 'पंक्ति-दर-पंक्ति जाँचें')) + ' ' + rqIc('chevron-right') + '</button></div></div>'; }; }
})();
var _rqCards = {};
function rqCardOpen(id) {
  var x = _rqCards[id]; if (!x) return; if (!x.ctx) { x.ctx = rqFindCtx(x.code); x.kind = x.kind || 'check'; }
  if (x.ctx && !x.ctx.fac) x.ctx.fac = (typeof choState !== 'undefined' && choState.facility) || {};
  var all = Object.keys(_rqCards).map(function (k) { return _rqCards[k]; }).filter(function (y) { return y.code === x.code; });
  all.forEach(function (y) { if (!y.ctx) { y.ctx = x.ctx; y.kind = 'check'; } });
  var tdi = document.getElementById('tdi-ov'); rqStart(all, { i: Math.max(0, all.indexOf(x)), back: tdi && typeof tdiCheckOpen === 'function' ? function () { try { tdiCheckOpen(x.mob); } catch (e) {} } : null });
}

// ══ Quality Champion: Today (Q1), sessions (Q5), facility page (Q6) ══
function rqChampAll() {
  var out = []; Object.keys((_scq && _scq.facs) || {}).filter(function (c) { return typeof scqChampionCan !== 'function' || scqChampionCan(c); }).forEach(function (code) {
    var f = _scq.facs[code], P = (_scq.prog || {})[code] || {}; if (!rqOn(f)) return; var I = rqChampItems(code, f, P);
    out.push({ code: code, f: f, P: P, check: I.check, sample: I.sample, ctx: I.ctx, ag: rqAgree(P, f.staff), day: rqDay(f) }); });
  return out;
}
function rqWeekNo(d) { return d == null ? null : Math.max(1, Math.ceil(d / 7)); }
// the phase and week for a day, as on the staff screens (3 Dec 2026): Baseline · Implementation · Week 4 · End-line · Readiness week
function rqPhaseWk(d) { return d == null ? null : d <= 7 ? rqT('Baseline', 'बेसलाइन') : d <= 49 ? rqT('Implementation · Week ' + (Math.floor((d - 8) / 7) + 1), 'क्रियान्वयन · सप्ताह ' + (Math.floor((d - 8) / 7) + 1)) : d <= 56 ? rqT('End-line', 'एंड-लाइन') : rqT('Readiness week', 'तैयारी सप्ताह'); }
function rqOldest(L) { var o = ''; L.forEach(function (x) { if (!o || String(x.at) < o) o = String(x.at); }); if (!o) return null; return Math.max(0, Math.round((Date.parse(new Date().toISOString().slice(0, 10)) - Date.parse(rqIst(o))) / 864e5)); }
function rqPersonRows(F) {
  var by = {}; F.check.concat(F.sample).forEach(function (x) { var k = x.mob; (by[k] = by[k] || { name: x.name, role: x.role, n: 0, s: 0, list: [] }); by[k].list.push(x); if (x.kind === 'sample') by[k].s++; else by[k].n++; });
  return Object.keys(by).sort(function (a, b) { return (by[b].role === 'CHO') - (by[a].role === 'CHO') || by[b].list.length - by[a].list.length; }).map(function (k) { var p = by[k];
    return '<button type="button" class="rq-pr" onclick="rqPerson(\'' + rqJ(F.code) + '\',\'' + rqJ(k) + '\')"><span class="rq-av">' + rqE(String(p.name || '?').charAt(0)) + '</span><span><b>' + rqE(p.name + ' · ' + p.role) + '</b><small>' + rqE(p.n ? rqT('Fixes checked by you', 'आपके जाँचने के सुधार') : rqT(p.s + ' of the fixes the CHO passed, picked by the app', 'CHO के पास किए सुधारों में से ' + p.s + ', ऐप ने चुने')) + '</small></span><em class="' + (p.n ? 'a' : '') + '">' + p.list.length + '</em>' + rqIc('chevron-right', '#9AA8A5') + '</button>'; }).join('');
}
function rqPerson(code, mob) { var F = rqChampAll().filter(function (x) { return x.code === code; })[0]; if (!F) return; rqStart(F.check.concat(F.sample).filter(function (x) { return x.mob === mob; })); }
function rqStartAll(code, session) { var A = rqChampAll().filter(function (x) { return !code || x.code === code; }), L = []; A.forEach(function (F) { L = L.concat(F.check, F.sample); }); rqStart(L, { session: !!session }); }
function rqNextSession(code) { try { return scqVisibleSessions().filter(function (s) { return s.code === code && ['proposed', 'upcoming', 'live'].indexOf(scqPhase(s)) >= 0; }).sort(function (a, b) { return String(a.startAt).localeCompare(String(b.startAt)); })[0] || null; } catch (e) { return null; } }
function rqWeak(F) { try { var A = scFacilityReadiness(F.f.progId, F.P, F.f.staff || {}), b = A.byStd || {}; return Object.keys(b).filter(function (k) { return /^[A-H]\d{1,2}$/.test(k) && b[k] && b[k].max > 0; }).sort(function (x, y) { return b[x].pct - b[y].pct; }).slice(0, 3).map(function (k) { return { k: k, pct: b[k].pct }; }); } catch (e) { return []; } }
function rqChampTodayHTML() {
  var me = (_scq.me || {}), A = rqChampAll(), nC = 0, nS = 0, all = []; A.forEach(function (F) { nC += F.check.length; nS += F.sample.length; all = all.concat(F.check, F.sample); });
  var old = rqOldest(A.reduce(function (L, F) { return L.concat(F.check); }, [])), wk = A.length ? rqWeekNo(A[0].day) : null, nf = Object.keys(_scq.facs || {}).length;
  var h = '<div class="rq-hdr"><span><small>' + rqE(rqT('Quality Champion · ' + nf + ' facilit' + (nf === 1 ? 'y' : 'ies'), 'क्वालिटी चैंपियन · ' + nf + ' केंद्र')) + '</small><b>' + rqE(rqT('Namaste, ', 'नमस्ते, ') + String(me.name || '').split(' ')[0]) + '</b></span>' + (wk ? '<em>' + rqE(rqPhaseWk(A[0].day)) + '</em>' : '') + '</div>';
  h += '<div class="rq-hero"><small>' + rqE(rqT('TO CHECK THIS WEEK', 'इस सप्ताह जाँचना')) + '</small><b>' + (nC + nS) + ' <span>' + rqE(rqT('fixes' + (old != null && all.length ? ' · oldest waiting ' + old + ' day' + (old === 1 ? '' : 's') : ''), 'सुधार')) + '</span></b>'
    + '<div class="rq-split"><span>' + nC + ' · ' + rqE(rqT('the CHO’s fixes', 'CHO के सुधार')) + '</span><span>' + nS + ' · ' + rqE(rqT('staff fixes picked by the app', 'ऐप ने चुने स्टाफ़ के सुधार')) + '</span></div>'
    + (all.length ? '<button type="button" onclick="rqStartAll()">' + rqE(rqT('Start checking', 'जाँच शुरू करें')) + '</button>' : '<p>' + rqE(rqT('Nothing waiting. The CHO’s fixes appear here when they are done.', 'अभी कुछ नहीं। CHO के सुधार पूरे होने पर यहाँ आएँगे।')) + '</p>') + '</div>';
  A.forEach(function (F) {
    h += '<div class="rq-sec"><b>' + rqE(F.f.name || F.code) + '</b><button type="button" class="rq-link" onclick="nfChampFacility(\'' + rqJ(F.code) + '\')">' + rqE(rqT('Day ' + F.day + ' / 60 · open', 'दिन ' + F.day + ' / 60 · खोलें')) + '</button></div>';
    var pr = rqPersonRows(F); h += pr ? '<div class="rq-card rq-pl">' + pr + '</div>' : '';
    var s = rqNextSession(F.code), wk3 = rqWeak(F);
    h += rqSessRowHTML(F, s, wk3);
    h += '<button type="button" class="rq-card rq-row" onclick="nfChampFacility(\'' + rqJ(F.code) + '\')">' + rqIc('building-hospital', '#1E6B5E', 22) + '<span><b>' + rqE(rqT('Facility page', 'केंद्र पेज')) + '</b><small>' + rqE(rqT('Readiness, checks, on track, checkpoint history', 'तैयारी, जाँच, समय पर, चेकपॉइंट इतिहास')) + '</small></span>' + rqIc('chevron-right', '#9AA8A5') + '</button>';
    if (F.ag.n) h += '<div class="rq-card rq-row">' + rqIc('shield-check', F.ag.pct >= RQ.agreeMin ? '#1F7A4A' : '#B4610B', 22) + '<span><b>' + rqE(rqT('You agree with the CHO’s checks: ' + F.ag.pct + '%', 'आप CHO की जाँच से ' + F.ag.pct + '% सहमत')) + '</b><small>' + rqE(rqT(F.ag.ok + ' of ' + F.ag.n + ' sampled staff fixes looked right to you too' + (F.ag.n >= 5 && F.ag.pct < RQ.agreeMin ? ' · the app picks ' + RQ.more + ' per person now' : ''), F.ag.n + ' में से ' + F.ag.ok + ' सही लगे')) + '</small></span></div>';
  });
  return h;
}
// ── the weekly session: plan (Champion proposes) → Supervisor approves → join → checks saved as "session" ──
function rqSessPhase(s) { try { return s ? scqPhase(s) : ''; } catch (e) { return ''; } }
function rqSessChip(s) { var p = rqSessPhase(s), m = { proposed: [rqT('Waiting for approval', 'मंज़ूरी बाकी'), 'a'], upcoming: [rqT('Approved', 'मंज़ूर'), 'g'], live: [rqT('Live now', 'अभी लाइव'), 'g'] }[p]; return m ? '<em class="rq-st ' + m[1] + '">' + rqE(m[0]) + '</em>' : ''; }
function rqPlanSession(code) { if (typeof scqEditSession === 'function') { var r = scqEditSession(null, code); if (r && r.then) r.then(function () { setTimeout(function () { try { nfRenderChampOverview(); if (document.getElementById('rq-agenda')) nfChampView('sessions'); } catch (e) {} }, 600); }); } }
function rqChangeTime(id) { var s = (_scq.sessions || {})[id]; if (s && rqSessPhase(Object.assign({ id: id }, s)) !== 'proposed') { showToast(rqT('The Supervisor has approved this time. Ask the Supervisor to change it.', 'सुपरवाइज़र ने यह समय मंज़ूर कर दिया है। बदलने के लिए सुपरवाइज़र से कहें।'), 'err'); return; } rqPlanSessionEdit(id); }
function rqPlanSessionEdit(id) { var r = scqEditSession(id); if (r && r.then) r.then(function () { setTimeout(function () { try { nfChampView('sessions'); } catch (e) {} }, 600); }); }
function rqSessRowHTML(F, s, wk3) {
  var p = rqSessPhase(s), go = s ? "nfChampView('sessions')" : "rqPlanSession('" + rqJ(F.code) + "')";
  var t = s ? rqT('Weekly session · ', 'साप्ताहिक सत्र · ') + scFmtDateTime(s.startAt) : rqT('Plan this week’s session', 'इस सप्ताह का सत्र तय करें');
  var sub = s ? (p === 'proposed' ? rqT('Waiting for the Supervisor’s approval · agenda ready', 'सुपरवाइज़र की मंज़ूरी बाकी · एजेंडा तैयार') : rqT('Approved · agenda ready: ' + F.check.length + ' + ' + F.sample.length + ' fixes, ' + wk3.length + ' weakest standards', 'मंज़ूर · एजेंडा तैयार'))
    : rqT('Pick a day and time · your Supervisor approves it · agenda ready: ' + F.check.length + ' + ' + F.sample.length + ' fixes', 'दिन और समय चुनें · सुपरवाइज़र मंज़ूर करेंगे');
  return '<button type="button" class="rq-card rq-row" onclick="' + go + '">' + rqIc(s ? 'presentation' : 'calendar-plus', '#1E6B5E', 22) + '<span><b>' + rqE(t) + '</b><small>' + rqE(sub) + '</small></span>' + rqIc('chevron-right', '#9AA8A5') + '</button>';
}
function rqEvList(F) { var seen = {}, out = []; F.check.forEach(function (x) { var e = x.ev || ''; if (e && !seen[e]) { seen[e] = 1; out.push(e); } }); return out.slice(0, 3); }
function rqSessionAgendaHTML() {
  var A = rqChampAll(); if (!A.length) return '';
  return A.map(function (F) { var s = rqNextSession(F.code), p = rqSessPhase(s), wk3 = rqWeak(F), by = {}, ev = rqEvList(F); F.sample.forEach(function (x) { by[x.name] = (by[x.name] || 0) + 1; });
    var mins = Math.max(5, Math.round(F.check.length * 0.5)), sm = F.sample.length ? 5 : 0;
    var btns = !s ? '<button type="button" class="rq-btn" onclick="rqPlanSession(\'' + rqJ(F.code) + '\')">' + rqE(rqT('Plan this week’s session', 'इस सप्ताह का सत्र तय करें')) + '</button>'
      : (p === 'live' ? '<button type="button" class="rq-btn" onclick="scqJoin(\'' + rqJ(s.id) + '\')">' + rqIc('video') + ' ' + rqE(rqT('Join the call', 'कॉल से जुड़ें')) + '</button>' : '')
        + '<button type="button" class="rq-btn' + (p === 'live' ? ' ghost' : '') + '" onclick="rqStartAll(\'' + rqJ(F.code) + '\',true)">' + rqE(rqT('Start the session', 'सत्र शुरू करें')) + '</button>'
        + '<button type="button" class="rq-btn ghost" onclick="rqChangeTime(\'' + rqJ(s.id) + '\')">' + rqE(rqT('Change the time', 'समय बदलें')) + '</button>';
    return '<div class="rq-agenda"><div class="rq-top"><span><small>' + rqE((F.f.name || F.code) + (s ? ' · ' + scFmtDateTime(s.startAt) : '') + ' · 30 min') + '</small><b>' + rqE(rqT('Weekly session', 'साप्ताहिक सत्र')) + '</b></span>' + rqSessChip(s) + '</div>'
      + (!s ? '<div class="rq-note">' + rqIc('info-circle', '#1E6B5E', 18) + '<span><b>' + rqE(rqT('How a session is set up', 'सत्र कैसे तय होता है')) + '</b>' + rqE(rqT('1. You pick a day and time (and the video link). 2. Your Supervisor approves it. 3. At the time, join the call and check the fixes on this agenda — each check is saved as “session”.', '1. आप दिन और समय चुनें। 2. सुपरवाइज़र मंज़ूर करें। 3. समय पर कॉल से जुड़ें और इस एजेंडा के सुधार जाँचें।')) + '</span></div>' : '')
      + '<div class="rq-card"><span class="rq-k2">' + rqE(rqT('AGENDA · BUILT BY THE APP', 'एजेंडा · ऐप ने बनाया')) + '</span>'
      + '<div class="rq-ag">' + rqIc('user-check', '#1E6B5E', 20) + '<span><b>' + rqE(rqT('The CHO’s fixes', 'CHO के सुधार')) + '</b><small>' + rqE(rqT(F.check.length + ' waiting · about ' + mins + ' min', F.check.length + ' बाकी · लगभग ' + mins + ' मिनट')) + '</small></span><em class="a">' + F.check.length + '</em></div>'
      + '<div class="rq-ag">' + rqIc('users', '#1E6B5E', 20) + '<span><b>' + rqE(rqT('Staff fixes picked by the app', 'ऐप ने चुने स्टाफ़ के सुधार')) + '</b><small>' + rqE((Object.keys(by).map(function (k) { return k + ' ' + by[k]; }).join(' · ') || rqT('none this week', 'इस सप्ताह नहीं')) + (sm ? ' · ' + sm + ' min' : '')) + '</small></span><em>' + F.sample.length + '</em></div>'
      + '<div class="rq-ag">' + rqIc('target', '#1E6B5E', 20) + '<span><b>' + rqE(rqT(wk3.length + ' weakest standards', wk3.length + ' सबसे कमज़ोर मानक')) + '</b><small>' + rqE(wk3.map(function (w) { return w.k + ' ' + w.pct + '%'; }).join(' · ') + rqT(' · what to fix next week', ' · अगले सप्ताह क्या सुधारें')) + '</small></span><em>' + wk3.length + '</em></div></div>'
      + '<div class="rq-card"><span class="rq-k2">' + rqE(rqT('BEFORE THE CALL', 'कॉल से पहले')) + '</span><small class="rq-p">' + rqE(rqT((ev.length ? 'You will ask to see: ' + ev.join(' · ') + '. ' : '') + 'Tell the CHO the time and the fixes on the agenda, so the registers are ready. Cover patient names on camera.', (ev.length ? 'आप देखने को कहेंगे: ' + ev.join(' · ') + '। ' : '') + 'CHO को समय और एजेंडा के सुधार बताएँ, ताकि रजिस्टर तैयार रहें। कैमरे पर मरीज़ों के नाम ढकें।')) + '</small></div>'
      + btns
      + '<div class="rq-note">' + rqIc('info-circle', '#1E6B5E', 18) + '<span><b>' + rqE(rqT('Checks made in the session', 'सत्र में की गई जाँच')) + '</b>' + rqE(rqT('Each check is saved with “video · session”, so the Supervisor can see when and how it was done.', 'हर जाँच “वीडियो · सत्र” के साथ सहेजी जाती है।')) + '</span></div></div>'; }).join('');
}
// ── the facility page (Q6 for the Champion, S2 for the Supervisor) ──
function rqHeroHTML(f, P) {
  var A = null; try { A = scFacilityReadiness(f.progId, P, f.staff || {}); } catch (e) {}
  var D = typeof nfgDates === 'function' ? nfgDates(f) : null, d = rqDay(f), pct = A ? A.pct : null, base = A && A.baseline && A.baseline.assessed ? A.baseline.pct : null;
  var ph = d == null ? '' : d <= 7 ? rqT('Baseline', 'बेसलाइन') : d <= 49 ? rqT('Implementation', 'कार्यान्वयन') : d <= 56 ? rqT('End-line', 'एंड-लाइन') : rqT('Readiness week', 'तैयारी सप्ताह');
  var deg = Math.round(3.6 * (pct || 0));
  return '<div class="rq-fhero"><div class="rq-fh1"><span><small>' + rqE(ph + (d != null ? ' · ' + rqT('Day ' + Math.min(d, 60) + ' of 60', 'दिन ' + Math.min(d, 60) + ' / 60') : '')) + '</small><b>' + rqE(D ? rqT('Graduation ', 'ग्रेजुएशन ') + nfgFmt(D.last) : '') + '</b></span><span class="rq-ring" style="--deg:' + deg + 'deg"><b>' + (pct == null ? '—' : pct + '%') + '</b><small>' + rqE(rqT('Readiness', 'तैयारी')) + '</small></span></div>'
    + '<div class="rq-fh2"><span><b class="o">' + (base == null ? '—' : base + '%') + '</b>' + rqE(rqT('Baseline', 'बेसलाइन')) + '</span><span><b>' + (base == null || pct == null ? '—' : (pct - base >= 0 ? '+' : '') + (pct - base)) + '</b>' + rqE(rqT('Growth', 'बढ़त')) + '</span><span><b>' + (A && A.coverage ? A.coverage.assessed + '/' + A.coverage.total : '—') + '</b>' + rqE(rqT('checked', 'जाँचे')) + '</span></div></div>'
    + (A && A.nqas && !A.nqas.meets ? '<div class="rq-nq">' + rqIc('alert-triangle', '#B42318', 20) + '<span><b>' + rqE(rqT('Not yet at the NQAS criteria', 'अभी NQAS मानदंड तक नहीं')) + '</b><small>' + rqE(rqT('Overall ' + A.pct + '% (needs 70%)' + ((A.nqas.aocFails || []).length ? ' · Areas ' + A.nqas.aocFails.join(', ') + ' below 70%' : '') + ((A.nqas.stdFails || []).length ? ' · ' + A.nqas.stdFails.length + ' Standards below minimum' : ''), 'कुल ' + A.pct + '% (70% चाहिए)')) + '</small></span></div>' : '');
}
function rqTiles(L) { return '<div class="rq-tiles">' + L.map(function (t) { return '<div><b class="' + (t[2] || '') + '">' + t[0] + '</b><small>' + rqE(t[1]) + '</small></div>'; }).join('') + '</div>'; }
function rqFixCounts(P) { try { return scFixCounts(P); } catch (e) { return { done: 0, checked: 0 }; } }
function rqDoubtStats(P) { var sent = 0, open = 0; Object.keys(P || {}).forEach(function (m) { Object.keys(P[m] || {}).forEach(function (k) { var r = P[m][k]; if (!r || !r.fxh) return; Object.keys(r.fxh).forEach(function (c) { var H = r.fxh[c] || {}; Object.keys(H).forEach(function (id) { if (H[id] && H[id].ok === false) sent++; }); var lc = rqLast(r, +String(c).replace(/^c/, '')), fx = cOf(r.fx, +String(c).replace(/^c/, '')); if (lc && lc.ok === false && (!fx || String(lc.at) >= String(fx.at || ''))) open++; }); }); }); return { sent: sent, open: open }; }
function rqOnTrack(code, f, P) { try { var c = nfgComp({ code: code, fac: f, progress: P, staff: f.staff || {}, progId: f.progId }); return c; } catch (e) { return null; } }
function rqStateChip(c) { var m = { ontrack: ['On track', 'g'], slipping: ['Slipping', 'a'], behind: ['Behind', 'r'] }, x = m[c && c.state] || null; return x ? '<em class="rq-st ' + x[1] + '">' + rqE(x[0]) + '</em>' : ''; }
function rqBehind(code, f, P) {
  var out = [], d = rqDay(f); if (!rqOn(f) || d == null) return out; var ctx = rqCtx(code, f, P);
  Object.keys(f.staff || {}).forEach(function (m) { var s = f.staff[m]; if (!s || s.disabled || s.role === 'MO') return; var miss = 0;
    try { for (var di = 7; di < d - 1 && di <= 48; di++) { var r = (P[m] || {})['day_' + di]; if (r && r.taskDone) continue; var T = imfTodayList(imfItems(ctx, di, m, s.role || 'CHO'), di); if (T.length) miss++; } } catch (e) {}
    out.push({ mob: m, name: String(s.name || m).split(' ')[0], role: s.role || 'CHO', miss: miss }); });
  return out;
}
function rqFacPageHTML(code, f, P, role) {
  var fc = rqFixCounts(P), ag = rqAgree(P, f.staff), ds = rqDoubtStats(P), I = rqChampItems(code, f, P), c = rqOnTrack(code, f, P), qc = typeof rfHasQc === 'function' && rfHasQc(code);
  var only = role === 'checks'; if (only) role = 'champion';
  var h = only ? '' : rqHeroHTML(f, P);
  if (role === 'champion') h += '<div class="rq-card"><span class="rq-k2">' + rqE(rqT('CHECKS', 'जाँच')) + '</span>' + rqTiles([[fc.checked + '/' + fc.done, rqT('fixes checked', 'सुधार जाँचे')], [I.check.length, rqT('waiting for you', 'आपके लिए बाकी'), 'a'], [ag.pct == null ? '—' : ag.pct + '%', rqT('you agree with the CHO', 'CHO से सहमति'), 'g']]) + '<small class="rq-p">' + rqE(rqT('Doubts: ' + ds.sent + ' sent back · ' + ds.open + ' open', 'संदेह: ' + ds.sent + ' वापस भेजे · ' + ds.open + ' खुले')) + '</small></div>';
  else { var tw = rqTwice(code, f, P).length, esc = rqEscOpen(code); h += '<div class="rq-card"><span class="rq-k2">' + rqE(rqT('FIXES AND CHECKS', 'सुधार और जाँच')) + '</span>' + rqTiles([[fc.done, rqT('fixes done', 'सुधार हुए')], [fc.checked, rqT('checked', 'जाँचे'), 'g'], [I.check.length, qc ? rqT('with the Champion', 'चैंपियन के पास') : rqT('waiting for you', 'आपके लिए'), 'a']]) + rqTiles([[ag.pct == null ? '—' : ag.pct + '%', rqT('checks agree', 'जाँच सहमति'), 'g'], [tw, rqT('doubted twice', 'दो बार संदेह'), 'q'], [esc, rqT('escalations', 'एस्केलेशन'), 'a']]) + '</div>'; }
  if (c && c.state !== 'notstarted') h += '<div class="rq-card"><span class="rq-k2">' + rqE(rqT('ON TRACK?', 'सही राह पर?')) + ' ' + rqStateChip(c) + '</span>' + rqTiles([[c.onTime, rqT('cards on their day', 'अपने दिन पर'), 'g'], [c.late, rqT('done late', 'देर से'), 'a'], [c.missing, rqT('not done', 'नहीं हुए'), 'r']]) + '</div>';
  if (role !== 'champion') { var B = rqBehind(code, f, P); if (B.length) h += '<div class="rq-card rq-pl"><span class="rq-k2">' + rqE(rqT('PEOPLE', 'लोग')) + '</span>' + B.map(function (b) { return '<div class="rq-pr"><span class="rq-av">' + rqE(b.name.charAt(0)) + '</span><span><b>' + rqE(b.name + ' · ' + b.role) + '</b><small>' + rqE(b.miss ? rqT(b.miss + ' day' + (b.miss === 1 ? '' : 's') + ' of fixes not done', b.miss + ' दिन के सुधार बाकी') : rqT('fixes on their day', 'सुधार अपने दिन पर')) + '</small></span><em class="' + (b.miss >= 2 ? 'r' : 'g') + '">' + rqE(b.miss >= 2 ? rqT('behind', 'पीछे') : rqT('on time', 'समय पर')) + '</em></div>'; }).join('') + '</div>'; }
  if (only) return h;
  var row = function (ic, t, s, go) { return '<button type="button" class="rq-mrow" onclick="' + go + '">' + rqIc(ic, '#1E6B5E', 20) + '<span><b>' + rqE(t) + '</b>' + (s ? '<small>' + rqE(s) + '</small>' : '') + '</span>' + rqIc('chevron-right', '#9AA8A5') + '</button>'; };
  h += '<div class="rq-card rq-menu">' + row('list-check', rqT('Checkpoints · history', 'चेकपॉइंट · इतिहास'), rqT('Baseline → fix → check, for every checkpoint', 'हर चेकपॉइंट: बेसलाइन → सुधार → जाँच'), "rqCpList('" + rqJ(code) + "')")
    + (role === 'champion' ? row('chart-bar', rqT('Readiness', 'तैयारी'), rqT('Areas, standards, timeline', 'क्षेत्र, मानक, समय-रेखा'), "rqFacMore('" + rqJ(code) + "','readiness')") + row('clipboard-list', rqT('Action plan', 'कार्य योजना'), rqT('From the Supervisor', 'सुपरवाइज़र से'), "rqFacMore('" + rqJ(code) + "','gaps')")
      : row('box', rqT('Escalations', 'एस्केलेशन'), rqT(rqEscOpen(code) + ' open', rqEscOpen(code) + ' खुले'), "rqEscList('" + rqJ(code) + "')") + row('target', rqT('Mock assessment visit', 'मॉक आकलन विज़िट'), rqT('Week 4–5 · 10 random checkpoints', 'सप्ताह 4–5 · 10 चेकपॉइंट'), "rqMockStart('" + rqJ(code) + "')") + row('certificate', rqT('End-line check', 'एंड-लाइन जाँच'), rqT('Day 58 by sample · your sign-off on Day 59', 'दिन 58 · आपका साइन-ऑफ़ दिन 59'), "rqEndOpen('" + rqJ(code) + "')"))
    + (role === 'champion' ? row('certificate', rqT('End-line check', 'एंड-लाइन जाँच'), rqT('Day 58 · a sample, not every line', 'दिन 58 · नमूना'), "rqEndOpen('" + rqJ(code) + "')") + row('box', rqT('Raise an escalation', 'एस्केलेशन उठाएँ'), rqT('Supplies, staff posts, buildings', 'आपूर्ति, पद, भवन'), "rqEscRaise('" + rqJ(code) + "','')") : '') + '</div>';
  return h;
}
function rqFacMore(code, tab) {
  var host = document.getElementById('rq-fmore'); if (!host) return; host.innerHTML = '<div id="rq-fins"></div>';
  var f = (_scq.facs || {})[code]; scMountInsights('rq-fins', { code: code, fac: f, staff: f.staff || {}, progress: (_scq.prog || {})[code] || {} }).then(function () { try { scInsTab('rq-fins', tab); } catch (e) {} });
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ══ escalations (S3) ══
var _rqEsc = {};
async function rqEscLoad(code) { try { _rqEsc[code] = (await fbGet('sc_escal/' + code)) || {}; } catch (e) { _rqEsc[code] = _rqEsc[code] || {}; } return _rqEsc[code]; }
function rqEscOpen(code) { var E = _rqEsc[code] || {}; return Object.keys(E).filter(function (k) { return E[k] && E[k].st === 'open'; }).length; }
var RQ_CAT = [['supplies', 'Supplies', 'आपूर्ति'], ['post', 'Staff post', 'स्टाफ़ पद'], ['building', 'Building', 'भवन']];
async function rqEscRaise(code, cpId) {
  var me = rqMe(); var v = await scDialog({ title: rqT('Needs support beyond the facility', 'केंद्र से बाहर की मदद चाहिए'), icon: '', okLabel: rqT('Send to the Supervisor', 'सुपरवाइज़र को भेजें'),
    fields: [{ key: 'cat', label: rqT('What kind?', 'किस तरह की?'), type: 'select', value: 'supplies', options: RQ_CAT.map(function (c) { return { value: c[0], label: rqT(c[1], c[2]) }; }) },
      { key: 't', label: rqT('What is needed', 'क्या चाहिए'), required: true, placeholder: rqT('e.g. Weighing scale for adults is broken', 'जैसे वयस्कों का वज़न तराज़ू खराब है') },
      { key: 'd', label: rqT('Why the fix cannot be done without it (optional)', 'इसके बिना सुधार क्यों नहीं हो सकता (वैकल्पिक)'), type: 'textarea' }],
    validate: function (x) { return String(x.t || '').trim().length > 300 ? rqT('Keep it under 300 letters.', '300 अक्षरों से कम रखें।') : null; } });
  if (!v) return;
  var rec = scClean({ t: String(v.t).trim(), d: String(v.d || '').trim() || null, cat: v.cat || 'supplies', st: 'open', at: rqNow(), by: me.name, byRole: me.role, byMob: (typeof appMode !== 'undefined' && appMode === 'sc-champion') ? String((_scq.me || {}).id || '') : String((typeof choState !== 'undefined' && choState.staffMobile) || ''), cp: cpId || null });
  try { var ref = db.ref('sc_escal/' + code).push(); await ref.set(rec); (_rqEsc[code] = _rqEsc[code] || {})[ref.key] = rec; showToast(rqT('Sent. The Supervisor sees it today.', 'भेजा गया। सुपरवाइज़र आज देखेंगे।'), 'ok'); }
  catch (e) { showToast(rqT('Could not send — check the internet and try again.', 'नहीं भेजा जा सका — इंटरनेट जाँचें।'), 'err'); }
}
async function rqEscList(code) {
  var E = await rqEscLoad(code), f = (scMasterFacilities || {})[code] || {}, ks = Object.keys(E).sort(function (a, b) { return String(E[b].at).localeCompare(String(E[a].at)); });
  var ov = document.createElement('div'); ov.className = 'rq-ov rq-hist'; ov.id = 'rq-escl';
  ov.innerHTML = '<div class="rq-page"><div class="rq-top"><button type="button" class="rq-x" onclick="document.getElementById(\'rq-escl\').remove()" aria-label="Close">' + rqIc('arrow-left') + '</button><span><small>' + rqE(f.name || code) + '</small><b>' + rqE(rqT('Escalations', 'एस्केलेशन')) + '</b></span></div>'
    + (ks.length ? '<div class="rq-card">' + ks.map(function (k) { var e = E[k]; return '<button type="button" class="rq-cpr" onclick="rqEscEdit(\'' + rqJ(code) + '\',\'' + rqJ(k) + '\')"><span><small>' + rqE(((RQ_CAT.filter(function (c) { return c[0] === e.cat; })[0] || [])[1] || '') + ' · ' + (e.by || '') + ' · ' + rqDate(e.at)) + '</small><b>' + rqE(e.t) + '</b>' + (e.owner ? '<small>' + rqE(rqT('Who: ', 'कौन: ') + e.owner + (e.due ? ' · ' + rqT('by ', 'तक ') + rqDate(e.due) : '')) + '</small>' : '') + '</span><em class="' + (e.st === 'open' ? 'a' : 'g') + '">' + rqE(e.st === 'open' ? rqT('open', 'खुला') : rqT('resolved', 'हल')) + '</em></button>'; }).join('') + '</div>' : '<div class="rq-card"><small class="rq-p">' + rqE(rqT('No escalations. The CHO or the Champion raises one from a fix when something is needed from outside the facility.', 'कोई एस्केलेशन नहीं।')) + '</small></div>')
    + '<div class="rq-note">' + rqIc('info-circle', '#1E6B5E', 18) + '<span><b>' + rqE(rqT('Only what fixes cannot solve', 'सिर्फ़ वह जो सुधार से हल न हो')) + '</b>' + rqE(rqT('For Sub-Centres the daily fixes come from the baseline automatically. Escalations are for supplies, staff posts and buildings — raised by the CHO or the Champion.', 'उप-केंद्र के रोज़ के सुधार बेसलाइन से अपने-आप आते हैं। एस्केलेशन आपूर्ति, पद और भवन के लिए हैं।')) + '</span></div></div>';
  document.body.appendChild(ov);
}
async function rqEscEdit(code, id) {
  var e = (_rqEsc[code] || {})[id]; if (!e) return; var can = appMode === 'sc-supervisor' || appMode === 'sc-admin';
  if (!can) { showToast(rqT('The Supervisor sets who acts and resolves it.', 'सुपरवाइज़र तय करते हैं।'), 'ok'); return; }
  var v = await scDialog({ title: e.t, okLabel: rqT('Save — the CHO sees it', 'सहेजें — CHO देखेंगे'), wide: false,
    fields: [{ type: 'info', text: (e.by ? rqT('Raised by ', 'उठाया: ') + e.by + ' · ' + rqDate(e.at) : '') + (e.d ? ' — ' + e.d : '') },
      { key: 'owner', label: rqT('Who acts', 'कौन करेगा'), value: e.owner || '', placeholder: rqT('e.g. Block Programme Manager', 'जैसे ब्लॉक कार्यक्रम प्रबंधक') },
      { key: 'due', label: rqT('By (date)', 'तारीख तक'), type: 'date', value: e.due || '' },
      { key: 'note', label: rqT('Note to the CHO (optional)', 'CHO के लिए टिप्पणी'), type: 'textarea', value: e.note || '' },
      { key: 'st', label: rqT('Status', 'स्थिति'), type: 'select', value: e.st || 'open', options: [{ value: 'open', label: rqT('Open', 'खुला') }, { value: 'resolved', label: rqT('Resolved', 'हल') }] }] });
  if (!v) return; var up = scClean({ owner: String(v.owner || '').trim() || null, due: v.due || null, note: String(v.note || '').trim() || null, st: v.st || 'open', updAt: rqNow(), updBy: rqMe().name });
  try { await db.ref('sc_escal/' + code + '/' + id).update(up); Object.assign(e, up); var o = document.getElementById('rq-escl'); if (o) o.remove(); rqEscList(code); showToast(rqT('Saved.', 'सहेजा।'), 'ok'); } catch (er) { showToast(rqT('Could not save.', 'सेव नहीं हुआ।'), 'err'); }
}

// ══ mock assessment visit (S4) ══
var _rqMock = null;
function rqMockStart(code) {
  var f = (scMasterFacilities || {})[code] || ((_scq && _scq.facs) || {})[code], P = ((typeof scMasterProgress !== 'undefined' && scMasterProgress) || {})[code] || ((_scq && _scq.prog) || {})[code] || {}; if (!f) return;
  var ctx = rqCtx(code, f, P), cps = (typeof scPkgNqas === 'function' ? scPkgNqas(f.progId) : []).filter(function (cp) { return imfImplLoc(f.progId, cp.id); });
  var seed = rqIst(rqNow()) + code, pick = cps.map(function (cp) { return { cp: cp, h: rqHash(seed + cp.id) }; }).sort(function (a, b) { return a.h - b.h; }).slice(0, RQ.mockN).map(function (x) { var loc = imfImplLoc(f.progId, x.cp.id), day = scImplDay(f.progId, loc.di), cp = (day && day.cps[loc.ci]) || x.cp, L = imfLines(ctx, cp), sc = imfScoreOf(L.S, function (sl) { return L.st[sl.id].now; }); return { cp: cp, self: sc, you: null }; });
  _rqMock = { code: code, f: f, P: P, ctx: ctx, items: pick, i: 0, id: db.ref('sc_mock/' + code).push().key, at: rqNow() }; rqMockPaint();
}
function rqScLbl(v) { return v == null ? '—' : v >= 2 ? rqT('Met', 'पूरा') : v >= 1 ? rqT('Partly', 'आंशिक') : rqT('Not met', 'पूरा नहीं'); }
function rqMockPaint() {
  var M = _rqMock; if (!M) return; var ov = document.getElementById('rq-mock'); if (!ov) { ov = document.createElement('div'); ov.id = 'rq-mock'; ov.className = 'rq-ov'; document.body.appendChild(ov); }
  var done = M.items.filter(function (x) { return x.you != null; }), diff = done.filter(function (x) { return x.you !== x.self; }), cur = M.items[M.i];
  var list = M.items.map(function (x, i) { return '<div class="rq-mk' + (i === M.i ? ' cur' : '') + '"><b>' + rqE(x.cp.id) + '</b><span>' + rqE(rqScLbl(x.self)) + '</span><em class="' + (x.you == null ? '' : x.you === x.self ? 'g' : 'r') + '">' + rqE(x.you == null ? '·' : rqScLbl(x.you)) + '</em></div>'; }).join('');
  ov.innerHTML = '<div class="rq-page"><div class="rq-top"><button type="button" class="rq-x" onclick="document.getElementById(\'rq-mock\').remove()" aria-label="Close">' + rqIc('arrow-left') + '</button><span><small>' + rqE(rqT('Week 4–5 · on site · ', 'सप्ताह 4–5 · ') + (M.f.name || M.code)) + '</small><b>' + rqE(rqT('Mock assessment', 'मॉक आकलन')) + '</b></span></div>'
    + (cur ? '<div class="rq-card"><span class="rq-meta">' + rqE(cur.cp.id + ' · ' + (M.i + 1) + ' / ' + M.items.length) + '</span><b class="rq-title">' + rqE(imfTitle(cur.cp)) + '</b><small class="rq-p">' + rqE(rqT('Staff say: ', 'स्टाफ़: ') + rqScLbl(cur.self)) + '</small><span class="rq-k2">' + rqE(rqT('WHAT DID YOU FIND, ON SITE?', 'आपने मौके पर क्या पाया?')) + '</span><div class="rq-chips">' + [[2, 'Met', 'पूरा'], [1, 'Partly', 'आंशिक'], [0, 'Not met', 'पूरा नहीं']].map(function (o) { return '<button type="button" class="' + (cur.you === o[0] ? 'on' : '') + '" onclick="rqMockSet(' + o[0] + ')">' + rqE(rqT(o[1], o[2])) + '</button>'; }).join('') + '</div></div>' : '')
    + '<div class="rq-card"><span class="rq-k2">' + rqE(rqT(RQ.mockN + ' CHECKPOINTS PICKED AT RANDOM', RQ.mockN + ' चेकपॉइंट, यादृच्छिक')) + '</span><div class="rq-mk h"><b>' + rqE(rqT('Checkpoint', 'चेकपॉइंट')) + '</b><span>' + rqE(rqT('staff say', 'स्टाफ़')) + '</span><em>' + rqE(rqT('you found', 'आपने पाया')) + '</em></div>' + list + '</div>'
    + '<div class="rq-card rq-row">' + rqIc('target', '#B4610B', 24) + '<span><b>' + rqE(rqT('Honesty gap so far: ' + diff.length + ' of ' + done.length, 'अब तक अंतर: ' + done.length + ' में से ' + diff.length)) + '</b><small>' + rqE(rqT('Where the staff answer and what you found differ. They go back as fixes, and the Champion samples more next week.', 'जहाँ स्टाफ़ का उत्तर और आपकी जाँच अलग है। ये फिर से सुधार बनते हैं।')) + '</small></span></div>'
    + (done.length === M.items.length ? '<button type="button" class="rq-btn" onclick="rqMockSave()">' + rqE(rqT('Save the visit', 'विज़िट सहेजें')) + '</button>' : '<button type="button" class="rq-btn" onclick="rqMockNext()">' + rqE(rqT('Next checkpoint', 'अगला चेकपॉइंट')) + '</button>')
    + '<div class="rq-note">' + rqIc('info-circle', '#1E6B5E', 18) + '<span><b>' + rqE(rqT('Good practice for the real assessment', 'असली आकलन का अभ्यास')) + '</b>' + rqE(rqT('Same questions, on site, with the evidence in hand — once per facility, in Week 4 or 5.', 'वही प्रश्न, मौके पर, सबूत के साथ — हर केंद्र में एक बार, सप्ताह 4 या 5 में।')) + '</span></div></div>';
}
function rqMockSet(v) { var M = _rqMock; if (!M) return; M.items[M.i].you = v; rqMockPaint(); }
function rqMockNext() { var M = _rqMock; if (!M) return; if (M.items[M.i].you == null) { showToast(rqT('Tap what you found.', 'बताएँ आपने क्या पाया।'), 'err'); return; } var n = M.items.findIndex(function (x) { return x.you == null; }); M.i = n < 0 ? M.i : n; rqMockPaint(); }
async function rqMockSave() {
  var M = _rqMock; if (!M) return; var me = rqMe(), at = rqNow(), items = {}, diff = 0, up = {};
  M.items.forEach(function (x) { items[x.cp.id.replace(/[.#$\[\]\/]/g, '_')] = { cp: x.cp.id, self: x.self, you: x.you }; if (x.you !== x.self) diff++;
    // a line staff call met but found otherwise goes back to its owner as a fix (a second look, Doubt)
    if (x.you != null && x.self != null && x.you < x.self) { var loc = imfImplLoc(M.f.progId, x.cp.id); if (!loc) return; Object.keys(M.P).forEach(function (mob) { var r = (M.P[mob] || {})['day_' + loc.di], fx = r && cOf(r.fx, loc.ci); if (!fx || fx.st !== 'done') return; var A = cOf(r.fxAns, loc.ci) || {}, ln = {}; Object.keys(A).forEach(function (k) { ln[k] = 0; });
      var v = scClean({ ok: false, by: me.name, byRole: me.role, at: at, via: 'visit', ln: ln, why: null, note: rqT('Mock assessment: found ' + rqScLbl(x.you).toLowerCase() + ' on site', 'मॉक आकलन'), fixAt: fx.at }), hid = db.ref('x').push().key;
      up[scProgressPath(M.code, mob, loc.di) + '/fxq/c' + loc.ci] = v; up[scProgressPath(M.code, mob, loc.di) + '/fxh/c' + loc.ci + '/' + hid] = Object.assign({ k: 'fxq', mock: true }, v); }); } });
  up['sc_mock/' + M.code + '/' + M.id] = scClean({ at: at, by: me.name, byRole: me.role, items: items, n: M.items.length, diff: diff });
  try { await db.ref().update(up); showToast(rqT('Visit saved · honesty gap ' + diff + ' of ' + M.items.length, 'विज़िट सहेजी'), 'ok'); var o = document.getElementById('rq-mock'); if (o) o.remove(); _rqMock = null; }
  catch (e) { showToast(rqT('Could not save — check the internet and try again.', 'सेव नहीं हुआ।'), 'err'); }
}

// ══ end-line check by sample (S5) ══
var _rqEnd = null;
// End-line check (7 Dec 2026, design B2): a sample of lines staff marked met in the end-line (Days 50–56), the ones that
// changed from the baseline first; one line at a time with the baseline and end-line answers, how it was checked and,
// for "Not met", what was seen. sc_endchk/{code}: res/{k} 1|0, why/{k}, via/{k}, sent, sign.
async function rqEndOpen(code) {
  var f = ((typeof scMasterFacilities !== 'undefined' && scMasterFacilities) || {})[code] || ((_scq && _scq.facs) || {})[code], P = ((typeof scMasterProgress !== 'undefined' && scMasterProgress) || {})[code] || ((_scq && _scq.prog) || {})[code] || {}; if (!f) return;
  var rec = null; try { rec = await fbGet('sc_endchk/' + code); } catch (e) {}
  var d = rqDay(f), ctx = rqCtx(code, f, P), lines = [];
  Object.keys(P).forEach(function (mob) { for (var di = 49; di <= 55; di++) { var r = (P[mob] || {})['day_' + di]; if (!r || !r.blAns) continue; var day = scDayDef(f.progId, di), b = ((P[mob] || {})['day_' + (di - 49)] || {}).blAns || {};
      Object.keys(r.blAns).forEach(function (c) { var ci = +String(c).replace(/^c/, ''), A = r.blAns[c] || {}, cp = day && day.cps[ci]; if (!cp) return; var S = blsSlots(cp, ctx.flags), B = b['c' + ci] || {};
        Object.keys(A).forEach(function (sid) { var s = S.filter(function (z) { return z.id === sid; })[0]; if (!s) return; var v = blsVal(s, A[sid]), bv = blsVal(s, B[sid]);
          lines.push({ mob: mob, di: di, ci: ci, sid: sid, s: s, cp: cp, v: A[sid], now: v, base: bv, changed: bv !== null && bv < 0.9999 && v !== null && v >= 0.9999, k: mob + '|' + di + '|' + ci + '|' + sid }); }); }); } });
  _rqEnd = { code: code, f: f, P: P, rec: rec || {}, lines: lines, day: d, i: 0, via: '', why: '' }; rqEndPaint();
}
function rqEndKey(k) { return k.replace(/[.#$\[\]\/]/g, '_'); }
function rqEndPick() {
  var E = _rqEnd, seed = E.code + '|endline', res = E.rec.res || {}, diff = Object.keys(res).filter(function (k) { return res[k] === 0; }).length;
  var L = E.lines.filter(function (x) { return x.now !== null && x.now >= 0.9999; }).sort(function (a, b) { return (b.changed - a.changed) || (rqHash(seed + a.k) - rqHash(seed + b.k)); });
  var n = RQ.endN + (diff >= RQ.endDiff ? RQ.endMore : 0); return L.slice(0, n);
}
function rqEndAns(x, v) { var s = x.s; if (v === null || v === undefined) return rqT('not answered', 'उत्तर नहीं'); if (s.kind === 'mcq') return v >= 0.9999 ? rqT('right', 'सही') : rqT('wrong', 'गलत'); return v >= 0.9999 ? rqT('Met', 'पूरा') : v <= 0 ? rqT('Not met', 'पूरा नहीं') : Math.round(v * 100) + '%'; }
function rqEndPaint() {
  var E = _rqEnd; if (!E) return; var ov = document.getElementById('rq-end'); if (!ov) { ov = document.createElement('div'); ov.id = 'rq-end'; ov.className = 'rq-ov'; document.body.appendChild(ov); }
  var sup = appMode === 'sc-supervisor' || appMode === 'sc-admin', res = E.rec.res || {}, pick = rqEndPick(), ag = pick.filter(function (x) { return res[rqEndKey(x.k)] === 1; }).length, df = pick.filter(function (x) { return res[rqEndKey(x.k)] === 0; }).length, left = pick.length - ag - df;
  var nm = function (mob) { return String(((E.f.staff || {})[mob] || {}).name || mob).split(' ')[0]; };
  var top = '<div class="rq-top"><button type="button" class="rq-x" onclick="document.getElementById(\'rq-end\').remove()" aria-label="Close">' + rqIc('arrow-left') + '</button><span><small>' + rqE((E.f.name || E.code) + (E.day != null ? rqT(' · Day ' + E.day + ' of 60', ' · दिन ' + E.day + ' / 60') : '')) + '</small><b>' + rqE(rqT('End-line check', 'एंड-लाइन जाँच')) + '</b></span>' + (pick.length && E.day >= 57 ? '<em class="rq-endn">' + (ag + df) + ' ' + rqE(rqT('of', 'में से')) + ' ' + pick.length + '</em>' : '') + '</div>';
  var body, cur = !sup && !E.rec.sent ? pick.filter(function (x) { return res[rqEndKey(x.k)] == null; })[0] : null;
  if (E.day == null || E.day < 57 || !pick.length) body = '<div class="rq-card"><small class="rq-p">' + rqE(rqT('Opens in the readiness week (Days 57–58), after the end-line days 50–56. The app then picks ' + RQ.endN + ' lines staff marked met, the ones that changed since the baseline first; if ' + RQ.endDiff + ' or more differ, it picks ' + RQ.endMore + ' more.', 'तैयारी सप्ताह (दिन 57–58) में खुलेगा। ऐप ' + RQ.endN + ' पूरी बताई गई पंक्तियाँ चुनेगा, बेसलाइन से बदली पहले।')) + (E.day != null ? ' ' + rqE(rqT('Today is Day ' + E.day + '.', 'आज दिन ' + E.day + '।')) : '') + '</small></div>';
  else if (cur) {
    var k = rqEndKey(cur.k), ev = ''; try { var f2 = nfFixOf(cur.cp, null); ev = f2 ? (rqHi() && f2.evh ? f2.evh : f2.ev) : ''; } catch (e) {}
    body = '<div class="rq-prog"><i style="width:' + Math.round((ag + df) * 100 / pick.length) + '%"></i></div>'
      + '<small class="rq-p">' + rqE(rqT('A sample of lines marked met in the end-line. Lines that changed from Not met come first.', 'एंड-लाइन में पूरी बताई गई पंक्तियों का नमूना। बेसलाइन से बदली पंक्तियाँ पहले।')) + '</small>'
      + '<div class="rq-card rq-endc"><i class="rq-band"></i>' + (cur.changed ? '<span class="rq-tag a">' + rqE(rqT('CHANGED SINCE BASELINE', 'बेसलाइन से बदला')) + '</span> ' : '') + '<span class="rq-k">' + rqE(rqLineKind(cur.s)) + '</span>'
      + '<span class="rq-meta">' + rqE(cur.cp.id + ' · ' + rqT('Day ', 'दिन ') + (cur.di + 1)) + '</span><b class="rq-title">' + rqE(rqLineText(cur.s)) + '</b>'
      + '<div class="rq-ba"><div><small>' + rqE(rqT('Baseline · ', 'बेसलाइन · ') + nm(cur.mob)) + '</small><b class="' + (cur.base >= 0.9999 ? 'g' : 'r') + '">' + rqE(rqEndAns(cur, cur.base)) + '</b></div><div class="e"><small>' + rqE(rqT('End-line · ', 'एंड-लाइन · ') + nm(cur.mob)) + '</small><b class="g">' + rqE(rqEndAns(cur, cur.now)) + '</b></div></div>'
      + (ev ? '<div class="rq-ask">' + rqIc('zoom-in', '#1E6B5E', 18) + '<span>' + rqE(rqT('Ask to see: ', 'देखने को कहें: ') + ev) + '</span></div>' : '') + '</div>'
      + '<div class="rq-two big"><button type="button" class="' + (E.pend === 1 ? 'on' : '') + '" onclick="_rqEnd.pend=1;rqEndPaint()">' + rqE(rqT('Agree · Met', 'सहमत · पूरा')) + '</button><button type="button" class="' + (E.pend === 0 ? 'on d' : '') + '" onclick="_rqEnd.pend=0;rqEndPaint()">' + rqE(rqT('Not met', 'पूरा नहीं')) + '</button></div>'
      + (E.pend === 0 ? '<div class="rq-why"><small>' + rqE(rqT('What did you see? ' + nm(cur.mob) + ' sees your reason.', 'आपने क्या देखा? ' + nm(cur.mob) + ' आपका कारण देखेंगे।')) + '</small><div class="rq-chips">' + RQ_WHY.map(function (w) { return '<button type="button" class="' + (E.why === w[0] ? 'on' : '') + '" onclick="_rqEnd.why=\'' + w[0] + '\';rqEndPaint()">' + rqE(rqT(w[1], w[2])) + '</button>'; }).join('') + '</div></div>' : '')
      + '<div class="rq-card"><div class="rq-k2">' + rqE(rqT('HOW DID YOU CHECK?', 'आपने कैसे जाँचा?')) + '</div><div class="rq-chips via">' + RQ_VIA.map(function (v) { return '<button type="button" class="' + (E.via === v[0] ? 'on' : '') + '" onclick="_rqEnd.via=\'' + v[0] + '\';rqEndPaint()">' + rqE(rqT(v[1], v[2])) + '</button>'; }).join('') + '</div></div>'
      + '<button type="button" class="rq-btn' + (E.pend === 0 ? ' warn' : '') + '" onclick="rqEndSave(\'' + rqJ(k) + '\')">' + rqE(rqT('Save · next line', 'सहेजें · अगली पंक्ति')) + '</button>'
      + '<small class="rq-hint">' + rqE(rqT('Not met goes to the Supervisor with your reason. When all ' + pick.length + ' are checked, send them to the Supervisor.', 'पूरा नहीं आपके कारण के साथ सुपरवाइज़र को जाएगा। सभी ' + pick.length + ' जाँचने के बाद सुपरवाइज़र को भेजें।')) + '</small>';
  } else {
    body = '<div class="rq-card"><span class="rq-k2">' + rqE(rqT('A SAMPLE, NOT EVERY LINE', 'नमूना, हर पंक्ति नहीं')) + '</span>' + rqTiles([[pick.length, rqT('lines picked', 'पंक्तियाँ चुनी')], [ag, rqT('agree', 'सहमत'), 'g'], [df, rqT('not met', 'पूरा नहीं'), 'r']].concat(left ? [[left, rqT('to check', 'बाकी')]] : [])) + '</div>'
      + '<div class="rq-card">' + pick.map(function (x) { var k = rqEndKey(x.k), v = res[k], w = (E.rec.why || {})[k], wl = w ? ((RQ_WHY.filter(function (z) { return z[0] === w; })[0] || [])[1] || '') : '';
        return '<div class="rq-mk"><b>' + rqE(nm(x.mob)) + '</b><span>' + rqE(x.cp.id + ' · ' + rqLineText(x.s)) + (wl ? '<small class="rq-whyt">' + rqE(rqT(wl, ((RQ_WHY.filter(function (z) { return z[0] === w; })[0] || [])[2]) || wl)) + '</small>' : '') + '</span><em class="' + (v === 1 ? 'g' : v === 0 ? 'r' : '') + '">' + rqE(v === 1 ? rqT('agree', 'सहमत') : v === 0 ? rqT('not met', 'पूरा नहीं') : '·') + '</em></div>'; }).join('') + '</div>'
      + (!sup && !E.rec.sent ? '<button type="button" class="rq-btn" onclick="rqEndSend()">' + rqE(rqT('Send to the Supervisor', 'सुपरवाइज़र को भेजें')) + '</button>' : '')
      + (sup && E.rec.sent && !E.rec.sign ? '<button type="button" class="rq-btn" onclick="rqEndSign()">' + rqE(rqT('Sign off', 'साइन-ऑफ़ करें')) + '</button>' : '');
  }
  body += '<div class="rq-card rq-row">' + rqIc('certificate', '#1E6B5E', 24) + '<span><b>' + rqE(E.rec.sign ? rqT('Signed off by ' + E.rec.sign.by + ' · ' + rqDate(E.rec.sign.at), 'साइन-ऑफ़: ' + E.rec.sign.by) : rqT('Supervisor signs off · Day 59', 'सुपरवाइज़र साइन-ऑफ़ · दिन 59')) + '</b><small>' + rqE(rqT('Then the graduation result is shown to the facility on Day 60.', 'फिर दिन 60 को ग्रेजुएशन परिणाम दिखेगा।')) + '</small></span></div>';
  ov.innerHTML = '<div class="rq-page">' + top + body + '</div>'; ov.scrollTop = 0;
}
async function rqEndSave(k) { var E = _rqEnd; if (E.pend !== 0 && E.pend !== 1) { showToast(rqT('Tap Agree or Not met.', 'सहमत या पूरा नहीं दबाएँ।'), 'err'); return; }
  if (!E.via) { showToast(rqT('Tap how you checked: call, video or visit.', 'बताएँ आपने कैसे जाँचा: कॉल, वीडियो या विज़िट।'), 'err'); return; }
  if (E.pend === 0 && !E.why) { showToast(rqT('Tap what you saw.', 'बताएँ आपने क्या देखा।'), 'err'); return; }
  var up = {}; up['res/' + k] = E.pend; up['via/' + k] = E.via; if (E.pend === 0) up['why/' + k] = E.why;
  try { await db.ref('sc_endchk/' + E.code).update(up); } catch (e) { showToast(rqT('Could not save.', 'सेव नहीं हुआ।'), 'err'); return; }
  E.rec.res = E.rec.res || {}; E.rec.res[k] = E.pend; E.rec.via = E.rec.via || {}; E.rec.via[k] = E.via; if (E.pend === 0) { E.rec.why = E.rec.why || {}; E.rec.why[k] = E.why; }
  E.pend = null; E.why = ''; rqEndPaint(); }
async function rqEndSet(k, v) { var E = _rqEnd; E.rec.res = E.rec.res || {}; E.rec.res[k] = v; try { await db.ref('sc_endchk/' + E.code + '/res/' + k).set(v); } catch (e) { showToast(rqT('Could not save.', 'सेव नहीं हुआ।'), 'err'); } rqEndPaint(); }
async function rqEndSend() { var E = _rqEnd, me = rqMe(), pick = rqEndPick(), res = E.rec.res || {}; if (pick.some(function (x) { return res[rqEndKey(x.k)] == null; })) { showToast(rqT('Check every picked line first.', 'पहले हर चुनी पंक्ति जाँचें।'), 'err'); return; }
  var up = { sent: rqNow(), by: me.name, n: pick.length }; try { await db.ref('sc_endchk/' + E.code).update(up); Object.assign(E.rec, up); rqEndPaint(); showToast(rqT('Sent to the Supervisor.', 'सुपरवाइज़र को भेजा।'), 'ok'); } catch (e) { showToast(rqT('Could not send.', 'नहीं भेजा जा सका।'), 'err'); } }
async function rqEndSign() { var E = _rqEnd, s = { by: rqMe().name, at: rqNow() }; try { await db.ref('sc_endchk/' + E.code + '/sign').set(s); E.rec.sign = s; rqEndPaint(); showToast(rqT('Signed off.', 'साइन-ऑफ़ हो गया।'), 'ok'); } catch (e) { showToast(rqT('Could not save.', 'सेव नहीं हुआ।'), 'err'); } }

// ══ Supervisor: Today, exceptions first (S1) ══
function rqSupNeeds() {
  var codes = []; try { codes = scVisibleFacilityCodes(); } catch (e) {}
  var N = { twice: [], slip: [], esc: [], wait: [], sign: [], doubts: 0 };
  codes.forEach(function (code) { var f = (scMasterFacilities || {})[code]; if (!f || f.migratedTo) return; var P = (scMasterProgress || {})[code] || {};
    if (rqOn(f)) { N.twice = N.twice.concat(rqTwice(code, f, P)); var c = rqOnTrack(code, f, P), B = rqBehind(code, f, P).filter(function (b) { return b.miss >= 2; });
      if (c && (c.state === 'slipping' || c.state === 'behind') || B.length) N.slip.push({ code: code, name: f.name || code, c: c, B: B });
      var I = rqChampItems(code, f, P), old = rqOldest(I.check); if (I.check.length && (old == null || old >= 2)) N.wait.push({ code: code, name: f.name || code, n: I.check.length, old: old, qc: typeof rfHasQc === 'function' && rfHasQc(code) }); }
    var E = _rqEsc[code] || {}; Object.keys(E).forEach(function (k) { if (E[k] && E[k].st === 'open') N.esc.push({ code: code, name: f.name || code, e: E[k], id: k }); });
    try { var D = nfgDates(f), d = rqDay(f); if (rqOn(f) && f.blDoneOn && d != null && d >= 8 && d <= 10) N.sign.push({ code: code, name: f.name || code, t: rqT('baseline result ready', 'बेसलाइन परिणाम तैयार') }); if (d != null && d >= 58 && d <= 62) N.sign.push({ code: code, name: f.name || code, t: rqT('end-line check to sign off', 'एंड-लाइन साइन-ऑफ़') }); } catch (e) {} });
  return N;
}
function rqSupTodayHTML(rows) {
  var N = rqSupNeeds(), me = (typeof scActor === 'function' && scActor()) || {}, n = N.twice.length + N.slip.length + N.esc.length + N.wait.length + N.sign.length;
  var facs = {}; [N.twice, N.slip, N.esc, N.wait, N.sign].forEach(function (L) { L.forEach(function (x) { facs[x.code] = 1; }); });
  var withData = rows.filter(function (r) { return r.agg.coverage && r.agg.coverage.assessed; }), avg = withData.length ? Math.round(withData.reduce(function (s, r) { return s + r.agg.pct; }, 0) / withData.length) : null;
  var wb = rows.filter(function (r) { return r.agg.baseline && r.agg.baseline.assessed; }), gain = wb.length ? Math.round(wb.reduce(function (s, r) { return s + (r.agg.pct - r.agg.baseline.pct); }, 0) / wb.length) : null, meets = withData.filter(function (r) { return r.agg.nqas && r.agg.nqas.meets; }).length;
  var x = function (ic, col, t, s, v, go) { return '<button type="button" class="rq-x2" onclick="' + go + '"><span class="rq-xi" style="background:' + col + '1A">' + rqIc(ic, col, 19) + '</span><span><b>' + rqE(t) + '</b><small>' + rqE(s) + '</small></span><em style="color:' + col + '">' + v + '</em>' + rqIc('chevron-right', '#9AA8A5') + '</button>'; };
  var first = function (L, f) { return L.length ? f(L[0]) + (L.length > 1 ? ' · +' + (L.length - 1) + ' more' : '') : ''; };
  var items = ''
    + (N.twice.length ? x('user-question', '#5B3FA0', rqT('Doubts to decide', 'संदेह पर फ़ैसला'), first(N.twice, function (t) { return t.fac + ' · ' + t.name + ' · ' + t.cp.id + ' doubted twice'; }), N.twice.length, 'rqDecideOpen()') : '')
    + (N.slip.length ? x('alert-triangle', '#B42318', rqT('Slipping', 'पिछड़ रहे'), first(N.slip, function (s) { return s.name + (s.c ? ' ' + s.c.pct + '% on time' : '') + (s.B.length ? ' · ' + s.B.map(function (b) { return b.name; }).join(' and ') + ' 2+ days behind' : ''); }), N.slip.length, "scDrillIn('" + rqJ((N.slip[0] || {}).code) + "')") : '')
    + (N.esc.length ? x('box', '#B4610B', rqT('Escalations', 'एस्केलेशन'), first(N.esc, function (e) { return e.name + ': ' + e.e.t; }), N.esc.length, "rqEscList('" + rqJ((N.esc[0] || {}).code) + "')") : '')
    + (N.wait.length ? x('hourglass', '#B4610B', rqT('Checks waiting', 'जाँच बाकी'), first(N.wait, function (w) { return w.name + ': ' + w.n + ' fixes' + (w.old != null ? ', oldest ' + w.old + ' days' : '') + (w.qc ? ' · with the Champion' : ' · for you'); }), N.wait.reduce(function (s, w) { return s + w.n; }, 0), "scDrillIn('" + rqJ((N.wait[0] || {}).code) + "')") : '')
    + (N.sign.length ? x('certificate', '#1E6B5E', rqT('Milestone to sign off', 'साइन-ऑफ़'), first(N.sign, function (s) { return s.name + ': ' + s.t; }), N.sign.length, "scDrillIn('" + rqJ((N.sign[0] || {}).code) + "')") : '');
  return '<div class="rq-hdr"><span><small>' + rqE(rqT('Supervisor · ' + rows.length + ' facilit' + (rows.length === 1 ? 'y' : 'ies'), 'सुपरवाइज़र · ' + rows.length + ' केंद्र')) + '</small><b>' + rqE(rqT('Namaste, ', 'नमस्ते, ') + String(me.name || '').replace(/^Dr\.?\s+/, 'Dr ').split(' ').slice(0, 2).join(' ')) + '</b></span></div>'
    + (!rows.length ? '<div class="rq-card" style="background:#fff3e0;border:1px solid #f3c98b;color:#7a4a00;display:flex;gap:10px;align-items:flex-start;margin-bottom:12px;"><i class="ti ti-hourglass" style="font-size:20px;margin-top:2px;"></i><span><b>' + rqE(rqT('No facilities assigned to you yet', 'अभी आपको कोई केंद्र नहीं सौंपा गया')) + '</b><br><small>' + rqE(rqT('HealSol Academy will assign the facilities you supervise. Once they are assigned, their readiness, checks and sessions appear here.', 'HealSol Academy आपको केंद्र सौंपेगी। सौंपे जाने के बाद उनकी तैयारी, जाँच और सत्र यहाँ दिखेंगे।')) + '</small></span></div>' : '')
    + '<div class="rq-hero rq-sh"><span><small>' + rqE(rqT('NEEDS YOU TODAY', 'आज आपकी ज़रूरत')) + '</small><b>' + n + '</b><small>' + rqE(rqT('across ' + Object.keys(facs).length + ' facilit' + (Object.keys(facs).length === 1 ? 'y' : 'ies'), Object.keys(facs).length + ' केंद्रों में')) + '</small></span><span class="rq-sr"><span>' + rqE(rqT('Average readiness ', 'औसत तैयारी ')) + '<b>' + (avg == null ? '—' : avg + '%') + '</b></span><span>' + (gain == null ? '' : (gain >= 0 ? '+' : '') + gain + rqE(rqT(' since baseline', ' बेसलाइन से'))) + '</span><span>' + rqE(rqT(meets + ' of ' + rows.length + ' at 70%', rows.length + ' में से ' + meets + ' 70% पर')) + '</span></span></div>'
    + '<div class="rq-sec"><b>' + rqE(rqT('Needs you', 'आपकी ज़रूरत')) + '</b><small>' + rqE(rqT('most urgent first', 'सबसे ज़रूरी पहले')) + '</small></div>'
    + '<div class="rq-card rq-pl">' + (items || '<small class="rq-p">' + rqE(rqT('Nothing needs you today — every facility is on track.', 'आज कुछ नहीं — सभी केंद्र सही राह पर।')) + '</small>') + '</div>';
}
function rqDecideOpen() {
  var L = []; try { scVisibleFacilityCodes().forEach(function (code) { var f = (scMasterFacilities || {})[code]; if (f) L = L.concat(rqTwice(code, f, (scMasterProgress || {})[code] || {})); }); } catch (e) {}
  if (!L.length) return; var x = L[0]; rqHistOpen(x.code, x.cp.id);
  var o = document.getElementById('rq-hist'); if (!o) return;
  o.querySelector('.rq-page').insertAdjacentHTML('beforeend', '<div class="rq-card"><span class="rq-k2">' + rqE(rqT('YOUR DECISION · DOUBTED TWICE', 'आपका फ़ैसला · दो बार संदेह')) + '</span><small class="rq-p">' + rqE(x.name + ' · ' + x.role + ' — ' + (x.last.note || '')) + '</small><button type="button" class="rq-btn" onclick="rqDecide(\'' + rqJ(x.code) + '\',\'' + rqJ(x.mob) + '\',' + x.di + ',' + x.ci + ',true)">' + rqE(rqT('Accept as met', 'पूरा मानें')) + '</button><button type="button" class="rq-btn ghost" onclick="rqDecide(\'' + rqJ(x.code) + '\',\'' + rqJ(x.mob) + '\',' + x.di + ',' + x.ci + ',false)">' + rqE(rqT('Keep as a fix — ask for a visit', 'सुधार ही रखें — विज़िट माँगें')) + '</button></div>');
}
async function rqDecide(code, mob, di, ci, ok) {
  var me = rqMe(), at = rqNow(), P = (scMasterProgress || {})[code] || {}, r = ((P[mob] || {})['day_' + di]) || {}, fx = cOf(r.fx, ci) || {};
  var v = scClean({ ok: !!ok, by: me.name, byRole: 'Supervisor decision', at: at, via: ok ? 'decision' : 'visit', ln: ok ? { all: 1 } : (rqLast(r, ci) || {}).ln || null, note: ok ? null : rqT('Supervisor: keep as a fix; a visit will check it', 'सुपरवाइज़र: सुधार रखें'), fixAt: fx.at || null }), hid = db.ref('x').push().key, up = {};
  up['fxq/c' + ci] = v; up['fxh/c' + ci + '/' + hid] = Object.assign({ k: 'fxq' }, v);
  try { await db.ref(scProgressPath(code, mob, di)).update(up); r.fxq = r.fxq || {}; r.fxq['c' + ci] = v; r.fxh = r.fxh || {}; r.fxh['c' + ci] = r.fxh['c' + ci] || {}; r.fxh['c' + ci][hid] = v; var o = document.getElementById('rq-hist'); if (o) o.remove(); showToast(rqT('Saved.', 'सहेजा।'), 'ok'); rqRefresh(); }
  catch (e) { showToast(rqT('Could not save.', 'सेव नहीं हुआ।'), 'err'); }
}

// ══ wiring ══
(function () {
  // Champion: Today replaces the old overview; Review cards / Fixes to check opens the sheet; the facility page replaces the pop-up
  if (typeof nfRenderChampOverview === 'function') { var co = nfRenderChampOverview; nfRenderChampOverview = function () { var r = co.apply(this, arguments);
    try { var ov = document.getElementById('nf-cov'); if (ov && rqChampAll().length) { ov.innerHTML = '<div class="rq-wrap">' + rqChampTodayHTML() + '</div>'; document.body.classList.add('rq-champ'); } rqChampNav(); } catch (e) { console.warn('[RQ] champ today', e); } return r; }; }
  if (typeof scqOpenReview === 'function') { var orv = scqOpenReview; scqOpenReview = function () { try { if (appMode === 'sc-champion' && rqChampAll().length) { rqStartAll(); return; } } catch (e) {} return orv.apply(this, arguments); }; }
  if (typeof nfChampFacility === 'function') { var ocf = nfChampFacility; nfChampFacility = async function (code) {
    var f = (_scq.facs || {})[code]; if (!rqOn(f)) return ocf.apply(this, arguments);
    var ov = document.createElement('div'); ov.className = 'rq-ov rq-hist'; ov.id = 'rq-fac';
    ov.innerHTML = '<div class="rq-page"><div class="rq-top"><button type="button" class="rq-x" onclick="document.getElementById(\'rq-fac\').remove()" aria-label="Close">' + rqIc('arrow-left') + '</button><span><small>' + rqE(rqT('Facility · view only', 'केंद्र · केवल देखें')) + '</small><b>' + rqE(f.name || code) + '</b></span></div>' + rqFacPageHTML(code, f, (_scq.prog || {})[code] || {}, 'champion') + '<div id="rq-fmore"></div></div>';
    document.body.appendChild(ov); }; }
  if (typeof nfChampView === 'function') { var ocv = nfChampView; nfChampView = function (v) { var r = ocv.apply(this, arguments);
    try { if (v === 'sessions' && appMode === 'sc-champion') { var host = document.querySelector('#scq-app .scq-main') || document.getElementById('scq-app'); var old = document.getElementById('rq-agenda'); if (old) old.remove(); var h = rqSessionAgendaHTML(); if (h && host) { var d = document.createElement('div'); d.id = 'rq-agenda'; d.className = 'rq-wrap'; d.innerHTML = h; host.insertBefore(d, host.firstChild); } } else { var o2 = document.getElementById('rq-agenda'); if (o2) o2.remove(); } } catch (e) { console.warn('[RQ] agenda', e); } return r; }; }
  // Supervisor: Today with exceptions first, on top of the facility list
  if (typeof nfRenderOverview === 'function') { var no = nfRenderOverview; nfRenderOverview = function () { var r = no.apply(this, arguments);
    try { if (appMode !== 'sc-supervisor' || (typeof scIsDistrict === 'function' && scIsDistrict())) return r; var ov = document.getElementById('nf-ov'); if (!ov) return r;
      var rows = nfAdminRows(), k = ov.querySelector('.nfo-kpis'), top = ov.querySelector('.nfo-top'); if (top) top.style.display = 'none';
      var d = document.getElementById('rq-sup') || document.createElement('div'); d.id = 'rq-sup'; d.className = 'rq-wrap'; d.innerHTML = rqSupTodayHTML(rows);
      ov.insertBefore(d, ov.firstChild); if (k) k.remove();
      [].forEach.call(ov.querySelectorAll('.nfo-side .nfo-card'), function (c) { if (/Needs attention/.test(c.textContent)) c.style.display = 'none'; });
      try { rfRelabel(document.getElementById('nfs-side'), { 'Overview': rqT('Today', 'आज'), 'Review inbox': rqT('Inbox', 'इनबॉक्स') }); } catch (e) {}
      var ty = ov.querySelector('.nfo-types'); if (ty && d.nextSibling !== ty) d.parentNode.insertBefore(ty, d.nextSibling);   // the type filter right under the hero, one scrolling row
      if (!rqSupNeeds._esc) { rqSupNeeds._esc = 1; Promise.all(rows.map(function (x) { return rqEscLoad(x.code); })).then(function () { if (document.getElementById('rq-sup')) document.getElementById('rq-sup').innerHTML = rqSupTodayHTML(nfAdminRows()); }); }
    } catch (e) { console.warn('[RQ] sup today', e); } return r; }; }
  // Supervisor: the facility page (S2) — the new hero, fixes and checks, people; the tabs stay below
  if (typeof fpTopHTML === 'function') { var ft = fpTopHTML; fpTopHTML = function (code, f, tiles, extra) { var h = ft.apply(this, arguments);
    try { if (!rqOn(f) || (appMode !== 'sc-supervisor' && appMode !== 'sc-admin')) return h; var P = (scMasterProgress || {})[code] || {};
      if (!_rqEsc[code]) rqEscLoad(code).then(function () { try { if (_fp && _fp.code === code && typeof fpScMount === 'function') fpScMount(code); } catch (e) {} });
      return h.replace(/<div class="fp-tiles">[\s\S]*?<\/div><div class="fp-tabs"/, '<div class="rq-wrap rq-fp">' + rqFacPageHTML(code, f, P, 'supervisor') + '</div><div class="fp-tabs"'); } catch (e) { return h; } }; }
  // CHO and staff: raise an escalation from a fix
  if (typeof imfFixHTML === 'function') { var ofx = imfFixHTML; imfFixHTML = function (it, ctx) { var h = ofx.apply(this, arguments);
    try { if (!it || !it.cp) return h; return h + '<button type="button" class="rq-esc-l" onclick="rqEscRaise(\'' + rqJ(ctx.code || choState.facilityCode) + '\',\'' + rqJ(it.cp.id) + '\')">' + rqIc('box', '#1E6B5E', 18) + ' ' + rqE(rqT('Needs support beyond the facility?', 'केंद्र से बाहर की मदद चाहिए?')) + '</button>'; } catch (e) { return h; } }; }
})();
function rqChampNav() { document.querySelectorAll('[onclick^="nfChampView(\'overview\')"]').forEach(function (b) { if (b.closest('#nf-cov')) return; if (typeof rfRelabel === 'function') rfRelabel(b, { 'Overview': rqT('Today', 'आज') }); }); }
