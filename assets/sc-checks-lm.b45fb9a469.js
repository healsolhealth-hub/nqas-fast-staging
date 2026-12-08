// ══════════════════════════════════════════════════════════════
// "LOOKS MET?" AND "TO SETTLE" (7 Dec 2026, design "Remaining items" B1 / B3)
//  • Champion, check sheet: a line still Not met on the checkpoint can be flagged "Looks met?" with a note
//    → sc_lm/{code}/{id} = {mob, cp, sid, t, di, ci, by, byMob, at, note, st:'open'}   (rules: sc_lm)
//  • the staff member who answers the line sees it on Today and taps "Re-checked" (st seen)
//  • Supervisor, Today: one "To settle" row → doubts decided twice, open looks-met notes, end-line checks to sign off
// ══════════════════════════════════════════════════════════════
var _lm = { by: {}, at: {} };
async function lmLoad(code, force) {
  if (!code) return {}; if (!force && _lm.by[code] && Date.now() - (_lm.at[code] || 0) < 60000) return _lm.by[code];
  try { _lm.by[code] = (await fbGet('sc_lm/' + code)) || {}; } catch (e) { _lm.by[code] = _lm.by[code] || {}; }
  _lm.at[code] = Date.now(); return _lm.by[code];
}
function lmOpenList(code, fn) { var L = _lm.by[code] || {}; return Object.keys(L).map(function (id) { return Object.assign({ id: id, code: code }, L[id]); }).filter(function (x) { return x.st === 'open' && (!fn || fn(x)); }); }
function lmOwnerOf(ctx, s, prefer) {
  var st = ctx.staff || {}, pr = ctx.present || {};
  if (prefer && st[prefer] && blsOwnerOK(s.own, st[prefer].role, pr)) return prefer;
  return Object.keys(st).filter(function (m) { return !(st[m] || {}).disabled && blsOwnerOK(s.own, (st[m] || {}).role, pr); })[0] || prefer;
}
function lmFirst(ctx, mob) { return String(((ctx.staff || {})[mob] || {}).name || mob).split(' ')[0]; }
// the button (or the note already sent) under a line still open on the checkpoint — Champion only
function lmBtnHTML(x, o) {
  try { if (appMode !== 'sc-champion' || !o || !o.s) return ''; var mob = lmOwnerOf(x.ctx, o.s, x.mob), ex = lmOpenList(x.code, function (z) { return z.mob === mob && z.cp === x.cp.id && z.sid === o.s.id; })[0];
    if (ex) return '<div class="lm-sent">' + rqIc('circle-check', '#1E6B5E', 16) + '<span><b>' + rqE(rqT('Looks met — sent to ', 'पूरा लगता है — भेजा: ') + lmFirst(x.ctx, mob)) + '</b>' + (ex.note ? ' “' + rqE(ex.note) + '”' : '') + '</span></div>';
    return '<button type="button" class="lm-btn" onclick="lmMark(\'' + rqJ(x.code) + '\',\'' + rqJ(mob) + '\',\'' + rqJ(x.cp.id) + '\',\'' + rqJ(o.s.id) + '\',' + x.di + ',' + x.ci + ')">' + rqIc('circle-check', '', 16) + ' ' + rqE(rqT('Looks met?', 'पूरा लगता है?')) + '</button>'; } catch (e) { return ''; }
}
async function lmMark(code, mob, cpId, sid, di, ci) {
  var x = (_rq.items || [])[_rq.i], ctx = x && x.ctx, me = rqMe(), nm = ctx ? lmFirst(ctx, mob) : mob;
  var s = null; try { s = blsSlots(x.cp, ctx.flags).filter(function (z) { return z.id === sid; })[0]; } catch (e) {}
  var v = await scDialog({ title: rqT('Looks met?', 'पूरा लगता है?'), okLabel: rqT('Send', 'भेजें'),
    message: rqT(nm + ' re-checks it and re-scores it. The score does not change until ' + nm + ' does. The Supervisor sees it too.', nm + ' इसे दोबारा जाँचकर स्कोर करेंगे। तब तक स्कोर नहीं बदलेगा। सुपरवाइज़र भी देखेंगे।'),
    fields: [{ key: 'n', label: rqT('What did you see or hear?', 'आपने क्या देखा या सुना?'), type: 'textarea', placeholder: rqT('e.g. She named all 6 danger signs on the call', 'जैसे कॉल पर सभी 6 खतरे के संकेत बताए') }] });
  if (!v) return;
  var rec = scClean({ mob: mob, cp: cpId, sid: sid, t: s ? rqLineText(s).slice(0, 400) : '', di: di, ci: ci, by: me.name || 'Quality Champion', byMob: me.id || '', at: rqNow(), note: String(v.n || '').trim().slice(0, 300) || null, st: 'open' });
  var id = db.ref('x').push().key;
  try { await db.ref('sc_lm/' + code + '/' + id).set(rec); } catch (e) { showToast(rqT('Could not save — check the internet and try again.', 'सेव नहीं हुआ — इंटरनेट जाँचकर फिर कोशिश करें।'), 'err'); return; }
  (_lm.by[code] = _lm.by[code] || {})[id] = rec; showToast(rqT('Sent to ' + nm + ' and the Supervisor.', nm + ' और सुपरवाइज़र को भेजा।'), 'ok');
  var o = document.getElementById('rq-ov'), y = o ? o.scrollTop : 0; rqPaint(); o = document.getElementById('rq-ov'); if (o) o.scrollTop = y;
}
// the check sheet loads the notes of its facilities once, then paints again
(function () {
  if (typeof rqStart !== 'function') return; var o = rqStart;
  rqStart = function (items) { var r = o.apply(this, arguments);
    try { var codes = {}; (items || []).forEach(function (x) { if (x && x.code) codes[x.code] = 1; }); var C = Object.keys(codes);
      if (C.length) Promise.all(C.map(function (c) { return lmLoad(c); })).then(function () { var ov = document.getElementById('rq-ov'); if (ov) { var y = ov.scrollTop; rqPaint(); ov.scrollTop = y; } }); } catch (e) {}
    return r; };
})();

