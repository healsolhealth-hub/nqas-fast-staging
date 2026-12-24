// ══════════════════════════════════════════════════════════════
// SHARE THE APP (24 Dec 2026, designs SH1–SH4, approved)
//  • One "Share the app" button for every user: the left menu (HealSol, officials, Quality Mentors, Quality Champions),
//    the phone menus (CHO "Me", facility admin, department staff "Me" and the in-charge's "More"), the partner / state
//    dashboard header, and once on Today for staff and Quality Champions (after the 3rd completed day; "Not now" hides
//    it for this session only; it stops once the person has shared).
//  • One short message for everyone, Hindi or English. Only the facility type and the sender's name and role change.
//    No phone number, facility code, price or promise of certification. HealSol Academy once, at the end.
//  • The Google Play link carries a small tag (staff, official, champion …) for the Play Console; no personal data.
//  • Each tap is counted in sc_app_shares/{YYYY-MM} (role, how, day, an opaque user key, state) for HealSol's report.
// ══════════════════════════════════════════════════════════════
var SHA_PKG = 'com.thehealsol.qifast', SHA_WEB = 'app.thehealsol.com';
var _sha = { lang: null, ctx: null, qr: false };
function shaE(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function shaAppHi() { try { if (typeof _nd !== 'undefined' && _nd && _nd.code && typeof ndLang === 'function' && document.getElementById('nf-dept-app') && document.getElementById('nf-dept-app').style.display === 'block') return ndLang() === 'hi'; } catch (e) {} return typeof _appLang !== 'undefined' && _appLang === 'hi'; }
function shaT(en, hi) { return shaAppHi() ? hi : en; }
function shaFirst(n) { n = String(n || '').trim().replace(/^(dr\.?|mr\.?|ms\.?|mrs\.?|shri|smt\.?)\s+/i, ''); return n.split(/\s+/)[0] || ''; }
function shaTypeOfFac(f) { try { if (typeof gpTypeOf === 'function') { var t = gpTypeOf(f); if (t) return t; } if (typeof nfTypeOf === 'function') return nfTypeOf(f) || 'sc'; } catch (e) {} return (f && f.type) || 'sc'; }
function shaFac(c) { var F = (typeof scMasterFacilities !== 'undefined' && scMasterFacilities) || {}, Q = (typeof _scq !== 'undefined' && _scq && _scq.facs) || {}; return F[c] || Q[c] || null; }
function shaNReal(codes) { return (codes || []).filter(function (c) { var f = shaFac(c); return f && !f.migratedTo; }).length; }
function shaTypes(codes) { var o = {}; (codes || []).forEach(function (c) { var f = shaFac(c); if (f && !f.migratedTo) o[shaTypeOfFac(f)] = 1; }); return ['sc', 'uphc', 'phc', 'chc'].filter(function (t) { return o[t]; }); }
function shaVisible(id) { var el = document.getElementById(id); return !!(el && el.offsetParent !== null); }

// who is sharing: {tag, types:[sc|uphc|phc|chc], one:bool (their own facility), name, role, place, st, key}
function shaCtx(hint) {
  var C = { tag: 'staff', types: ['sc'], one: true, name: '', role: '', place: '', st: '' };
  try {
    var dept = typeof _nd !== 'undefined' && _nd && _nd.code && document.getElementById('nf-dept-app') && document.getElementById('nf-dept-app').style.display === 'block';
    var mode = typeof appMode !== 'undefined' ? appMode : '';
    if (hint === 'partner' || hint === 'stateview') {
      var v = window._shaDV || {}, T = typeof nfDTypes === 'function' ? nfDTypes(v) : {};
      C.tag = hint === 'partner' ? 'partner' : 'official'; C.one = false; C.types = ['sc', 'uphc', 'phc', 'chc'].filter(function (t) { return T[t]; });
      var w = (typeof _nfD !== 'undefined' && _nfD.who) || {}; C.name = shaFirst(w.name); C.role = hint === 'partner' ? (v.org || v.name || 'Partner') : 'State Admin'; C.st = v.state || '';
    } else if (dept) {
      var me = ndMob(), r = ndRole(me), f = _nd.fac || {};
      C.types = [shaTypeOfFac(f)]; C.name = shaFirst(ndName(me)); C.role = ndRoleLabel(r) || r; C.st = f.state || '';
      C.tag = (r === 'MOIC' || ndIsInCharge(me) || (typeof ndSeesAll === 'function' && ndSeesAll(me))) ? 'facility_lead' : 'staff';
    } else if (mode === 'sc-admin') {
      C.tag = 'healsol'; C.one = false; C.types = ['sc', 'uphc', 'phc', 'chc']; C.name = ''; C.role = '';   // the message already ends with HealSol Academy
    } else if (document.body.classList.contains('nf-champ') || mode === 'sc-champion') {
      var m = (typeof _scq !== 'undefined' && _scq.me) || {}, codes = Object.keys((typeof _scq !== 'undefined' && _scq.facs) || {});
      if (!codes.length) codes = Object.keys(m.facilities || {});
      var f0 = shaFac(codes[0]); if (f0 && f0.state) m = Object.assign({ state: f0.state }, m);
      C.tag = 'champion'; C.one = shaNReal(codes) === 1; C.types = shaTypes(codes); C.name = shaFirst(m.name); C.role = 'Quality Champion'; C.st = m.state || '';
    } else if (typeof nfAdminRole === 'function' && nfAdminRole() === 'district') {
      var s = (typeof _scSup !== 'undefined' && _scSup) || {}, L = []; try { L = scVisibleFacilityCodes(); } catch (e) {}
      C.tag = 'official'; C._codes = L; C.one = shaNReal(L) === 1; C.types = shaTypes(L); C.name = shaFirst(s.name);
      C.role = s.scope === 'state' ? 'State Admin' : s.scope === 'block' ? 'Block MOIC' : 'District Admin';
      C.place = s.scope === 'state' ? (s.state || '') : s.scope === 'block' ? (s.block || '') : (s.district || s.dist || ''); C.st = s.state || '';
    } else if (typeof nfAdminRole === 'function' && nfAdminRole() === 'supervisor') {
      var u = (typeof _scSup !== 'undefined' && _scSup) || {}, uf = Array.isArray(u.facilities) ? u.facilities : Object.keys(u.facilities || {}), rec = ((typeof _scSupervisors !== 'undefined' && _scSupervisors) || {})[u.id] || {};
      C.tag = 'mentor'; C._codes = uf; C.one = shaNReal(uf) === 1; C.types = shaTypes(uf); C.name = shaFirst(u.name || rec.name);
      C.role = rec.pioneer ? 'Quality Pioneer' : rec.leader ? 'Quality Leader' : 'Quality Mentor'; if (rec.pioneer) C.tag = 'pioneer'; else if (rec.leader) C.tag = 'leader';
      if (u.id && !_sha.titleAsked) { _sha.titleAsked = 1; shaLoadTitle(u.id); }
      if (_sha.title) { C.role = _sha.title; C.tag = _sha.title === 'Quality Pioneer' ? 'pioneer' : 'leader'; }
    } else if (typeof choState !== 'undefined' && choState && choState.facilityCode) {
      var cf = choState.facility || {}; C.types = [shaTypeOfFac(cf)]; C.name = shaFirst(choState.staffName); C.role = hint === 'lead' ? (choState.roleId === 'CHO' ? 'CHO' : (choState.roleId || 'Facility admin')) : (choState.roleId || 'CHO'); C.st = cf.state || '';
      C.tag = hint === 'lead' ? 'facility_lead' : 'staff';
    }
    if (!C.st && C._codes) { for (var i = 0; i < C._codes.length && !C.st; i++) { var ff = shaFac(C._codes[i]); if (ff && ff.state) C.st = ff.state; } }
  } catch (e) { console.warn('[SHA] ctx', e); }
  delete C._codes; return C;
}
async function shaLoadTitle(id) {   // a Quality Mentor's own title (Leader / Pioneer), read once
  try { var p = await fbGet('sc_supervisors/' + id + '/pioneer'); if (p) { _sha.title = 'Quality Pioneer'; return; } var l = await fbGet('sc_supervisors/' + id + '/leader'); if (l) _sha.title = 'Quality Leader'; } catch (e) {}
}
function shaTypeWords(C, hi) {
  var S = { sc: ['Sub-Centre', 'Sub-Centres', 'उप-केंद्र'], uphc: ['UPHC', 'UPHCs', 'UPHC'], phc: ['PHC', 'PHCs', 'PHC'], chc: ['CHC', 'CHCs', 'CHC'] };
  var t = (C.types && C.types.length ? C.types : ['sc']);
  var w = t.map(function (x) { return hi ? S[x][2] : S[x][C.one && t.length === 1 ? 0 : 1]; });
  if (w.length === 1) return w[0];
  return w.slice(0, -1).join(', ') + (hi ? ' और ' : ' and ') + w[w.length - 1];
}
function shaLink(tag) { return 'https://play.google.com/store/apps/details?id=' + SHA_PKG + '&referrer=' + encodeURIComponent('utm_source=whatsapp&utm_medium=share&utm_campaign=' + (tag || 'app')); }
function shaSign(C) { return [C.name, C.role, C.place].filter(Boolean).join(', '); }
function shaMsg(C, hi) {
  var T = shaTypeWords(C, hi), link = shaLink(C.tag), sign = shaSign(C);
  return hi
    ? 'हम Qi FAST ऐप से अपने ' + T + ' को NQAS मानकों पर आधारित गुणवत्ता आकलन के लिए तैयार कर रहे हैं। चलाना आसान है, हिंदी और अंग्रेज़ी में।\nGoogle Play से डाउनलोड करें: ' + link + '\nकंप्यूटर पर: ' + SHA_WEB + (sign ? '\n— ' + sign : '') + '\nHealSol Academy'
    : 'We use the Qi FAST app to get our ' + T + ' ready for quality assessment, based on the NQAS standards. Simple to use, in Hindi and English.\nGet it on Google Play: ' + link + '\nOn a computer: ' + SHA_WEB + (sign ? '\n— ' + sign : '') + '\nHealSol Academy';
}

// ── counting (sc_app_shares) ──
function shaKey() { var id = ''; try { var u = firebase.auth().currentUser; id = (u && u.uid) || ''; } catch (e) {} if (!id) id = 'anon';
  var h = 2166136261; for (var i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ('00000000' + h.toString(16)).slice(-8) + (id.length % 97).toString(16); }
function shaLog(v) {
  try { var C = _sha.ctx || shaCtx(), d = (typeof scTodayStr === 'function' ? scTodayStr() : new Date().toISOString().slice(0, 10)), rec = { r: C.tag, v: v, d: d, u: shaKey() }; if (C.st) rec.st = String(C.st).slice(0, 40);
    db.ref('sc_app_shares/' + d.slice(0, 7)).push(rec).catch(function (e) { console.warn('[SHA] log', e && e.message); }); } catch (e) {}
  if (v === 'wa' || v === 'other' || v === 'copy') { try { localStorage.setItem('sha.done', '1'); } catch (e) {} var c = document.getElementById('sha-today'); if (c) c.remove(); }
}

// ── the share sheet (phone) / dialog (computer) ──
function shaOpen(hint) {
  _sha.ctx = shaCtx(hint); if (_sha.lang == null) _sha.lang = shaAppHi() ? 'hi' : 'en'; _sha.qr = false; _sha.edited = null;
  var old = document.getElementById('sha-ov'); if (old) old.remove();
  var ov = document.createElement('div'); ov.id = 'sha-ov'; ov.className = 'sha-ov' + (window.innerWidth >= 900 ? ' sha-wide' : '');
  ov.addEventListener('click', function (e) { if (e.target === ov) shaClose(); });
  document.body.appendChild(ov); shaPaint();
  try { document.addEventListener('keydown', shaEsc); } catch (e) {}
}
function shaEsc(e) { if (e.key === 'Escape') shaClose(); }
function shaClose() { var o = document.getElementById('sha-ov'); if (o) o.remove(); try { document.removeEventListener('keydown', shaEsc); } catch (e) {} }
function shaSetLang(l) { _sha.lang = l; _sha.edited = null; shaPaint(); }
function shaText() { var t = document.getElementById('sha-msg'); return t ? t.value : shaMsg(_sha.ctx, _sha.lang === 'hi'); }
function shaPaint() {
  var ov = document.getElementById('sha-ov'); if (!ov) return; var C = _sha.ctx, hi = _sha.lang === 'hi', wide = ov.classList.contains('sha-wide');
  var T = function (en, h) { return shaAppHi() ? h : en; };
  var msg = _sha.edited != null ? _sha.edited : shaMsg(C, hi);
  var seg = '<div class="sha-seg" role="group" aria-label="' + T('Message language', 'संदेश की भाषा') + '"><button type="button" class="' + (hi ? 'on' : '') + '" onclick="shaKeep();shaSetLang(\'hi\')">हिंदी</button><button type="button" class="' + (hi ? '' : 'on') + '" onclick="shaKeep();shaSetLang(\'en\')">English</button></div>';
  var box = '<label class="sha-lab">' + T('Message · you can change it', 'संदेश · आप बदल सकते हैं') + '<textarea id="sha-msg" rows="' + (wide ? 8 : 7) + '" oninput="_sha.edited=this.value">' + shaE(msg) + '</textarea></label>';
  var waBtn = '<button type="button" class="sha-wa" onclick="shaWa()"><i class="ti ti-brand-whatsapp"></i>' + (wide ? T('Open in WhatsApp', 'WhatsApp में खोलें') : T('Share on WhatsApp', 'WhatsApp पर भेजें')) + '</button>';
  var canNative = !!navigator.share;
  if (!wide) {
    ov.innerHTML = '<div class="sha-sheet" role="dialog" aria-modal="true" aria-labelledby="sha-h"><i class="sha-grip" aria-hidden="true"></i>'
      + '<div class="sha-hd"><b id="sha-h">' + T('Share Qi FAST', 'Qi FAST भेजें') + '</b><button type="button" class="sha-x" aria-label="' + T('Close', 'बंद करें') + '" onclick="shaClose()"><i class="ti ti-x"></i></button></div>'
      + '<p class="sha-sub">' + T('Send the app to a colleague. They get the Google Play link.', 'साथी को ऐप भेजें। उन्हें Google Play का लिंक मिलेगा।') + '</p>'
      + seg + box + waBtn
      + '<div class="sha-alts">' + (canNative ? '<button type="button" onclick="shaNative()"><i class="ti ti-share"></i>' + T('Other apps', 'दूसरे ऐप') + '</button>' : '')
      + '<button type="button" onclick="shaCopy(\'link\')"><i class="ti ti-link"></i>' + T('Copy link', 'लिंक कॉपी करें') + '</button>'
      + '<button type="button" onclick="shaToggleQr()" aria-expanded="' + (_sha.qr ? 'true' : 'false') + '"><i class="ti ti-qrcode"></i>' + T('Show QR', 'QR दिखाएँ') + '</button></div>'
      + (_sha.qr ? '<div class="sha-qrp"><img id="sha-qrimg" alt="' + T('QR code to Qi FAST on Google Play', 'Google Play पर Qi FAST का QR कोड') + '"><small>' + T('Let your colleague scan this with their phone camera.', 'साथी इसे अपने फ़ोन के कैमरे से स्कैन करें।') + '</small></div>' : '')
      + '<p class="sha-note">' + T('Your mobile number is never added to the message.', 'संदेश में आपका मोबाइल नंबर कभी नहीं जुड़ता।') + '</p></div>';
  } else {
    ov.innerHTML = '<div class="sha-dlg" role="dialog" aria-modal="true" aria-labelledby="sha-h">'
      + '<div class="sha-dh"><i class="ti ti-brand-whatsapp sha-dic" aria-hidden="true"></i><div><b id="sha-h">' + T('Share the app', 'ऐप भेजें') + '</b><small>' + T('Send Qi FAST to facility teams and other officials. They get the Google Play link.', 'Qi FAST केंद्र टीमों और अधिकारियों को भेजें। उन्हें Google Play का लिंक मिलेगा।') + '</small></div>'
      + '<button type="button" class="sha-x" aria-label="' + T('Close', 'बंद करें') + '" onclick="shaClose()"><i class="ti ti-x"></i></button></div>'
      + '<div class="sha-db"><div class="sha-dl"><div class="sha-k">' + T('Language', 'भाषा') + '</div>' + seg + box
      + '<div class="sha-btns">' + waBtn + '<button type="button" class="sha-ob" onclick="shaCopy(\'msg\')"><i class="ti ti-copy"></i>' + T('Copy message', 'संदेश कॉपी करें') + '</button><button type="button" class="sha-ob" onclick="shaCopy(\'link\')"><i class="ti ti-link"></i>' + T('Copy link only', 'केवल लिंक कॉपी करें') + '</button></div>'
      + '<p class="sha-note">' + T('"Open in WhatsApp" opens WhatsApp Web or the WhatsApp desktop app with this message ready; you pick the group or person. Your phone number is never added.', '"WhatsApp में खोलें" से WhatsApp Web या डेस्कटॉप ऐप में संदेश तैयार खुलेगा; आप समूह या व्यक्ति चुनें। आपका फ़ोन नंबर कभी नहीं जुड़ता।') + '</p></div>'
      + '<div class="sha-dr"><div class="sha-k">' + T('Show in a meeting or training', 'बैठक या प्रशिक्षण में दिखाएँ') + '</div><img id="sha-qrimg" alt="' + T('QR code to Qi FAST on Google Play', 'Google Play पर Qi FAST का QR कोड') + '">'
      + '<b>' + T('Scan to get Qi FAST', 'Qi FAST पाने के लिए स्कैन करें') + '</b><small>' + T('Opens Google Play on an Android phone', 'Android फ़ोन पर Google Play खुलेगा') + '</small>'
      + '<button type="button" class="sha-ob" onclick="shaPrint()"><i class="ti ti-printer"></i>' + T('Print A5 card', 'A5 कार्ड प्रिंट करें') + '</button>'
      + '<button type="button" class="sha-ob" onclick="shaSaveQr()"><i class="ti ti-download"></i>' + T('Save QR picture', 'QR चित्र सहेजें') + '</button></div></div></div>';
  }
  var img = document.getElementById('sha-qrimg'); if (img) { var u = shaQrUrl(shaLink(C.tag), 8); if (u) img.src = u; else img.remove(); }
}
function shaKeep() { var t = document.getElementById('sha-msg'); if (t && _sha.edited != null) _sha.edited = null; }
function shaToggleQr() { _sha.edited = (document.getElementById('sha-msg') || {}).value; _sha.qr = !_sha.qr; shaPaint(); if (_sha.qr) shaLog('qr'); }
function shaWa() { var t = shaText(); shaLog('wa'); try { window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); } catch (e) {} }
async function shaNative() { var t = shaText(); try { await navigator.share({ text: t }); shaLog('other'); } catch (e) {} }
function shaCopy(what) {
  var t = what === 'link' ? shaLink((_sha.ctx || {}).tag) : shaText();
  var ok = function () { shaLog('copy'); if (typeof showToast === 'function') showToast(what === 'link' ? shaT('Link copied', 'लिंक कॉपी हुआ') : shaT('Message copied', 'संदेश कॉपी हुआ')); };
  try { if (typeof nfCopyText === 'function') { nfCopyText(t); ok(); return; } navigator.clipboard.writeText(t).then(ok, function () {}); } catch (e) {}
}
// the Today card (staff, Quality Champions): once the person has had 3 completed days; "Not now" = this session
function shaTodayCardHTML(kind) {
  try { if (localStorage.getItem('sha.done') === '1' || sessionStorage.getItem('sha.later') === '1') return ''; } catch (e) {}
  return '<div class="sha-today" id="sha-today"><b>' + shaE(shaT('Know someone who should use Qi FAST?', 'कोई और भी Qi FAST इस्तेमाल करे?')) + '</b>'
    + '<span>' + shaE(shaT('Send them the app on WhatsApp. It takes one tap.', 'उन्हें WhatsApp पर ऐप भेजें। बस एक टैप।')) + '</span>'
    + '<div><button type="button" class="sha-wa sm" onclick="shaTodayShare(\'' + (kind || '') + '\')"><i class="ti ti-brand-whatsapp"></i>' + shaE(shaT('Share on WhatsApp', 'WhatsApp पर भेजें')) + '</button>'
    + '<button type="button" class="sha-later" onclick="shaLater()">' + shaE(shaT('Not now', 'अभी नहीं')) + '</button></div></div>';
}
function shaTodayShare(hint) { _sha.ctx = shaCtx(hint); var t = shaMsg(_sha.ctx, shaAppHi()); shaLog('wa'); try { window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); } catch (e) {} }
function shaLater() { try { sessionStorage.setItem('sha.later', '1'); } catch (e) {} var c = document.getElementById('sha-today'); if (c) c.remove(); }

