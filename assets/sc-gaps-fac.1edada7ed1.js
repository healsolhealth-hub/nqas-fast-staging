// ══════════════════════════════════════════════════════════════
// GAPS AND DECISIONS — what the facility sees (9 Dec 2026, design P2 · P3 · S1 · S2 · S3 · P4)
//  • Today: "From the Block and District" — Received / Not received yet (supply), Noted (training), Done (facility fixes)
//  • "Received" / "Done" fixes the line at once: fx done + the line answered as met on the checkpoint's implementation
//    day, with a note; the Champion checks it like any fix
//  • the fix card shows the decision on its checkpoint; "Our gaps" = the whole facility by type; "My trainings"
//  • Supervisor and Champion: "Decisions for my facilities" with a nudge when a supply is late
// ══════════════════════════════════════════════════════════════
var _gpf = { at: 0, code: '', dec: {} };
function gpfMe() { return String(choState.staffMobile || ''); }
function gpfRole() { return choState.roleId || 'CHO'; }
function gpfF() { return { progId: choState.progId, staff: (typeof _nfFac !== 'undefined' && _nfFac && _nfFac.staff) || ((choState.facility || {}).staff) || {}, clFlags: (typeof blsFlags === 'function' ? blsFlags() : {}), name: ((choState.facility || {}).name || choState.facilityCode || '') }; }
function gpfP() { return (typeof _nfFac !== 'undefined' && _nfFac && _nfFac.code === choState.facilityCode && _nfFac.progress) || {}; }
async function gpfLoad(force) {
  var code = choState.facilityCode; if (!code) return {};
  if (!force && _gpf.code === code && Date.now() - _gpf.at < 60000) return _gpf.dec;
  try { _gpf.dec = (await fbGet('sc_gd/' + code)) || {}; } catch (e) { _gpf.dec = _gpf.dec || {}; }
  _gpf.at = Date.now(); _gpf.code = code; _gp.dec[code] = _gpf.dec; return _gpf.dec;
}
function gpfMine(d) { var me = gpfMe(); return !!(d && d.mobs && d.mobs[me]); }
function gpfList(all) {   // decisions for me: the CHO sees all of them, others the ones on their lines
  var D = _gpf.dec || {}, me = gpfMe(), cho = gpfRole() === 'CHO', today = scTodayStr();
  return Object.keys(D).map(function (id) { return Object.assign({ id: id }, D[id]); })
    .filter(function (d) { if (!d || d.st === 'closed' || d.kind === 'self') return false; if (!(cho || gpfMine(d))) return false;
      if (all) return true; var fin = d.st === 'received' || d.st === 'done' || d.st === 'noted'; return !fin || String((d.rx || {}).at || d.at).slice(0, 10) >= hsAddDaysSafe(today, -7); })
    .sort(function (a, b) { var fa = a.st === 'open' || a.st === 'notyet', fb = b.st === 'open' || b.st === 'notyet'; return (fb - fa) || String(b.at).localeCompare(String(a.at)); });
}
function hsAddDaysSafe(d, n) { try { var x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); } catch (e) { return d; } }
function gpfWhen(d) { var t = String(d.at || '').slice(0, 10), today = scTodayStr(); return t === today ? gpT('today', 'आज') : gpDay(t); }
function gpfLevel(d) { return /MOIC/.test(d.byRole || '') ? gpT('Block', 'ब्लॉक') : /HealSol/.test(d.byRole || '') ? 'HealSol' : gpT('District', 'ज़िला'); }
function gpfMsgHTML(d, opts) {
  opts = opts || {}; var c = gpCat(d.cat), mine = gpfMine(d), st = d.st || 'open', hi = gpHi(), acts = '';
  var J = function (x) { return '\'' + gpJ(x) + '\''; };
  if (st === 'received' || st === 'done') acts = '<span class="gpf-ok">✓ ' + gpE((st === 'received' ? gpT('Received', 'मिल गया') : gpT('Done', 'हो गया')) + ' · ' + gpDay(String((d.rx || {}).at || '').slice(0, 10)) + ((d.rx || {}).fixed ? gpT(' · the gap is fixed', ' · कमी सुधरी') : '')) + '</span>';
  else if (st === 'noted') acts = '<span class="gpf-ok">✓ ' + gpE(gpT('Noted', 'नोट किया')) + '</span>';
  else if (mine && d.kind === 'supply') acts = '<div class="gpf-acts"><button type="button" onclick="gpfAnswer(' + J(d.id) + ',\'received\')">' + gpE(gpT('Received', 'मिल गया')) + '</button>' + (st === 'notyet' ? '' : '<button type="button" class="o" onclick="gpfAnswer(' + J(d.id) + ',\'notyet\')">' + gpE(gpT('Not received yet', 'अभी नहीं मिला')) + '</button>') + '</div>' + (st === 'notyet' ? '<span class="gpf-late">' + gpE(gpT('You said not received yet · ', 'आपने बताया अभी नहीं मिला · ') + gpDay(String((d.rx || {}).at || '').slice(0, 10))) + '</span>' : '');
  else if (mine && d.kind === 'train') acts = '<div class="gpf-acts"><button type="button" class="o" onclick="gpfAnswer(' + J(d.id) + ',\'noted\')">' + gpE(gpT('Noted', 'नोट किया')) + '</button></div>';
  else if (mine && d.kind === 'fac') acts = '<div class="gpf-acts"><button type="button" onclick="gpfAnswer(' + J(d.id) + ',\'done\')">' + gpE(gpT('Done', 'हो गया')) + '</button></div>';
  else if (!mine && (d.kind === 'supply' || d.kind === 'fac' || d.kind === 'train')) { var nm = Object.keys(d.mobs || {}).map(function (m) { return String(((gpfF().staff || {})[m] || {}).name || ((gpfF().staff || {})[m] || {}).role || 'Staff').split(' ')[0]; }).join(', '); acts = '<span class="gpf-who">' + gpE(gpT('For ', 'इनके लिए: ') + (nm || '—') + (st === 'notyet' ? gpT(' · not received yet', ' · अभी नहीं मिला') : '')) + '</span>'; }
  var late = gpLate(d) ? '<span class="gpf-late">' + gpE(gpT('Past the date · ', 'तारीख़ निकल गई · ') + gpDay(d.due)) + '</span>' : '';
  return '<div class="gpf-m"><div class="gpf-k"><span class="gpf-tg" style="--c:' + c[3] + ';--l:' + c[4] + '">' + gpE(d.kind === 'train' ? gpT('TRAINING', 'प्रशिक्षण') : gpCatName(d.cat).split(' ')[0].toUpperCase()) + '</span><small>' + gpE(gpfLevel(d) + ' · ' + gpfWhen(d)) + '</small>' + (opts.isNew ? '<span class="gpf-new">' + gpE(gpT('new', 'नया')) + '</span>' : '') + '</div>'
    + '<span>' + gpE(hi && d.msgHi ? d.msgHi : d.msg) + '</span>' + late + acts + '</div>';
}
function gpfSeenKey() { return 'nf_gpf_seen_' + (choState.facilityCode || '') + '_' + gpfMe(); }
function gpfTodayHTML() {
  var L = gpfList(false), Q = gpfQuickHTML(); if (!L.length) return Q ? '<div id="gpf-today">' + Q + '</div>' : '';
  var seen = ''; try { seen = localStorage.getItem(gpfSeenKey()) || ''; } catch (e) {}
  var nNew = L.filter(function (d) { return String(d.at) > seen; }).length;
  setTimeout(function () { try { localStorage.setItem(gpfSeenKey(), L.reduce(function (m, d) { return String(d.at) > m ? String(d.at) : m; }, seen)); } catch (e) {} }, 4000);
  return '<div id="gpf-today"><div class="nf-card gpf-card"><div class="gpf-h"><b>' + gpE(gpT('From the Block and District', 'ब्लॉक और ज़िले से') + ' · ' + L.length) + '</b>' + (nNew ? '<span class="gpf-new">' + nNew + gpE(gpT(' new', ' नया')) + '</span>' : '') + '</div>'
    + L.slice(0, 5).map(function (d) { return gpfMsgHTML(d, { isNew: String(d.at) > seen }); }).join('') + '</div>' + Q + '</div>';
}
// always on Today (even before any decision): the way into Our gaps and My trainings
function gpfQuickHTML() {
  var v = null; try { v = gpFac(choState.facilityCode, gpfP(), gpfF()); } catch (e) {} if (!v) return '';
  var me = gpfMe(), open = 0, mine = 0; v.items.forEach(function (x) { if (x.cat === 'train' || !x.open) return; open++; if ((x.owners || []).indexOf(me) >= 0) mine++; });
  return '<div class="nf-card gpf-card gpf-q"><button type="button" class="gpf-qb" onclick="gpfGapsOpen()"><span><b>' + gpE(gpT('Our gaps', 'हमारी कमियाँ')) + '</b><small>' + gpE(open + gpT(' open · ', ' खुली · ') + mine + gpT(' are mine — mark what you have arranged or learned', ' मेरी — जो व्यवस्था की या सीखा, उसे दर्ज करें')) + '</small></span><i class="ti ti-chevron-right"></i></button>'
    + '<button type="button" class="gpf-qb" onclick="gpfTrainOpen()"><span><b>' + gpE(gpT('My trainings', 'मेरे प्रशिक्षण')) + '</b><small>' + gpE(gpT('Mandated trainings for your role', 'आपकी भूमिका के अनिवार्य प्रशिक्षण')) + '</small></span><i class="ti ti-chevron-right"></i></button></div>';
}
function gpfTodayPaint() {
  try { if (typeof appMode === 'undefined' || appMode !== 'cho') return; var host = document.getElementById('nf-today'); if (!host) return;
    var old = document.getElementById('gpf-today'); if (old) old.remove(); var h = gpfTodayHTML(); if (!h) return;
    var after = host.querySelector('#el-today') || host.querySelector('#lm-today') || host.querySelector('.nf-hero') || host.querySelector('.nf-top');
    if (after) after.insertAdjacentHTML('afterend', h); else host.insertAdjacentHTML('afterbegin', h); } catch (e) { console.warn('[GPF] today', e); }
}
// answer a decision; Received / Done also fix the line
async function gpfAnswer(id, st) {
  var code = choState.facilityCode, d = (_gpf.dec || {})[id]; if (!d) return;
  var me = gpfMe(), at = rqNow(), name = choState.staffName || '', rx = { at: at, by: name, mob: me }, fixNote = '';
  if (st === 'received' || st === 'done') {
    fixNote = (st === 'received' ? 'Received from ' + gpfLevel(d) + ' supply on ' + gpDay(at.slice(0, 10)) : 'Fixed at the facility on ' + gpDay(at.slice(0, 10))) + ' (decision of ' + gpDay(String(d.at).slice(0, 10)) + ', ' + (d.by || '') + ', ' + (d.byRole || '') + ')';
    var ok = await gpfFix(d, fixNote); rx.fixed = !!ok; rx.note = fixNote;
  }
  var up = Object.assign({}, d, { st: st, rx: rx });
  try { await db.ref('sc_gd/' + code + '/' + id).set(scClean(up)); } catch (e) { showToast(gpT('Could not save — check the internet and try again.', 'सेव नहीं हुआ — इंटरनेट जाँचकर फिर कोशिश करें।'), 'err'); return; }
  _gpf.dec[id] = up;
  showToast(st === 'received' || st === 'done' ? gpT('Fixed — the Block / District and your Supervisor can see it.', 'सुधरा — ब्लॉक / ज़िला और सुपरवाइज़र देख सकते हैं।') : st === 'notyet' ? gpT('Told them it has not come yet.', 'बता दिया कि अभी नहीं मिला।') : gpT('Noted.', 'नोट किया।'), 'ok');
  try { if (typeof nfLoadFacility === 'function') await nfLoadFacility(true); } catch (e) {}
  gpfTodayPaint(); var o = document.getElementById('gpf-gaps'); if (o) gpfGapsOpen(); try { if (typeof renderCard === 'function' && window._scLastDi != null && document.getElementById('card-container')) renderCard(window._scLastDi); } catch (e) {}
}
// the line answered as met on the checkpoint's implementation day, as a done fix with a note
async function gpfFix(d, note) {
  try {
    var code = choState.facilityCode, pid = choState.progId, me = gpfMe(), im = imfImplLoc(pid, d.cp), b = imfBaseLoc(pid, d.cp); if (!im || !b) return false;
    var cp = scDayDef(pid, b.di).cps[b.ci], f = gpfF(), s = blsSlots(cp, f.clFlags).filter(function (x) { return x.id === d.sid; })[0]; if (!s) return false;
    if (['tri', 'list', 'mcq', 'sample'].indexOf(s.kind) < 0) return false;
    var ctx = rqCtx(code, f, gpfP()), L = imfLines(ctx, cp), x = L.st[s.id] || {}, val;
    if (s.kind === 'list') { var n = (s.items || []).length, str = String(x.nraw != null ? x.nraw : (x.raw != null ? x.raw : '')); while (str.length < n) str += '-'; var a = str.split(''); if (d.j >= 0 && d.j < n) a[d.j] = '1'; val = a.join(''); }
    else if (s.kind === 'mcq') val = 'o' + s.q.a; else if (s.kind === 'sample') val = '5'; else val = '1';
    var up = {}, base = 'sc_progress/' + code + '/' + me + '/day_' + im.di + '/';
    up[base + 'fx/c' + im.ci + '/st'] = 'done'; up[base + 'fx/c' + im.ci + '/at'] = rqNow(); up[base + 'fx/c' + im.ci + '/note'] = note; up[base + 'fx/c' + im.ci + '/src'] = d.kind === 'self' ? 'self' : 'gd'; up[base + 'fx/c' + im.ci + '/notes/' + String(s.id + '_' + (d.j >= 0 ? d.j : 'x')).replace(/[.#$\[\]\/]/g, '_')] = note;
    up[base + 'fxAns/c' + im.ci + '/' + s.id] = val;
    await db.ref().update(up); return true;
  } catch (e) { console.warn('[GPF] fix', e); return false; }
}
// ── the decision on the fix card of its checkpoint (P3) ──
function gpfCardBanner(di) {
  try { if (appMode !== 'cho' || di < 7 || di > 48) return ''; var day = getDay(di), ids = {}; (day.cps || []).forEach(function (cp) { ids[cp.id] = 1; });
    var L = gpfList(true).filter(function (d) { return ids[d.cp] && gpfMine(d) && (d.st === 'open' || d.st === 'notyet'); }); if (!L.length) return '';
    return '<div class="gpf-line" id="gpf-line">' + L.map(function (d) { return '<div><b>' + gpE(gpT('FROM THE ', '') + gpfLevel(d).toUpperCase() + gpT('', ' से') + ' · ' + d.t) + '</b><br>' + gpE(gpHi() && d.msgHi ? d.msgHi : d.msg) + (d.kind === 'supply' && d.due && d.due >= scTodayStr() ? '<br><small>' + gpE(gpT('This fix shows as waiting for supply, not late, until ', 'यह सुधार ') + gpDay(d.due) + gpT('. Your Supervisor sees the same.', ' तक आपूर्ति की प्रतीक्षा में दिखेगा, देर से नहीं। सुपरवाइज़र को भी यही दिखेगा।')) + '</small>' : '') + '</div>' + gpfMsgHTML(d).replace(/^[\s\S]*?(<div class="gpf-acts">[\s\S]*<\/div>|<span class="gpf-[a-z]+">[\s\S]*<\/span>)<\/div>$/, '$1'); }).join('') + '</div>';
  } catch (e) { return ''; }
}
// ── "Our gaps" (S1) and "My trainings" (S3) ──
function gpfGapsOpen() {
  var code = choState.facilityCode, v = gpFac(code, gpfP(), gpfF()), me = gpfMe(); if (!v) return;
  var ov = document.getElementById('gpf-gaps'); if (!ov) { ov = document.createElement('div'); ov.id = 'gpf-gaps'; ov.className = 'gp-ov'; document.body.appendChild(ov); }
  var by = {}, was = 0, open = 0; v.items.forEach(function (x) { if (x.cat === 'train') return; if (x.was) was++; if (!x.open) return; open++; (by[x.cat] = by[x.cat] || []).push(x); });
  var nm = function (m) { return String(((gpfF().staff || {})[m] || {}).name || ((gpfF().staff || {})[m] || {}).role || 'Staff').split(' ')[0]; };
  var h = GP_CATS.map(function (c) { var L = by[c[0]] || [], mine = L.filter(function (x) { return (x.owners || []).indexOf(me) >= 0; }).length, op = _gpf.open === c[0];
    var row = '<button type="button" class="gpf-r" style="width:100%;background:none;border:0;border-top:1px solid #EEF2F0;cursor:pointer;font:inherit;text-align:left;color:inherit" onclick="_gpf.open=_gpf.open===\'' + c[0] + '\'?\'\':\'' + c[0] + '\';gpfGapsOpen()"><i style="background:' + c[3] + '"></i><span style="flex:1">' + gpE(gpT(c[1], c[2])) + '</span>' + (mine ? '<span class="gpf-me">' + gpE(gpT('Mine ', 'मेरी ') + mine) + '</span>' : '') + '<b>' + L.length + '</b></button>';
    if (!op || !L.length) return row;
    return row + L.sort(function (a, b) { return ((b.owners || []).indexOf(me) >= 0) - ((a.owners || []).indexOf(me) >= 0); }).map(function (x) { var d = gpDecOf(code, x.gkey), mineX = (x.owners || []).indexOf(me) >= 0;
      return '<div class="gpf-ln"><span><b>' + gpE(x.t) + '</b> · ' + gpE(mineX ? gpT('Mine', 'मेरी') : (x.owners || []).map(nm).join(', ')) + '</span><small style="color:' + (d ? (gpLate(d) ? '#B42318' : '#92400E') : '#55665F') + '">' + gpE(d ? gpfLevel(d) + ': ' + gpDecTxt(d).split(' · ')[0] + (gpStTxt(d) ? ' · ' + gpStTxt(d) : '') : x.cp.id + (x.why ? ' · ' + x.why : x.j < 0 && x.q ? ' · ' + x.q.slice(0, 70) : '')) + '</small>' + (mineX ? gpfSelfBtn(x) : '') + '</div>'; }).join(''); }).join('');
  ov.innerHTML = '<div class="gp-dlg" style="max-width:460px"><div class="gp-dh"><div><small style="color:#1E6B5E">' + gpE(gpT('OUR GAPS', 'हमारी कमियाँ')) + '</small><b>' + gpE((((choState.facility || {}).name || choState.facilityCode || '')) + ' · ' + open + gpT(' open', ' खुली')) + '</b><span class="gp-sm">' + gpE(gpT('The whole facility. Mine = lines you answer. Tap a type.', 'पूरा केंद्र। मेरी = जिनका उत्तर आप देते हैं। प्रकार दबाएँ।')) + '</span></div><button type="button" class="gp-x" aria-label="Close" onclick="document.getElementById(\'gpf-gaps\').remove()">×</button></div>'
    + '<div>' + h + '</div><div class="gp-note"><b>' + gpE(gpT('Baseline ', 'बेसलाइन ') + was + ' → ' + gpT('now ', 'अब ') + open) + '</b> · ' + gpE((was - open > 0 ? was - open : 0) + gpT(' gaps closed by the team', ' कमियाँ टीम ने बंद कीं')) + '</div>'
    + '<div class="gp-acts"><button type="button" class="gp-btn o" onclick="gpfTrainOpen()">' + gpE(gpT('My trainings', 'मेरे प्रशिक्षण')) + ' ›</button></div></div>';
}
function gpfTrainOpen() {
  var code = choState.facilityCode, f = gpfF(), P = gpfP(), me = gpfMe(), role = gpfRole(), ctx = rqCtx(code, f, P), rows = [], N = (typeof blsBaseN === 'function' ? blsBaseN() : 7);
  for (var di = 0; di < N; di++) { var d = scDayDef(f.progId, di); if (!d) continue;
    d.cps.forEach(function (cp, ci) { blsSlots(cp, f.clFlags).filter(function (s) { return s.ty === 'train' && blsOwnerOK(s.own, role, ctx.present); }).forEach(function (s) {
      (s.items || []).forEach(function (it, i) { var st = gpTrainState(P, me, f.progId, cp, di, ci, s, i); if (st === 'x') return; rows.push({ cp: cp.id, own: s.own, t: String(it.n || ''), st: st, key: cp.id + '|' + s.id + '|' + i }); }); }); }); }
  var done = rows.filter(function (r) { return r.st === 'y'; }).length, inv = function (key) { return gpfList(true).filter(function (d) { return d.kind === 'train' && d.tkey === key && gpfMine(d); })[0]; };
  var grp = {}; rows.forEach(function (r) { (grp[r.own === 'ALL' ? 'ALL' : 'R'] = grp[r.own === 'ALL' ? 'ALL' : 'R'] || []).push(r); });
  var sec = function (k, lab) { var L = grp[k] || []; if (!L.length) return ''; return '<div class="gp-lb">' + gpE(lab) + '</div>' + L.map(function (r) { var d = inv(r.key);
      return '<div class="gpf-m"><b>' + gpE(r.t) + '</b>' + (r.st === 'y' ? '<span class="gpf-ok">✓ ' + gpE(gpT('Done', 'पूरा')) + '</span>' : d ? gpfMsgHTML(d) : '<span class="gpf-late" style="color:#92400E">' + gpE(r.st === 'n' ? gpT('Not done yet', 'अभी नहीं') : gpT('Not answered yet', 'अभी उत्तर नहीं')) + '</span>') + (r.st !== 'y' ? '<div class="gpf-acts"><button type="button" class="o" onclick="gpfSelfOpen(\'' + gpJ(r.key) + '\',1)">' + gpE(gpT('I attended this training', 'मैंने यह प्रशिक्षण लिया')) + '</button></div>' : '') + '</div>'; }).join(''); };
  var ov = document.getElementById('gpf-gaps'); if (!ov) { ov = document.createElement('div'); ov.id = 'gpf-gaps'; ov.className = 'gp-ov'; document.body.appendChild(ov); }
  ov.innerHTML = '<div class="gp-dlg" style="max-width:460px"><div class="gp-dh"><div><small style="color:#2563EB">' + gpE(gpT('MY TRAININGS', 'मेरे प्रशिक्षण')) + '</small><b>' + gpE((choState.staffName || '') + ' · ' + role) + '</b><span class="gp-sm">' + gpE(done + gpT(' of ', ' में से ') + rows.length + gpT(' mandated trainings done', ' अनिवार्य प्रशिक्षण पूरे')) + '</span></div><button type="button" class="gp-x" aria-label="Close" onclick="document.getElementById(\'gpf-gaps\').remove()">×</button></div>'
    + '<span class="gp-bar b"><i style="width:' + Math.round(done * 100 / Math.max(1, rows.length)) + '%"></i></span>'
    + sec('R', role + gpT(' · your trainings', ' · आपके प्रशिक्षण')) + sec('ALL', gpT('ALL STAFF · C-023', 'सभी स्टाफ़ · C-023'))
    + '<div class="gp-note">' + gpE(gpT('From your answers to the training lines of the checklist. Attended one? Tap "I attended this training" — your day card is fixed with the date and place.', 'चेकलिस्ट की प्रशिक्षण पंक्तियों के आपके उत्तरों से।')) + '</div></div>';
}
// ── staff mark their own line before any decision (9 Dec 2026): We have it now / Arranged / Learned / Records maintained / I attended ──
var GPF_SRC = [['store', 'Collected from the Block / District store', 'ब्लॉक / ज़िला स्टोर से लिया'], ['untied', 'Bought from the untied fund', 'अनटाइड फ़ंड से ख़रीदा'], ['jas', 'JAS / RKS fund', 'JAS / RKS फ़ंड'], ['donated', 'Donated', 'दान में मिला'], ['other', 'Borrowed / other', 'उधार / अन्य']];
function gpfSelfKind(x) {   // what the button says for this line, or '' when it is fixed only on the day card
  if (!x || !x.s || ['tri', 'list', 'mcq', 'sample'].indexOf(x.s.kind) < 0) return '';
  return { drug: 'have', dx: 'have', equip: 'have', infra: 'arr', hr: 'arr', know: 'learn', rec: 'rec' }[x.cat] || '';
}
function gpfSelfLab(k) { return { have: gpT('We have it now', 'अब हमारे पास है'), arr: gpT('Arranged', 'व्यवस्था हो गई'), learn: gpT('Learned', 'सीख लिया'), rec: gpT('Records maintained', 'रिकॉर्ड रखा'), train: gpT('I attended this training', 'मैंने यह प्रशिक्षण लिया') }[k]; }
function gpfSelfBtn(x) { var k = gpfSelfKind(x); return k ? '<div class="gpf-acts"><button type="button" class="o" onclick="gpfSelfOpen(\'' + gpJ(x.gkey) + '\')">' + gpE(gpfSelfLab(k)) + '</button></div>' : ''; }
function gpfSelfItem(gkey, train) {
  var v = gpFac(choState.facilityCode, gpfP(), gpfF()); if (!v) return null;
  if (!train) return v.items.filter(function (x) { return x.gkey === gkey; })[0] || null;
  var a = String(gkey).split('|'), pid = choState.progId, b = imfBaseLoc(pid, a[0]); if (!b) return null;
  var cp = scDayDef(pid, b.di).cps[b.ci], s0 = blsSlots(cp, gpfF().clFlags).filter(function (s) { return s.id === a[1]; })[0]; if (!s0) return null;
  return { gkey: gkey, cp: cp, sid: s0.id, s: s0, j: +a[2], t: String(((s0.items || [])[+a[2]] || {}).n || ''), cat: 'train', route: 'L' };
}
var _gpfS = null;
function gpfSelfOpen(gkey, train) {
  var x = gpfSelfItem(gkey, train); if (!x) return; var k = train ? 'train' : gpfSelfKind(x); if (!k) return;
  _gpfS = { x: x, k: k, src: '', note: '', date: scTodayStr(), place: '' }; gpfSelfPaint();
}
function gpfSelfPaint() {
  var S = _gpfS; if (!S) return; var x = S.x, k = S.k, c = gpCat(x.cat === 'train' ? 'know' : x.cat);
  var ov = document.getElementById('gpf-self'); if (!ov) { ov = document.createElement('div'); ov.id = 'gpf-self'; ov.className = 'gp-ov'; ov.style.zIndex = 10060; document.body.appendChild(ov); }
  var body = '';
  if (k === 'have' || k === 'arr') body = '<div class="gp-lb">' + gpE(gpT('WHERE DID IT COME FROM?', 'यह कहाँ से आया?')) + '</div><div class="gp-ops">' + GPF_SRC.map(function (o) { return '<label class="gp-op' + (S.src === o[0] ? ' on' : '') + '"><input type="radio" name="gpfs"' + (S.src === o[0] ? ' checked' : '') + ' onchange="_gpfS.src=\'' + o[0] + '\';gpfSelfPaint()"><span><b>' + gpE(gpT(o[1], o[2])) + '</b></span></label>'; }).join('') + '</div>'
    + '<div class="gp-row"><label style="flex:1">' + gpE(S.src === 'other' ? gpT('From where? (needed)', 'कहाँ से? (ज़रूरी)') : gpT('Note (optional)', 'नोट (वैकल्पिक)')) + ' <input type="text" maxlength="120" value="' + gpE(S.note) + '" oninput="_gpfS.note=this.value"></label></div>';
  else if (k === 'train') body = '<div class="gp-row"><label>' + gpE(gpT('Date of the training', 'प्रशिक्षण की तारीख़')) + ' <input type="date" value="' + gpE(S.date) + '" max="' + scTodayStr() + '" onchange="_gpfS.date=this.value"></label><label style="flex:1">' + gpE(gpT('Where / by whom', 'कहाँ / किसने कराया')) + ' <input type="text" maxlength="100" value="' + gpE(S.place) + '" oninput="_gpfS.place=this.value"></label></div>';
  else body = '<div class="gp-row"><label style="flex:1">' + gpE(k === 'learn' ? gpT('How did you learn it? (optional)', 'कैसे सीखा? (वैकल्पिक)') : gpT('Note (optional)', 'नोट (वैकल्पिक)')) + ' <input type="text" maxlength="120" value="' + gpE(S.note) + '" oninput="_gpfS.note=this.value"></label></div>';
  ov.innerHTML = '<div class="gp-dlg" style="max-width:460px" role="dialog"><div class="gp-dh"><i style="background:' + c[3] + '"></i><div><small style="color:' + c[3] + '">' + gpE(gpfSelfLab(k).toUpperCase()) + '</small><b>' + gpE(x.t) + '</b><span class="gp-sm">' + gpE(x.cp.id) + '</span></div><button type="button" class="gp-x" aria-label="Close" onclick="gpfSelfClose()">×</button></div>'
    + body + '<div class="gp-note">' + gpE(gpT('Your day card for this checkpoint is marked fixed, with the date, your name and this note. The Quality Champion checks it like any fix; the Block / District and your Supervisor can see it.', 'इस चेकपॉइंट का आपका दिन-कार्ड तारीख़, आपके नाम और इस नोट के साथ सुधरा माना जाएगा। क्वालिटी चैंपियन इसे जाँचेंगे; ब्लॉक / ज़िला और सुपरवाइज़र देख सकते हैं।')) + '</div>'
    + '<div class="gp-acts"><button type="button" class="gp-btn o" onclick="gpfSelfClose()">' + gpE(gpT('Cancel', 'रद्द करें')) + '</button><button type="button" class="gp-btn" onclick="gpfSelfSave(this)">' + gpE(gpT('Save — it is fixed', 'सेव करें — सुधर गया')) + '</button></div></div>';
}
function gpfSelfClose() { var o = document.getElementById('gpf-self'); if (o) o.remove(); _gpfS = null; }
async function gpfSelfSave(btn) {
  var S = _gpfS; if (!S) return; var x = S.x, k = S.k, code = choState.facilityCode, me = gpfMe(), at = rqNow(), name = choState.staffName || '', role = gpfRole(), who = name + ' (' + role + ')', day = gpDay(at.slice(0, 10));
  var src = (GPF_SRC.filter(function (o) { return o[0] === S.src; })[0] || [])[1] || '', note0 = String(S.note || '').trim();
  if ((k === 'have' || k === 'arr') && !S.src) { showToast(gpT('Choose where it came from.', 'चुनें कि यह कहाँ से आया।'), 'err'); return; }
  if (S.src === 'other' && !note0) { showToast(gpT('Write where it came from.', 'लिखें कि कहाँ से आया।'), 'err'); return; }
  if (k === 'train' && (!S.date || S.date > scTodayStr())) { showToast(gpT('Choose the date of the training.', 'प्रशिक्षण की तारीख़ चुनें।'), 'err'); return; }
  var note = k === 'train' ? 'Attended "' + x.t + '" on ' + gpDay(S.date) + (S.place ? ', ' + S.place.trim() : '') + ' — marked by ' + who + ' on ' + day
    : (k === 'learn' ? 'Learned' : k === 'rec' ? 'Records maintained' : 'Arranged by the facility') + ' on ' + day + (src ? ' · ' + src.toLowerCase() : '') + (note0 ? ' · ' + note0 : '') + ' · ' + who;
  if (btn) btn.disabled = true;
  var d = { kind: 'self', cp: x.cp.id, sid: x.sid, j: x.j }, ok = await gpfFix(d, note);
  if (!ok) { if (btn) btn.disabled = false; showToast(gpT('Could not fix this line here — open its day card.', 'यह पंक्ति यहाँ नहीं सुधरी — इसका दिन-कार्ड खोलें।'), 'err'); return; }
  var up = {}, id = db.ref('x').push().key, mobs = {}; mobs[me] = true;
  up['sc_gd/' + code + '/' + id] = scClean({ cat: x.cat, kind: 'self', cp: x.cp.id, sid: x.sid, j: x.j, t: String(x.t).slice(0, 200), gkey: x.gkey, route: x.route || null, src: k === 'train' ? 'train' : (S.src || k), note: note.slice(0, 300), place: S.place || null, due: k === 'train' ? S.date : null, tkey: k === 'train' ? x.gkey : null,
    msg: note.slice(0, 600), by: name, byId: me, byRole: role, at: at, grp: id, st: 'done', mobs: mobs, rx: { at: at, by: name, mob: me, fixed: true, note: note.slice(0, 300) } });
  Object.keys(_gpf.dec || {}).forEach(function (oid) { var o = _gpf.dec[oid]; if (!o || o.kind === 'self' || o.gkey !== x.gkey || !(o.st === 'open' || o.st === 'notyet') || !gpfMine(o)) return;   // a decision already sent on it: closed as arranged before it came
    up['sc_gd/' + code + '/' + oid] = scClean(Object.assign({}, o, { st: 'done', rx: { at: at, by: name, mob: me, fixed: true, early: true, note: ('Arranged by the facility before the ' + (o.kind === 'train' ? 'training' : 'supply') + ' came · ' + note).slice(0, 300) } })); });
  try { await db.ref().update(up); } catch (e) { if (btn) btn.disabled = false; showToast(gpT('Could not save — check the internet and try again.', 'सेव नहीं हुआ — इंटरनेट जाँचकर फिर कोशिश करें।'), 'err'); return; }
  Object.keys(up).forEach(function (p) { _gpf.dec[p.split('/')[2]] = up[p]; });
  gpfSelfClose(); showToast(gpT('Fixed on your day card — the Champion will check it.', 'आपके दिन-कार्ड पर सुधरा — चैंपियन जाँचेंगे।'), 'ok');
  try { if (typeof nfLoadFacility === 'function') await nfLoadFacility(true); } catch (e) {}
  _gp.cache = {}; gpfTodayPaint(); if (document.getElementById('gpf-gaps')) { if (k === 'train') gpfTrainOpen(); else gpfGapsOpen(); }
}
// ── hooks: Today, the fix card ──
(function () {
  if (typeof nfRenderToday === 'function') { var o = nfRenderToday;
    nfRenderToday = function () { var r = o.apply(this, arguments);
      try { if (appMode === 'cho' && choState.facilityCode) { gpfTodayPaint(); gpfLoad().then(gpfTodayPaint); } } catch (e) {}
      return r; }; }
  if (typeof renderCard === 'function') { var oc = renderCard;
    renderCard = function (di) { var r = oc.apply(this, arguments);
      try { var cont = document.getElementById('card-container'), b = gpfCardBanner(+di); var old = document.getElementById('gpf-line'); if (old) old.remove(); if (cont && b) cont.insertAdjacentHTML('afterbegin', b); } catch (e) {}
      return r; }; }
})();

// ── 9 Dec 2026 · design P3: a fix the Block / District promised a supply for waits — not late — until that date ──
function gpWaitIdx(code) {   // cp|sid|j → the date promised, for supply decisions still open with a date today or later
  var D = (_gp.dec || {})[code] || {}, today = scTodayStr(), M = {};
  Object.keys(D).forEach(function (id) { var d = D[id]; if (!d || d.kind !== 'supply' || !(d.st === 'open' || d.st === 'notyet') || !d.due || d.due < today) return;
    var k = d.cp + '|' + d.sid + '|' + (d.j >= 0 ? d.j : -1); if (!M[k] || d.due > M[k]) M[k] = d.due; });
  return M;
}
function gpWaitOf(it, code) {   // every open line (and every open item of a list) is covered → the latest date; else ''
  try { if (!it || it.isFull || !it.gap || !it.gap.length) return ''; var M = gpWaitIdx(code), last = '';
    if (!Object.keys(M).length) return '';
    var okAll = it.gap.every(function (s) { var x = it.L.st[s.id] || {}, raw = x.nraw != null ? x.nraw : x.raw;
      if (s.kind === 'list') { var js = []; (s.items || []).forEach(function (_, j) { if (raw != null && blsItemState(s, String(raw), j) === 'n') js.push(j); });
        return js.length > 0 && js.every(function (j) { var due = M[it.cp.id + '|' + s.id + '|' + j]; if (due && due > last) last = due; return !!due; }); }
      var due = M[it.cp.id + '|' + s.id + '|-1'] || M[it.cp.id + '|' + s.id + '|0']; if (due && due > last) last = due; return !!due; });
    return okAll ? last : '';
  } catch (e) { return ''; }
}
(function () {
  if (typeof imfItems === 'function') { var oi = imfItems;
    imfItems = function (ctx) { var L = oi.apply(this, arguments); try { var code = (ctx && ctx.code) || choState.facilityCode; L.forEach(function (it) { var w = gpWaitOf(it, code); if (w) it.wait = w; else delete it.wait; }); } catch (e) {} return L; }; }
  if (typeof imfTodayList === 'function') { var ot = imfTodayList;   // a waiting fix is not "due" — it does not hold up the day or count as behind
    imfTodayList = function (items, di) { return ot.call(this, (items || []).filter(function (it) { return !it.wait || it.touched; }), di); }; }
  if (typeof imfMoreLeft === 'function') { var om = imfMoreLeft; imfMoreLeft = function (items, di) { return om.call(this, (items || []).filter(function (it) { return !it.wait || it.touched; }), di); }; }
})();

// ── Supervisor and Champion: decisions for my facilities (P4) ──
function gpfOverDecisions(codes) {
  var out = []; codes.forEach(function (code) { var D = _gp.dec[code] || {}; Object.keys(D).forEach(function (id) { var d = D[id]; if (d && d.st !== 'closed' && d.kind !== 'up') out.push(Object.assign({ id: id, code: code }, d)); }); });
  var G = {}; out.forEach(function (d) { var k = d.grp || d.id; (G[k] = G[k] || []).push(d); });
  return Object.keys(G).map(function (k) { return G[k]; }).filter(function (A) { return A.some(function (d) { return d.st === 'open' || d.st === 'notyet'; }); })
    .sort(function (a, b) { return (b.some(gpLate) - a.some(gpLate)) || String(b[0].at).localeCompare(String(a[0].at)); });
}
function gpfOverOpen(codes) {
  var L = gpfOverDecisions(codes), F = (typeof scMasterFacilities !== 'undefined' && scMasterFacilities) || {}, fac = function (c) { return (F[c] || ((_scq && _scq.facs) || {})[c] || {}).name || c; };
  var ov = document.getElementById('gpf-over'); if (!ov) { ov = document.createElement('div'); ov.id = 'gpf-over'; ov.className = 'gp-ov'; document.body.appendChild(ov); }
  ov.innerHTML = '<div class="gp-dlg" style="max-width:520px"><div class="gp-dh"><div><small style="color:#1E6B5E">' + gpE(gpT('FROM THE BLOCK AND DISTRICT', 'ब्लॉक और ज़िले से')) + '</small><b>' + gpE(gpT('Decisions for my facilities · ', 'मेरे केंद्रों के लिए निर्णय · ') + L.length) + '</b><span class="gp-sm">' + gpE(gpT('Late ones first. You see them; the facility answers them.', 'देर वाले पहले। आप देखते हैं; केंद्र उत्तर देता है।')) + '</span></div><button type="button" class="gp-x" aria-label="Close" onclick="document.getElementById(\'gpf-over\').remove()">×</button></div>'
    + (L.length ? L.map(function (A) { var d = A[0], c = gpCat(d.cat), late = A.filter(gpLate);
      return '<div class="gpf-m"><div class="gpf-k"><span class="gpf-tg" style="--c:' + c[3] + ';--l:' + c[4] + '">' + gpE(d.kind === 'train' ? gpT('TRAINING', 'प्रशिक्षण') : gpCatName(d.cat).split(' ')[0].toUpperCase()) + '</span><small>' + gpE(gpfLevel(d) + ' · ' + gpDecTxt(d).split(' · ')[0]) + '</small></div><b>' + gpE(d.t) + '</b>'
        + A.map(function (x) { var s = gpStTxt(x), lt = gpLate(x); return '<div class="gp-fs"><span>' + gpE(fac(x.code)) + '</span><em class="' + (lt ? 'r' : s ? 'g' : '') + '">' + gpE(lt ? gpT('not received · late', 'नहीं मिला · देर') : s || gpT('waiting', 'इंतज़ार')) + '</em></div>'; }).join('')
        + (late.length ? '<div class="gpf-acts"><button type="button" class="o" onclick="gpfNudge(\'' + gpJ(d.grp || d.id) + '\')">' + gpE(gpT('Tell the ', '') + gpfLevel(d) + gpT(' it is late', ' को बताएँ कि देर हो गई')) + '</button></div>' : '') + '</div>'; }).join('')
      : '<div class="gp-note">' + gpE(gpT('Nothing open.', 'कुछ खुला नहीं।')) + '</div>') + '</div>';
  ov.dataset.codes = codes.join(',');
}
async function gpfNudge(grp) {
  var ov = document.getElementById('gpf-over'), codes = ov ? String(ov.dataset.codes || '').split(',') : [], up = {}, at = rqNow(), me = {}; try { me = rqMe(); } catch (e) {}
  gpfOverDecisions(codes).forEach(function (A) { if ((A[0].grp || A[0].id) !== grp) return; A.filter(gpLate).forEach(function (d) { up['sc_gd/' + d.code + '/' + d.id + '/nudge'] = { at: at, by: me.name || '', note: 'Not received by ' + gpDay(d.due) }; }); });
  try { await db.ref().update(up); Object.keys(up).forEach(function (p) { var a = p.split('/'); if (_gp.dec[a[1]] && _gp.dec[a[1]][a[2]]) _gp.dec[a[1]][a[2]].nudge = up[p]; }); showToast(gpT('Told them.', 'बता दिया।'), 'ok'); } catch (e) { showToast(gpT('Could not save.', 'सेव नहीं हुआ।'), 'err'); }
  gpfOverOpen(codes);
}
function gpfOverRow(codes) {
  var L = gpfOverDecisions(codes); if (!L.length) return '';
  var late = L.filter(function (A) { return A.some(gpLate); }).length, d = L[0][0];
  return '<button type="button" class="rq-x2" onclick="gpfOverOpen([' + codes.map(function (c) { return '\'' + gpJ(c) + '\''; }).join(',') + '])"><span class="rq-xi" style="background:#1E6B5E1A">' + rqIc('send', '#1E6B5E', 19) + '</span><span><b>' + gpE(gpT('Decisions for my facilities', 'मेरे केंद्रों के लिए निर्णय')) + '</b><small>' + gpE(d.t + ' · ' + gpDecTxt(d).split(' · ')[0] + (late ? gpT(' · ', ' · ') + late + gpT(' late', ' देर से') : '')) + '</small></span><em style="color:' + (late ? '#B42318' : '#1E6B5E') + '">' + L.length + '</em>' + rqIc('chevron-right', '#9AA8A5') + '</button>';
}
(function () {
  if (typeof rqSupTodayHTML === 'function') { var o = rqSupTodayHTML;
    rqSupTodayHTML = function (rows) { var h = o.apply(this, arguments);
      try { var codes = (rows || []).map(function (x) { return x.code; }); if (!gpfOverRow._ld) { gpfOverRow._ld = 1; gpLoadDec(codes).then(function () { var d = document.getElementById('rq-sup'); if (d && typeof nfAdminRows === 'function') d.innerHTML = rqSupTodayHTML(nfAdminRows()); }); }
        var row = gpfOverRow(codes); if (row) h = h.replace('<div class="rq-card rq-pl">', '<div class="rq-card rq-pl">' + row); } catch (e) {}
      return h; }; }
  if (typeof rqChampTodayHTML === 'function') { var oc = rqChampTodayHTML;
    rqChampTodayHTML = function () { var h = oc.apply(this, arguments);
      try { var codes = Object.keys((_scq && _scq.facs) || {}); if (!gpfOverRow._lc) { gpfOverRow._lc = 1; gpLoadDec(codes).then(function () { var ov = document.getElementById('nf-cov'); if (ov && typeof rqChampAll === 'function') ov.innerHTML = '<div class="rq-wrap">' + rqChampTodayHTML() + '</div>'; }); }
        var row = gpfOverRow(codes); if (row) h += '<div class="rq-card rq-pl">' + row + '</div>'; } catch (e) {}
      return h; }; }
})();