// ── staff: Today ──
function lmTodayHTML(L) {
  if (!L.length) return '';
  return '<div class="nf-card lm-today" id="lm-today"><b class="lm-h">' + rqIc('circle-check', '#1E6B5E', 18) + ' ' + rqE(rqT('The Quality Champion thinks these may already be met', 'क्वालिटी चैंपियन के अनुसार ये शायद पहले से पूरे हैं')) + ' (' + L.length + ')</b>'
    + L.slice(0, 6).map(function (x) { return '<div class="lm-it"><span class="lm-t">' + rqE(x.t || x.cp) + '</span><small>' + rqE(x.cp + ' · ' + rqDate(x.at)) + '</small><em>' + rqE(x.by || '') + (x.note ? ': “' + rqE(x.note) + '”' : '') + '</em>'
      + '<div class="lm-acts"><button type="button" onclick="lmSeen(\'' + rqJ(x.code) + '\',\'' + rqJ(x.id) + '\')">✓ ' + rqE(rqT('Re-checked', 'दोबारा जाँच लिया')) + '</button></div></div>'; }).join('')
    + '<small class="lm-dim">' + rqE(rqT('Look at it again. If it is in place, re-score the line on its card.', 'इसे फिर देखें। अगर पूरा है, तो उसके कार्ड पर पंक्ति दोबारा स्कोर करें।')) + '</small></div>';
}
async function lmSeen(code, id) {
  var x = (_lm.by[code] || {})[id]; if (!x) return; var up = Object.assign({}, x, { st: 'seen', seenAt: rqNow() });
  try { await db.ref('sc_lm/' + code + '/' + id).set(up); } catch (e) { showToast(rqT('Could not save — check the internet and try again.', 'सेव नहीं हुआ — इंटरनेट जाँचकर फिर कोशिश करें।'), 'err'); return; }
  _lm.by[code][id] = up; showToast(rqT('Re-checked', 'दोबारा जाँच लिया'), 'ok'); lmTodayPaint();
}
function lmTodayPaint() {
  try { if (typeof appMode === 'undefined' || appMode !== 'cho') return; var host = document.getElementById('nf-today'); if (!host) return;
    var code = choState.facilityCode, me = String(choState.staffMobile || ''), old = document.getElementById('lm-today'); if (old) old.remove();
    var h = lmTodayHTML(lmOpenList(code, function (x) { return x.mob === me; })); if (!h) return;
    var after = host.querySelector('#el-today') || host.querySelector('.nf-hero') || host.querySelector('.nf-top');
    if (after) after.insertAdjacentHTML('afterend', h); else host.insertAdjacentHTML('afterbegin', h); } catch (e) { console.warn('[LM] today', e); }
}
(function () {
  if (typeof nfRenderToday !== 'function') return; var o = nfRenderToday;
  nfRenderToday = function () { var r = o.apply(this, arguments);
    try { if (appMode === 'cho' && choState.facilityCode) { lmTodayPaint(); lmLoad(choState.facilityCode).then(lmTodayPaint); } } catch (e) {}
    return r; };
})();