// ── QR (vendor/qrcode.js) · print · save ──
function shaQrCanvas(text, cell) {
  if (typeof qrcode !== 'function') return null;
  var q = qrcode(0, 'M'); q.addData(text); q.make(); var n = q.getModuleCount(), m = 4, s = (n + m * 2) * cell, cv = document.createElement('canvas'); cv.width = cv.height = s;
  var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, s, s); g.fillStyle = '#10302B';
  for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + m) * cell, (r + m) * cell, cell, cell);
  return cv;
}
function shaQrUrl(text, cell) { try { var cv = shaQrCanvas(text, cell); return cv ? cv.toDataURL('image/png') : ''; } catch (e) { return ''; } }
function shaSaveQr() { var u = shaQrUrl(shaLink((_sha.ctx || {}).tag), 12); if (!u) return; var a = document.createElement('a'); a.href = u; a.download = 'Qi-FAST-Google-Play-QR.png'; document.body.appendChild(a); a.click(); a.remove(); shaLog('save'); }
function shaPrint() {
  var u = shaQrUrl(shaLink((_sha.ctx || {}).tag), 12), hi = _sha.lang === 'hi'; if (!u) return;
  var html = '<!doctype html><html><head><meta charset="utf-8"><title>Qi FAST</title><style>@page{size:A5;margin:14mm}body{font-family:Poppins,Arial,sans-serif;color:#10302B;text-align:center;margin:0}'
    + 'h1{font-size:26px;margin:6mm 0 2mm}p{font-size:14px;line-height:1.5;margin:2mm 0}img{width:80mm;height:80mm;margin:6mm auto;display:block}.f{margin-top:10mm;font-size:12px;color:#55665F}</style></head><body>'
    + '<h1>' + (hi ? 'Qi FAST पाने के लिए स्कैन करें' : 'Scan to get Qi FAST') + '</h1>'
    + '<p>' + (hi ? 'NQAS मानकों पर आधारित गुणवत्ता आकलन की तैयारी · हिंदी और अंग्रेज़ी में' : 'Get ready for quality assessment, based on the NQAS standards · in Hindi and English') + '</p>'
    + '<img src="' + u + '" alt="QR">'
    + '<p><b>' + (hi ? 'Android: Google Play' : 'Android: Google Play') + '</b> · ' + (hi ? 'कंप्यूटर पर: ' : 'On a computer: ') + SHA_WEB + '</p><div class="f">HealSol Academy</div></body></html>';
  var w = null; try { w = window.open('', '_blank'); } catch (e) {} if (!w) return;
  w.document.open(); w.document.write(html); w.document.close(); setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 400); shaLog('print');
}

// ══ where the button is ══
(function () {
  var share = function (cls) { return '<button type="button" class="nfs-share' + (cls ? ' ' + cls : '') + '" onclick="shaOpen()" aria-label="Share the app"><i class="ti ti-brand-whatsapp"></i><span>' + shaE(shaT('Share the app', 'ऐप भेजें')) + '</span></button>'; };
  // left menu (HealSol, officials, Quality Mentors, Quality Champions): just above the user's name
  if (typeof nfShellHTML === 'function') { var oS = nfShellHTML; nfShellHTML = function () { var h = oS.apply(this, arguments), i = h.indexOf('<div class="nfs-user">');
    try { if (nfAdminRole() === 'supervisor' && _scSup && _scSup.id && !_sha.titleAsked) { _sha.titleAsked = 1; shaLoadTitle(_scSup.id); } } catch (e) {} return i < 0 ? h : h.slice(0, i) + share() + h.slice(i); }; }
  // partner / state dashboards: in the header, before Log out
  if (typeof nfDHeader === 'function') { var oD = nfDHeader; nfDHeader = function (v) { window._shaDV = v; var h = oD.apply(this, arguments);
    if (typeof _nfD !== 'undefined' && _nfD.mode === 'preview') return h; var k = '<button type="button" class="nfd-btn ghost" onclick="nfDLogout()">', i = h.indexOf(k);
    return i < 0 ? h : h.slice(0, i) + '<button type="button" class="nfd-btn ghost sha-dbtn" onclick="shaOpen(\'' + (v && v.kind === 'state' ? 'stateview' : 'partner') + '\')"><i class="ti ti-brand-whatsapp"></i> Share the app</button>' + h.slice(i); }; }
  // Quality Champion overview: the Today card, once
  if (typeof nfRenderChampOverview === 'function') { var oC = nfRenderChampOverview; nfRenderChampOverview = function () { var r = oC.apply(this, arguments);
    try { var ov = document.getElementById('nf-cov'); if (ov && !document.getElementById('sha-today')) { var h = shaTodayCardHTML('champion'); if (h) { var d = document.createElement('div'); d.innerHTML = h; ov.insertBefore(d.firstChild, ov.firstChild); } } } catch (e) {}
    return r; }; }
  // department staff Today: the card at the end, from Day 4 (3 completed days)
  if (typeof nstTodayHTML === 'function') { var oT = nstTodayHTML; nstTodayHTML = function () { var h = oT.apply(this, arguments);
    try { if (typeof ndDay === 'function' && ndDay() >= 4) { var c = shaTodayCardHTML(''), j = h.lastIndexOf('</div>'); if (c && j > 0) h = h.slice(0, j) + '<div class="sha-today-wrap">' + c + '</div>' + h.slice(j); } } catch (e) {}
    return h; }; }
})();