// ── Supervisor: To settle ──
var _lmEnd = {};
function lmSettle() {
  var codes = []; try { codes = scVisibleFacilityCodes(); } catch (e) {}
  var out = { twice: [], lm: [], end: [] };
  codes.forEach(function (code) { var f = (scMasterFacilities || {})[code]; if (!f || f.migratedTo) return; var P = (scMasterProgress || {})[code] || {};
    try { if (rqOn(f)) out.twice = out.twice.concat(rqTwice(code, f, P)); } catch (e) {}
    lmOpenList(code).forEach(function (x) { x.fac = f.name || code; x.who = ((f.staff || {})[x.mob] || {}).name || x.mob; x.role = ((f.staff || {})[x.mob] || {}).role || ''; out.lm.push(x); });
    var E = _lmEnd[code]; if (E && E.sent && !E.sign) { var df = Object.keys(E.res || {}).filter(function (k) { return E.res[k] === 0; }).length; out.end.push({ code: code, fac: f.name || code, df: df, n: E.n || Object.keys(E.res || {}).length, by: E.by || '' }); } });
  out.lm.sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
  out.n = out.twice.length + out.lm.length + out.end.length; return out;
}
async function lmSupLoad(force) {
  var codes = []; try { codes = scVisibleFacilityCodes(); } catch (e) {}
  await Promise.all(codes.map(function (c) { return Promise.all([lmLoad(c, force), fbGet('sc_endchk/' + c).then(function (v) { _lmEnd[c] = v || null; }, function () {})]); }));
}
function lmSettleOpen() {
  var S = lmSettle(), ov = document.getElementById('lm-set'); if (!ov) { ov = document.createElement('div'); ov.id = 'lm-set'; ov.className = 'rq-ov'; document.body.appendChild(ov); }
  var card = function (k, col, when, title, quote, acts) { return '<div class="rq-card lm-s"><div class="lm-sh"><span style="color:' + col + '">' + rqE(k) + '</span><small>' + rqE(when) + '</small></div><b>' + rqE(title) + '</b>' + (quote ? '<div class="lm-q">' + quote + '</div>' : '') + (acts ? '<div class="lm-sa">' + acts + '</div>' : '') + '</div>'; };
  var h = S.twice.map(function (x) { return card(rqT('DOUBTED TWICE', 'दो बार संदेह'), '#B42318', rqDate((x.last || {}).at), x.fac + ' · ' + x.name + ' (' + x.role + ') · ' + x.cp.id, (x.last && x.last.note) ? '“' + rqE(x.last.note) + '”' : '',
      '<button type="button" class="p" onclick="rqDecide(\'' + rqJ(x.code) + '\',\'' + rqJ(x.mob) + '\',' + x.di + ',' + x.ci + ',true).then(lmSettleOpen)">' + rqE(rqT('Accept as met', 'पूरा मानें')) + '</button><button type="button" onclick="rqDecide(\'' + rqJ(x.code) + '\',\'' + rqJ(x.mob) + '\',' + x.di + ',' + x.ci + ',false).then(lmSettleOpen)">' + rqE(rqT('Keep as a fix', 'सुधार ही रखें')) + '</button>'); }).join('')
    + S.lm.map(function (x) { var first = String(x.who).split(' ')[0]; return card(rqT('LOOKS MET', 'पूरा लगता है'), '#1E6B5E', x.by + ' · ' + rqDate(x.at), x.fac + ' · ' + x.who + (x.role ? ' (' + x.role + ')' : '') + ' · ' + x.cp + (x.t ? ' · ' + x.t : ''), x.note ? '“' + rqE(x.note) + '”' : '',
      '<span class="lm-wait"><i></i>' + rqE(rqT('Sent to ' + first + ' · waiting for the re-check', first + ' को भेजा · दोबारा जाँच बाकी')) + '</span><button type="button" onclick="lmClose(\'' + rqJ(x.code) + '\',\'' + rqJ(x.id) + '\')">' + rqE(rqT('Close', 'बंद करें')) + '</button>'); }).join('')
    + S.end.map(function (x) { return card(rqT('END-LINE CHECK', 'एंड-लाइन जाँच'), '#6D28D9', x.by, x.fac + ' · ' + x.n + rqT(' lines checked · ', ' पंक्तियाँ जाँची · ') + x.df + rqT(' not met', ' पूरी नहीं'), '',
      '<button type="button" class="p" onclick="document.getElementById(\'lm-set\').remove();rqEndOpen(\'' + rqJ(x.code) + '\')">' + rqE(rqT('Open and sign off', 'खोलें और साइन-ऑफ़')) + '</button>'); }).join('');
  ov.innerHTML = '<div class="rq-page"><div class="rq-top"><button type="button" class="rq-x" onclick="document.getElementById(\'lm-set\').remove();rqRefresh()" aria-label="Close">' + rqIc('arrow-left') + '</button><span><small>' + rqE(rqT('What your Champions flagged · oldest first', 'आपके चैंपियन ने क्या बताया · पुराना पहले')) + '</small><b>' + rqE(rqT('To settle · ', 'तय करना है · ') + S.n) + '</b></span></div>'
    + (h || '<div class="rq-card"><small class="rq-p">' + rqE(rqT('Nothing to settle right now.', 'अभी कुछ तय नहीं करना है।')) + '</small></div>') + '</div>';
}
async function lmClose(code, id) {
  var x = (_lm.by[code] || {})[id]; if (!x) return; var up = Object.assign({}, x, { st: 'closed', closedAt: rqNow(), closedBy: rqMe().name || '' });
  try { await db.ref('sc_lm/' + code + '/' + id).set(up); } catch (e) { showToast(rqT('Could not save.', 'सेव नहीं हुआ।'), 'err'); return; }
  _lm.by[code][id] = up; showToast(rqT('Closed.', 'बंद किया।'), 'ok'); lmSettleOpen();
}
(function () {
  if (typeof rqSupTodayHTML !== 'function') return; var o = rqSupTodayHTML;
  rqSupTodayHTML = function (rows) { var h = o.apply(this, arguments);
    try { var S = lmSettle(); if (!lmSupLoad._go) { lmSupLoad._go = 1; lmSupLoad().then(function () { var d = document.getElementById('rq-sup'); if (d && typeof nfAdminRows === 'function') d.innerHTML = rqSupTodayHTML(nfAdminRows()); }); }
      // the "Doubts to decide" row becomes "To settle" (doubts, looks-met notes, end-line checks to sign off)
      h = h.replace(/<button type="button" class="rq-x2" onclick="rqDecideOpen\(\)">[\s\S]*?<\/button>/, '');
      if (!S.n) return h;
      var first = S.lm[0] ? S.lm[0].fac + ' · ' + String(S.lm[0].who).split(' ')[0] + ' · ' + rqT('looks met', 'पूरा लगता है') : S.twice[0] ? S.twice[0].fac + ' · ' + S.twice[0].name + ' · ' + S.twice[0].cp.id + rqT(' doubted twice', ' दो बार संदेह') : S.end[0].fac + rqT(' · end-line check to sign off', ' · एंड-लाइन साइन-ऑफ़');
      var row = '<button type="button" class="rq-x2" onclick="lmSettleOpen()"><span class="rq-xi" style="background:#5B3FA01A">' + rqIc('checklist', '#5B3FA0', 19) + '</span><span><b>' + rqE(rqT('To settle', 'तय करना है')) + '</b><small>' + rqE(first + (S.n > 1 ? ' · +' + (S.n - 1) + ' more' : '')) + '</small></span><em style="color:#5B3FA0">' + S.n + '</em>' + rqIc('chevron-right', '#9AA8A5') + '</button>';
      h = h.replace('<div class="rq-card rq-pl">', '<div class="rq-card rq-pl">' + row).replace(rqE(rqT('Nothing needs you today — every facility is on track.', 'आज कुछ नहीं — सभी केंद्र सही राह पर।')), '');
      return h.replace(/(rq-hero rq-sh"><span><small>[^<]*<\/small><b>)(\d+)/, function (m, a, n) { return a + (+n - (lmSettle._tw || 0) + S.n); });
    } catch (e) { console.warn('[LM] settle', e); return h; } };
  var oN = rqSupNeeds; rqSupNeeds = function () { var N = oN.apply(this, arguments); lmSettle._tw = N.twice.length; return N; };
})();