// ══ HealSol · Reports → "App shares" (last 30 days) ══
var SHA_ROLE = { healsol: 'HealSol', official: 'Officials', facility_lead: 'MOIC / in-charge / admin', staff: 'Staff (CHO, nurses …)', champion: 'Quality Champions', mentor: 'Quality Mentors', leader: 'Quality Leaders', pioneer: 'Quality Pioneers', partner: 'Partners' };
var SHA_VIA = { wa: 'WhatsApp', other: 'Other apps', copy: 'Copied', qr: 'QR shown', print: 'Cards printed', save: 'QR saved' };
function shaAgg(recs, from) {   // recs: [{r,v,d,u,st}] → {n, users, via:{}, roles:[[tag, n, users, topStates]]}
  var A = { n: 0, users: {}, via: {}, R: {} };
  recs.forEach(function (x) { if (!x || !x.d || x.d < from) return; A.n++; A.users[x.u] = 1; A.via[x.v] = (A.via[x.v] || 0) + 1;
    var r = A.R[x.r] || (A.R[x.r] = { n: 0, u: {}, st: {} }); r.n++; r.u[x.u] = 1; if (x.st) r.st[x.st] = (r.st[x.st] || 0) + 1; });
  return { n: A.n, users: Object.keys(A.users).length, via: A.via, roles: Object.keys(A.R).sort(function (a, b) { return A.R[b].n - A.R[a].n; }).map(function (k) {
    var r = A.R[k], st = Object.keys(r.st).sort(function (a, b) { return r.st[b] - r.st[a]; }).slice(0, 3); return [k, r.n, Object.keys(r.u).length, st]; }) };
}
async function shaReportPaint() {
  var el = document.getElementById('sha-rep'); if (!el) return;
  var now = new Date(Date.now() + 5.5 * 36e5), from = new Date(now.getTime() - 29 * 864e5).toISOString().slice(0, 10), m1 = now.toISOString().slice(0, 7), m0 = from.slice(0, 7), recs = [];
  try { for (var m of (m0 === m1 ? [m1] : [m0, m1])) { var v = await fbGet('sc_app_shares/' + m) || {}; Object.keys(v).forEach(function (k) { recs.push(v[k]); }); } }
  catch (e) { el.innerHTML = '<p class="sha-rp-empty">Could not read the share counts.</p>'; return; }
  var A = shaAgg(recs, from), wa = A.via.wa || 0, oth = (A.via.other || 0) + (A.via.copy || 0), qr = (A.via.qr || 0) + (A.via.print || 0) + (A.via.save || 0);
  var k = function (n, l) { return '<div class="sha-kp"><b>' + n + '</b><span>' + l + '</span></div>'; };
  el.innerHTML = '<div class="sha-rp-hd"><div><b>App shares</b><small>Last 30 days · taps on "Share the app" · no names or numbers are kept</small></div></div>'
    + (A.n ? '<div class="sha-kps">' + k(A.n, 'shares') + k(A.users, 'people shared') + k(wa, 'on WhatsApp') + k(oth, 'other apps or copied') + k(qr, 'QR shown, printed or saved') + '</div>'
      + '<table class="sha-rt"><thead><tr><th>Who shared</th><th>Shares</th><th>People</th><th>Top states</th></tr></thead><tbody>'
      + A.roles.map(function (r) { return '<tr><td>' + shaE(SHA_ROLE[r[0]] || r[0]) + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + shaE(r[3].join(', ') || '—') + '</td></tr>'; }).join('') + '</tbody></table>'
      : '<p class="sha-rp-empty">No shares yet in the last 30 days.</p>')
    + '<p class="sha-rp-note">Installs from each link are counted in the Google Play Console (Acquisition → by campaign: staff, official, champion …).</p>';
}
(function () {
  if (typeof hsRenderReports !== 'function') return; var o = hsRenderReports;
  hsRenderReports = function () { var r = o.apply(this, arguments); try { var box = document.getElementById('hs-rep'); if (box && !document.getElementById('sha-rep')) { var d = document.createElement('div'); d.id = 'sha-rep'; d.className = 'nfo-card sha-rp'; d.innerHTML = '<p class="sha-rp-empty">Loading app shares…</p>'; box.appendChild(d); shaReportPaint(); } } catch (e) {} return r; };
})();
