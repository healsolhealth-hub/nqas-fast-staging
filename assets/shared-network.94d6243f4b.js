// ══════════════════════════════════════════════════════════════
// INVITE TO THE NETWORK (24 Dec 2026, designs IN1–IN6, approved)
//  IN1 Settings → Enrol & links: "Invite to the network" — the Quality Champion and Quality Mentor invitations (WhatsApp,
//      LinkedIn, copy, QR), how many shared their details, and HealSol's vision and mission (shared/sc_network_vm).
//  IN2 ?join=mentor — the Quality Mentor form (shared/join.js); "Why we are asking you" on both forms (netWhyHTML).
//  IN3 Enquiries → Quality Mentors → "Welcome & create login" (the Add supervisor form, filled in).
//  IN4 Recognition → Give Quality Leader / Pioneer title → someone without a login → a personal invite (sc_title_invites).
//  IN5 ?p=TOKEN — the invited person's private page (functions titleInviteGet / titleInviteSend).
//  IN6 Send congratulations — WhatsApp / LinkedIn with their Verify page link, after a title is given.
//  Wording: "join our network", never "apply"; no certification promise; "based on the NQAS standards".
// ══════════════════════════════════════════════════════════════
var NET_VM_DEF = {
  vision: 'Every public health facility gives safe, respectful, good-quality care, and is ready for quality assessment, based on the NQAS standards.',
  mission: 'Make getting ready simple for facility teams: a clear daily plan in Hindi and English, with experienced people guiding those who are starting.',
  vision_hi: 'हर सरकारी स्वास्थ्य केंद्र सुरक्षित, सम्मानजनक और अच्छी गुणवत्ता की सेवा दे, और NQAS मानकों पर आधारित गुणवत्ता आकलन के लिए तैयार हो।',
  mission_hi: 'केंद्र टीमों के लिए तैयारी आसान बनाना: हिंदी और अंग्रेज़ी में साफ़ दैनिक योजना, और अनुभवी लोग जो शुरुआत करने वालों का मार्गदर्शन करें।' };
var NET_ASK = {
  champion: ['Nearby teams learn fastest from someone like them. Your experience can help them get ready.', 'आस-पास की टीमें अपने जैसे किसी से सबसे जल्दी सीखती हैं। आपका अनुभव उन्हें तैयार होने में मदद कर सकता है।'],
  mentor: ['Your experience can help a group of facilities fix the right things, in the right order.', 'आपका अनुभव केंद्रों के एक समूह को सही चीज़ें, सही क्रम में सुधारने में मदद कर सकता है।'],
  leader: ['Your work shows what good quality looks like. We would like others to see it and learn from it.', 'आपका काम दिखाता है कि अच्छी गुणवत्ता कैसी होती है। हम चाहते हैं कि दूसरे इसे देखें और इससे सीखें।'],
  pioneer: ['Your contribution has changed care for many people. We would like to honour it, and let it inspire the next generation.', 'आपके योगदान ने बहुत से लोगों की देखभाल बदली है। हम इसका सम्मान करना चाहते हैं, ताकि यह अगली पीढ़ी को प्रेरित करे।'] };
var NET_TITLE = { leader: ['Quality Leader', 'क्वालिटी लीडर', '🧭'], pioneer: ['Quality Pioneer', 'क्वालिटी पायनियर', '🌟'] };
var _net = { vm: null, vmAsked: false, inv: null, invAt: 0, lang: { champion: 'en', mentor: 'en' }, cl: 'en' };
function netE(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function netHi() { return typeof _appLang !== 'undefined' && _appLang === 'hi'; }
function netFirst(n) { return String(n || '').trim().split(/\s+/).filter(function (w) { return !/^(dr\.?|mr\.?|ms\.?|mrs\.?|prof\.?|shri|smt\.?)$/i.test(w); })[0] || ''; }
function netBase() { return (typeof NF_STAGE !== 'undefined' && NF_STAGE) ? location.origin + '/' : 'https://app.thehealsol.com/'; }
function netHost() { return netBase().replace(/^https?:\/\//, '').replace(/\/$/, ''); }
function netLink(role, via) { return netHost() + '/?join=' + role + '&via=' + via; }
function netOpen(url) { try { window.open(url, '_blank', 'noopener'); } catch (e) {} }
function netCopy(t, msg) { try { if (typeof nfCopyText === 'function') nfCopyText(t); else navigator.clipboard.writeText(t); } catch (e) {} if (msg && typeof showToast === 'function') showToast(msg, 'ok'); }

// ── vision and mission ──
function netVm() { var v = _net.vm || {}, D = NET_VM_DEF; return { vision: v.vision || D.vision, mission: v.mission || D.mission, vision_hi: v.vision_hi || (v.vision ? '' : D.vision_hi), mission_hi: v.mission_hi || (v.mission ? '' : D.mission_hi) }; }
function netLoadVm() { if (_net.vmAsked) return; _net.vmAsked = true;
  try { firebase.database().ref('shared/sc_network_vm').once('value').then(function (s) { _net.vm = s.val() || null; try { if (typeof _jn !== 'undefined' && /^(champ|mentor)$/.test(_jn.step) && document.getElementById('nf-l-join')) jnRender(); } catch (e) {} try { if (document.getElementById('net-pp')) nppPaint(); } catch (e) {} }, function () {}); } catch (e) {} }
function netWhyHTML(role, hi) {
  netLoadVm(); if (hi == null) hi = netHi(); var V = netVm(), a = NET_ASK[role] || NET_ASK.mentor;
  var vis = hi && V.vision_hi ? V.vision_hi : V.vision, mis = hi && V.mission_hi ? V.mission_hi : V.mission;
  return '<div class="net-why"><b>' + netE(hi ? 'हम आपसे क्यों कह रहे हैं' : 'WHY WE ARE ASKING YOU') + '</b><span class="net-ask">' + netE(a[hi ? 1 : 0]) + '</span>'
    + '<span><b>' + netE(hi ? 'हमारा विज़न' : 'Our vision') + ':</b> ' + netE(vis) + '</span><span><b>' + netE(hi ? 'हमारा मिशन' : 'Our mission') + ':</b> ' + netE(mis) + '</span></div>';
}
async function netVmEdit() {
  var V = netVm(), v = await scDialog({ title: 'Our vision and mission', icon: '🧭', okLabel: 'Save', wide: true,
    message: 'Shown on the Quality Champion and Quality Mentor forms and on the private links for Quality Leaders and Pioneers. No promise of certification; say "based on the NQAS standards".',
    fields: [{ key: 'vision', label: 'Vision (English)', type: 'textarea', rows: 2, required: true, value: V.vision }, { key: 'vision_hi', label: 'Vision (हिंदी)', type: 'textarea', rows: 2, value: V.vision_hi },
      { key: 'mission', label: 'Mission (English)', type: 'textarea', rows: 2, required: true, value: V.mission }, { key: 'mission_hi', label: 'Mission (हिंदी)', type: 'textarea', rows: 2, value: V.mission_hi }],
    validate: function (x) { return ['vision', 'mission', 'vision_hi', 'mission_hi'].some(function (k) { return String(x[k] || '').length > 400; }) ? 'Keep each one under 400 letters.' : null; } });
  if (!v) return;
  var rec = { vision: String(v.vision).trim(), mission: String(v.mission).trim(), by: typeof nfrBy === 'function' ? nfrBy() : 'HealSol', at: new Date().toISOString() };
  if (String(v.vision_hi || '').trim()) rec.vision_hi = String(v.vision_hi).trim(); if (String(v.mission_hi || '').trim()) rec.mission_hi = String(v.mission_hi).trim();
  var ok = await fbSet('shared/sc_network_vm', rec); if (ok) _net.vm = rec; showToast(ok ? 'Vision and mission saved.' : 'Could not save.', ok ? 'ok' : 'err'); netPanelPaint();
}

// ══ IN1 · Settings → Enrol & links → Invite to the network ══
function netInviteMsg(role, hi, via) {
  var me = netMeName(), link = netLink(role, via || 'wa');
  if (hi) return 'नमस्ते,\nHealSol Academy का लक्ष्य है कि हर सरकारी स्वास्थ्य केंद्र सुरक्षित, अच्छी गुणवत्ता की सेवा दे। हमें खुशी होगी अगर आप '
    + (role === 'mentor' ? 'क्वालिटी मेंटर के रूप में हमारे नेटवर्क से जुड़ें, और केंद्रों के एक समूह को' : 'क्वालिटी चैंपियन के रूप में हमारे नेटवर्क से जुड़ें, और आस-पास के केंद्रों को')
    + ' NQAS मानकों पर आधारित गुणवत्ता आकलन की तैयारी में मार्गदर्शन दें।\nजुड़ने के लिए अपनी जानकारी दें (' + (role === 'mentor' ? 3 : 2) + ' मिनट): ' + link + '\n— ' + (me ? me + ', ' : '') + 'HealSol Academy';
  return 'Namaste,\nHealSol Academy is working towards every public health facility giving safe, good-quality care. We would be glad to welcome you to our network as a '
    + (role === 'mentor' ? 'Quality Mentor, guiding a group of facilities' : 'Quality Champion, guiding nearby facilities') + ' to get ready for quality assessment, based on the NQAS standards.\nTo join, please share your details ('
    + (role === 'mentor' ? 3 : 2) + ' minutes): ' + link + '\n— ' + (me ? me + ', ' : '') + 'HealSol Academy';
}
function netMeName() {   // the HealSol admin's own name, for "— Meera K, HealSol Academy"
  if (_net.me != null) return _net.me; var k = ''; try { k = (typeof _nfAuth !== 'undefined' && _nfAuth && _nfAuth.email || '').split('@')[0]; } catch (e) {}
  if (k && !_net.meAsked) { _net.meAsked = true; fbGet('sc_healsol_admins/' + k + '/name').then(function (n) { _net.me = n || ''; if (document.getElementById('net-inv')) netPanelPaint(); }, function () { _net.me = ''; }); }
  return ''; }
function netStats(role) {
  var L = (typeof _nfBiz !== 'undefined' && _nfBiz.leads) || null; if (!L) return null; var from = new Date(Date.now() - 30 * 864e5).toISOString(), o = { n: 0, wa: 0, li: 0, qr: 0 };
  Object.keys(L).forEach(function (k) { var x = L[k] || {}; if (x.source !== role || String(x.submittedAt || '') < from) return; o.n++; if (o[x.net] != null) o[x.net]++; }); return o;
}
function netCardHTML(role) {
  var hi = _net.lang[role] === 'hi', S = netStats(role), C = role === 'mentor'
    ? ['For people who guide many facilities', 'Quality Mentor', 'NQAS assessors, quality consultants, DPM / DQAC, retired officials', '🧭']
    : ['For facility staff', 'Quality Champion', 'CHO, MO / MOIC, staff nurse, ANM… who will guide nearby facilities', '🤝'];
  return '<div class="net-card"><div class="net-ch"><span class="net-em">' + C[3] + '</span><div><small>' + netE(C[0]) + '</small><b>' + netE(C[1]) + '</b><span>' + netE(C[2]) + '</span></div>'
    + '<div class="net-seg" role="group" aria-label="Message language"><button type="button" class="' + (hi ? 'on' : '') + '" onclick="_net.lang.' + role + '=\'hi\';netPanelPaint()">Hindi</button><button type="button" class="' + (hi ? '' : 'on') + '" onclick="_net.lang.' + role + '=\'en\';netPanelPaint()">English</button></div></div>'
    + '<textarea class="net-msg" id="net-msg-' + role + '" rows="9" aria-label="Invitation message">' + netE(netInviteMsg(role, hi, 'wa')) + '</textarea>'
    + '<div class="net-btns"><button type="button" class="net-b wa" onclick="netSend(\'' + role + '\',\'wa\')"><i class="ti ti-brand-whatsapp"></i>WhatsApp</button>'
    + '<button type="button" class="net-b li" onclick="netSend(\'' + role + '\',\'li\')"><i class="ti ti-brand-linkedin"></i>LinkedIn</button>'
    + '<button type="button" class="net-b" onclick="netSend(\'' + role + '\',\'copy\')"><i class="ti ti-copy"></i>Copy message</button>'
    + '<button type="button" class="net-b g" onclick="netQr(\'' + role + '\')"><i class="ti ti-qrcode"></i>QR</button></div>'
    + '<div class="net-st"><i class="ti ti-link"></i><span>' + (S ? 'Last 30 days: <b>' + S.n + '</b> shared their details' + (S.n ? ' (WhatsApp ' + S.wa + ' · LinkedIn ' + S.li + ' · QR ' + S.qr + ')' : '') : 'Counts load with Business → Enquiries.') + '</span>'
    + '<button type="button" class="net-b g sm" onclick="nfEqOpenList(\'' + role + '\')">See who joined</button></div></div>';
}
function netPanelHTML() {
  var V = netVm();
  return '<div class="nfo-card net-panel"><div class="net-ph"><b>Invite to the network</b><small>Send the invitation on WhatsApp or LinkedIn. They share their details; you choose who to welcome in Enquiries. Quality Leader and Quality Pioneer are given, not asked for: invite those people personally from Recognition.</small></div>'
    + '<div class="net-cards">' + netCardHTML('champion') + netCardHTML('mentor') + '</div>'
    + '<div class="net-vm"><div><b>Our vision and mission</b> <small>· shown on the invitation forms and private links · HealSol edits it here</small><p><b>Vision:</b> ' + netE(V.vision) + '</p><p><b>Mission:</b> ' + netE(V.mission) + '</p></div>'
    + '<button type="button" class="net-b g sm" onclick="netVmEdit()"><i class="ti ti-pencil"></i>Edit</button></div>'
    + '<div class="net-notes"><p><b>WhatsApp</b> opens with the message ready; you pick the person or group. Each link carries where it was sent, so Enquiries shows where each person came from.</p>'
    + '<p><b>LinkedIn</b> does not let an app fill in the post text. The button copies the message and opens LinkedIn with the link; you paste and post.</p>'
    + '<p><b>QR</b> for a meeting or training: the same link, printed on an A5 card. The message never carries your phone number.</p></div></div>';
}
function netPanelPaint() {
  if (typeof appMode === 'undefined' || appMode !== 'sc-admin') return; var main = document.querySelector('#admin-app .admin-main'); if (!main) return;
  var el = document.getElementById('net-inv'); if (!el) { el = document.createElement('div'); el.id = 'net-inv'; el.dataset.nfv = 'setup'; el.dataset.hsg = 'enrol'; main.appendChild(el); }
  if (!_net.vmAsked) { _net.vmAsked = true; fbGet('shared/sc_network_vm').then(function (v) { _net.vm = v || null; netPanelPaint(); }, function () {}); }
  if (typeof _nfBiz !== 'undefined' && !_nfBiz.leads && typeof nfBizLoad === 'function' && !_net.bizAsked) { _net.bizAsked = true; nfBizLoad().then(function () { netPanelPaint(); }, function () {}); }
  el.innerHTML = netPanelHTML();
}
function netSend(role, how) {
  var hi = _net.lang[role] === 'hi', ta = document.getElementById('net-msg-' + role), t = ta ? ta.value : netInviteMsg(role, hi, 'wa');
  if (how === 'wa') { netOpen('https://wa.me/?text=' + encodeURIComponent(t)); return; }
  if (how === 'copy') { netCopy(t, 'Message copied.'); return; }
  if (how === 'li') { var t2 = t.split(netLink(role, 'wa')).join(netLink(role, 'li')); netCopy(t2, 'Message copied — paste it in your LinkedIn post.'); netOpen('https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent('https://' + netLink(role, 'li'))); }
}
function netQr(role) {
  var url = 'https://' + netLink(role, 'qr'), img = typeof shaQrUrl === 'function' ? shaQrUrl(url, 8) : '', T = role === 'mentor' ? 'Quality Mentor' : 'Quality Champion';
  var ov = document.createElement('div'); ov.className = 'net-ov'; ov.id = 'net-ov'; ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
  ov.innerHTML = '<div class="net-dlg sm" role="dialog" aria-modal="true" aria-label="QR code"><div class="net-dh"><b>Join as a ' + T + '</b><button type="button" class="net-x" aria-label="Close" onclick="document.getElementById(\'net-ov\').remove()"><i class="ti ti-x"></i></button></div>'
    + (img ? '<img class="net-qr" src="' + img + '" alt="QR code to the ' + T + ' form">' : '<p>QR not available.</p>') + '<small class="net-mute">' + netE(netLink(role, 'qr')) + '</small>'
    + '<div class="net-btns"><button type="button" class="net-b p" onclick="netQrPrint(\'' + role + '\')"><i class="ti ti-printer"></i>Print A5 card</button><button type="button" class="net-b" onclick="netCopy(\'' + url + '\',\'Link copied.\')"><i class="ti ti-link"></i>Copy link</button></div></div>';
  document.body.appendChild(ov);
}
function netQrPrint(role) {
  var url = 'https://' + netLink(role, 'qr'), img = typeof shaQrUrl === 'function' ? shaQrUrl(url, 12) : '', T = role === 'mentor' ? 'Quality Mentor' : 'Quality Champion', V = netVm(); if (!img) return;
  var w = null; try { w = window.open('', '_blank'); } catch (e) {} if (!w) return;
  w.document.open(); w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Join as a ' + T + '</title><style>@page{size:A5;margin:14mm}body{font-family:Poppins,Arial,sans-serif;color:#10302B;text-align:center;margin:0}h1{font-size:24px;margin:4mm 0 2mm}p{font-size:13px;line-height:1.5;margin:2mm 0}img{width:75mm;height:75mm;margin:5mm auto;display:block}.f{margin-top:8mm;font-size:12px;color:#55665F}</style></head><body>'
    + '<h1>Join our network as a ' + T + '</h1><p>' + netE(NET_ASK[role][0]) + '</p><img src="' + img + '" alt="QR"><p>Scan with your phone camera · ' + netE(netLink(role, 'qr')) + '</p><p><b>Our vision:</b> ' + netE(V.vision) + '</p><div class="f">HealSol Academy</div></body></html>');
  w.document.close(); setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 400);
}

// ══ IN3 · Enquiries → Quality Mentor → Welcome & create login ══
function netSlug(n) { var w = String(n || '').toLowerCase().replace(/\b(dr|mr|ms|mrs|prof|shri|smt)\.?\s+/g, '').replace(/[^a-z0-9 ]/g, ' ').trim().split(/\s+/).filter(Boolean); return (w.slice(0, 2).join('-') || 'mentor').slice(0, 30); }
async function netMentorWelcome(id) {
  var x = ((typeof _nfBiz !== 'undefined' && _nfBiz.leads) || {})[id]; if (!x) return; var m = x.mentor || {}, F = scMasterFacilities || {}, S = _scSupervisors || {};
  var dist = (x.districts || String(x.district || '').split(',')).map(function (d) { return String(d).trim().toLowerCase(); }).filter(Boolean), types = m.types || [];
  var facs = Object.keys(F).filter(function (c) { var f = F[c]; return f && !f.migratedTo && !f.isDemo && dist.indexOf(String(f.district || '').toLowerCase()) >= 0 && (!types.length || types.indexOf(typeof nfTypeOf === 'function' ? nfTypeOf(f) : (f.type || 'sc')) >= 0); });
  var key = netSlug(x.contactName), k = key, i = 2; while (S[k]) k = key + '-' + (i++);
  _net.prefill = { id: k, name: x.contactName || '', facilities: facs, lead: id };
  var before = Object.keys(S), cur = scDialog;
  scDialog = function (opt) { return cur.call(this, netPrefillOpt(opt)); };   // only while this form is open
  try { await scEditSupervisor(); } finally { scDialog = cur; _net.prefill = null; }
  var added = Object.keys(_scSupervisors || {}).filter(function (z) { return before.indexOf(z) < 0; })[0];
  if (!added) return;
  var nx = Object.assign({}, x, { status: 'approved', mentorId: added, welcomedAt: new Date().toISOString() }); delete nx._k;
  var ok = await fbSet('shared/sc_leads/' + id, JSON.parse(JSON.stringify(nx))); if (ok) _nfBiz.leads[id] = nx;
  try { await fbSet('sc_supervisors/' + added + '/fromLead', id); } catch (e) {}
  if (typeof nfEqPaint === 'function') nfEqPaint();
}
function netPrefillOpt(opt) {   // the Add supervisor form, filled in from what the Mentor shared
  var P = _net.prefill; if (!(P && opt && /^Add supervisor$/.test(opt.title || '') && Array.isArray(opt.fields))) return opt;
  return Object.assign({}, opt, { title: 'Create Quality Mentor login', message: 'Filled in from what they shared (Enquiries → Quality Mentors). The facilities are those in their districts and facility types — change them as you agree with the Mentor, or save with none and add them later.',
    okLabel: 'Create login', fields: opt.fields.map(function (f) { if (!f) return f; if (f.key === 'id') return Object.assign({}, f, { value: P.id }); if (f.key === 'name') return Object.assign({}, f, { value: P.name }); if (f.key === 'facilities') return Object.assign({}, f, { value: P.facilities }); return f; }) });
}

// ══ IN4 · Recognition → a personal invite for someone without a login ══
function netTok() { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = new Uint8Array(10), s = ''; try { crypto.getRandomValues(b); } catch (e) { for (var i = 0; i < 10; i++) b[i] = Math.floor(Math.random() * 256); }
  for (var j = 0; j < 10; j++) { s += A[b[j] % A.length]; if (j === 4) s += '-'; } return s; }
function netInvLink(t) { return netHost() + '/?p=' + t; }
function netInvMsg(T, name, t, hi) {
  var me = netMeName(), first = String(name || '').trim();
  if (hi) return 'नमस्ते ' + first + ' जी,\nHealSol Academy गुणवत्तापूर्ण देखभाल में आपके योगदान को Qi FAST पर ' + NET_TITLE[T][1] + ' के सम्मान से पहचानना चाहती है।\nकृपया बताएँ कि आपका नाम कैसे दिखे, और क्या हम इसे दिखा सकते हैं (2 मिनट):\n' + netInvLink(t) + '\nयह लिंक केवल आपके लिए है और 30 दिन चलेगा।\n— ' + (me ? me + ', ' : '') + 'HealSol Academy';
  return 'Namaste ' + first + ' ji,\nHealSol Academy would like to recognise your contribution to quality of care with the ' + NET_TITLE[T][0] + ' title on Qi FAST.\nPlease confirm how your name should appear, and whether we may show it (2 minutes):\n' + netInvLink(t) + '\nThis link is only for you and works for 30 days.\n— ' + (me ? me + ', ' : '') + 'HealSol Academy';
}
async function netInvLoad(force) { if (!force && _net.inv && Date.now() - _net.invAt < 60000) return; try { _net.inv = (await fbGet('sc_title_invites')) || {}; _net.invAt = Date.now(); } catch (e) { _net.inv = _net.inv || {}; } }
function netInvDays(x) { return x.exp ? Math.ceil((Date.parse(x.exp) - Date.now()) / 864e5) : 30; }
function netInvRowsHTML(T) {
  var I = _net.inv || {}, L = Object.keys(I).filter(function (k) { var x = I[k]; return x && x.kind === T && x.status !== 'cancelled'; }).sort(function (a, b) { return String(I[b].at || '').localeCompare(String(I[a].at || '')); });
  if (!L.length) return '';
  return '<div class="net-inv"><div class="net-ik">Personal invites</div><table class="net-it"><thead><tr><th>Person</th><th>Status</th><th></th></tr></thead><tbody>' + L.map(function (k) {
    var x = I[k], g = x.got || {}, d = netInvDays(x), st, act;
    if (x.status === 'given') { st = '<span class="net-pill b">Title given' + (x.givenAt ? ' · ' + netE(scFmtDate(String(x.givenAt).slice(0, 10))) : '') + '</span>'; act = x.hon ? '<button type="button" class="net-b g sm" onclick="netCongrats(\'' + T + '\',\'hon:' + netE(x.hon) + '\')"><i class="ti ti-brand-whatsapp"></i>Congratulate</button>' : ''; }
    else if (x.status === 'received') { st = '<span class="net-pill g"><i class="ti ti-check"></i>Details received</span><small>' + (g.consent ? 'Agreed to be shown' : '') + '</small>'; act = '<button type="button" class="net-b p sm" onclick="netInvCheck(\'' + k + '\')">Check &amp; give title</button>'; }
    else if (d <= 0) { st = '<span class="net-pill n">Link expired</span>'; act = '<button type="button" class="net-b g sm" onclick="netInvResend(\'' + k + '\',1)">Send a new link</button> <button type="button" class="net-b g sm" onclick="netInvCancel(\'' + k + '\')">Cancel</button>'; }
    else { st = '<span class="net-pill a"><i class="ti ti-clock"></i>Waiting · ' + d + ' day' + (d === 1 ? '' : 's') + ' left</span>'; act = '<button type="button" class="net-b g sm" onclick="netInvResend(\'' + k + '\')">Resend</button> <button type="button" class="net-b g sm" onclick="netInvCancel(\'' + k + '\')">Cancel</button>'; }
    return '<tr><td><b>' + netE(g.name || x.name) + '</b><small>No login · invited ' + netE(scFmtDate(String(x.at || '').slice(0, 10))) + (x.by ? ' by ' + netE(x.by) : '') + '</small></td><td>' + st + '</td><td class="net-ia">' + act + '</td></tr>';
  }).join('') + '</tbody></table></div>';
}
function netInviteMode() { var r = document.querySelector('input[name=net-im]:checked'); return !r || r.value === 'invite'; }
function netInviteModePaint() {
  var inv = netInviteMode(), box = document.getElementById('nfr-pk-hon'); if (!box) return;
  box.querySelectorAll('.net-hide-inv').forEach(function (el) { el.style.display = inv ? 'none' : ''; });
  var m = document.getElementById('net-imw'); if (m) m.style.display = inv ? '' : 'none';
  var nl = box.querySelector('label'); if (nl && nl.firstChild && nl.firstChild.nodeType === 3) nl.firstChild.nodeValue = inv ? 'Name (as you know it)' : 'Full name';
  var sb = document.querySelector('#nfr-ov .nfr-fb button[type=submit]'); if (sb && _nfR.pk === 'hon') sb.textContent = inv ? 'Next: the invite' : 'Give title';
}
function netInjectInvite() {
  var box = document.getElementById('nfr-pk-hon'); if (!box || document.getElementById('net-im')) return;
  // the fields HealSol types only when there is no invite: designation, organisation, state, facilities
  [].slice.call(box.children).forEach(function (el, i) { if (i >= 2 && el.tagName !== 'LEGEND' && !(el.tagName === 'LABEL' && el.querySelector('#nfr-hn'))) el.classList.add('net-hide-inv'); });
  var hn = box.querySelector('#nfr-hn'), lab = hn && hn.closest('label');
  var w = document.createElement('div'); w.id = 'net-im'; w.className = 'net-im';
  w.innerHTML = '<label class="on"><input type="radio" name="net-im" value="invite" checked onchange="netInviteModePaint()"> <b>Send them a personal invite</b><small>They confirm their name, designation and photo, and agree to be shown. Recommended.</small></label>'
    + '<label><input type="radio" name="net-im" value="type" onchange="netInviteModePaint()"> <b>I\'ll type their details myself</b><small>As before.</small></label>';
  box.insertBefore(w, box.children[1] || null);
  var mw = document.createElement('label'); mw.id = 'net-imw'; mw.innerHTML = 'Their mobile <small>(for WhatsApp; never shown anywhere)</small><input id="net-imob" type="tel" inputmode="numeric" maxlength="14" placeholder="10-digit mobile">';
  if (lab && lab.nextSibling) box.insertBefore(mw, lab.nextSibling); else box.appendChild(mw);
  w.addEventListener('change', function () { w.querySelectorAll('label').forEach(function (l) { l.classList.toggle('on', !!l.querySelector('input:checked')); }); });
  netInviteModePaint();
}
async function netInviteSave(T) {
  var D = NF_TITLE[T], err = document.getElementById('nfr-err'), g = function (i) { var e = document.getElementById(i); return e ? String(e.value || '').trim() : ''; };
  var name = g('nfr-hn'), mob = g('net-imob').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  if (name.length < 3) { err.textContent = 'Enter the person\'s name.'; return; }
  if (!/^[6-9]\d{9}$/.test(mob)) { err.textContent = 'Enter their 10-digit mobile, to send the invite on WhatsApp.'; return; }
  var p = {};
  if (D.cit) { p.citation = g('nfr-pc').replace(/\s+/g, ' '); p.year = g('nfr-py'); p.show = !!(document.getElementById('nfr-pshow') || {}).checked; if (p.citation.length < 10) { err.textContent = 'Write a short citation (why this person is a ' + D.en + ').'; return; } }
  else { p.note = g('nfr-pn').replace(/\s+/g, ' '); if (p.note.length < 10) { err.textContent = 'Write what HealSol looked at (their active contribution).'; return; } }
  if (!(document.getElementById('nfr-pok') || {}).checked) { err.textContent = 'Confirm that the person meets the ' + D.en + ' criteria.'; return; }
  var fs = {}; document.querySelectorAll('#nfr-hfac input:checked').forEach(function (i) { fs[i.value] = true; });
  var t = netTok(), now = new Date(), rec = { kind: T, name: name, mob: mob, p: p, facilities: Object.keys(fs).length ? fs : null, st: g('nfr-hst') || null, by: nfrBy(), at: now.toISOString(), exp: new Date(now.getTime() + 30 * 864e5).toISOString(), status: 'sent' };
  var ok = await fbSet('sc_title_invites/' + t, JSON.parse(JSON.stringify(rec))); if (!ok) { err.textContent = 'Could not save the invite.'; return; }
  _net.inv = _net.inv || {}; _net.inv[t] = rec; nfrClose(); nfrRender(); netInvShare(t);
}
function netInvShare(t, fresh) {
  var x = (_net.inv || {})[t]; if (!x) return; var T = x.kind, hi = _net.ilang === 'hi', msg = netInvMsg(T, x.name, t, hi);
  var ov = document.createElement('div'); ov.className = 'net-ov'; ov.id = 'net-ov'; ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
  ov.innerHTML = '<div class="net-dlg" role="dialog" aria-modal="true" aria-label="Personal invite"><div class="net-dh"><span class="net-em">' + NET_TITLE[T][2] + '</span><b>' + (fresh ? 'A new link for ' : 'Personal invite for ') + netE(x.name) + '</b><button type="button" class="net-x" aria-label="Close" onclick="document.getElementById(\'net-ov\').remove()"><i class="ti ti-x"></i></button></div>'
    + '<div class="net-seg"><button type="button" class="' + (hi ? 'on' : '') + '" onclick="_net.ilang=\'hi\';document.getElementById(\'net-ov\').remove();netInvShare(\'' + t + '\')">Hindi</button><button type="button" class="' + (hi ? '' : 'on') + '" onclick="_net.ilang=\'en\';document.getElementById(\'net-ov\').remove();netInvShare(\'' + t + '\')">English</button></div>'
    + '<textarea class="net-msg" id="net-imsg" rows="8">' + netE(msg) + '</textarea>'
    + '<div class="net-btns"><button type="button" class="net-b wa" onclick="netOpen(\'https://wa.me/91' + netE(x.mob) + '?text=\'+encodeURIComponent(document.getElementById(\'net-imsg\').value))"><i class="ti ti-brand-whatsapp"></i>Send on WhatsApp</button>'
    + '<button type="button" class="net-b li" onclick="netCopy(document.getElementById(\'net-imsg\').value,\'Message copied — paste it in a LinkedIn message to them.\');netOpen(\'https://www.linkedin.com/messaging/\')"><i class="ti ti-brand-linkedin"></i>LinkedIn</button>'
    + '<button type="button" class="net-b" onclick="netCopy(document.getElementById(\'net-imsg\').value,\'Message copied.\')"><i class="ti ti-copy"></i>Copy</button></div>'
    + '<p class="net-mute">The title is <b>not shown anywhere</b> until they confirm their details and you press "Check &amp; give title" in the Personal invites list.</p></div>';
  document.body.appendChild(ov);
}
async function netInvResend(t, fresh) {
  var x = (_net.inv || {})[t]; if (!x) return;
  if (fresh) { var exp = new Date(Date.now() + 30 * 864e5).toISOString(); if (!(await fbSet('sc_title_invites/' + t + '/exp', exp))) { showToast('Could not save.', 'err'); return; } x.exp = exp; nfrRender(); }
  netInvShare(t, fresh);
}
async function netInvCancel(t) {
  var x = (_net.inv || {})[t]; if (!x) return;
  if (!(await showConfirm('Cancel the invite for ' + (x.name || '') + '? Their link stops working.', '✋', 'Cancel invite', 'Cancel invite', 'var(--red)'))) return;
  if (await fbSet('sc_title_invites/' + t + '/status', 'cancelled')) { x.status = 'cancelled'; showToast('Invite cancelled.', 'ok'); nfrRender(); } else showToast('Could not save.', 'err');
}
function netInvCheck(t) {
  var x = (_net.inv || {})[t]; if (!x || !x.got) return; var g = x.got, T = x.kind, D = NF_TITLE[T], p = x.p || {};
  var row = function (l, v) { return v ? '<tr><td>' + l + '</td><td>' + v + '</td></tr>' : ''; };
  var ov = document.createElement('div'); ov.className = 'net-ov'; ov.id = 'net-ov'; ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
  ov.innerHTML = '<div class="net-dlg" role="dialog" aria-modal="true" aria-label="Check details"><div class="net-dh"><span class="net-em">' + D.ic + '</span><b>Check &amp; give ' + netE(D.en) + ' title</b><button type="button" class="net-x" aria-label="Close" onclick="document.getElementById(\'net-ov\').remove()"><i class="ti ti-x"></i></button></div>'
    + '<div class="net-chk">' + (g.photo ? '<img src="' + g.photo + '" alt="Photo sent by ' + netE(g.name) + '">' : '') + '<table>'
    + row('Name', '<b>' + netE(g.name) + '</b>') + row('Designation', netE(g.designation)) + row('Organisation', netE(g.org)) + row('State', netE(g.state)) + row('About their work', netE(g.about))
    + row('LinkedIn', g.linkedin ? '<a href="' + netE(g.linkedin) + '" target="_blank" rel="noopener">' + netE(g.linkedin) + '</a>' : '') + row('Shown publicly', g.consent ? '✓ They agreed (' + netE(scFmtDate(String(g.at || '').slice(0, 10))) + ')' : '')
    + row(D.cit ? 'Your citation' : 'Your note', netE(p.citation || p.note)) + '</table></div>'
    + '<p class="net-mute">Their mobile stays with HealSol only. Their photo is kept with their record.</p><div class="nfr-err" id="net-err"></div>'
    + '<div class="net-btns end"><button type="button" class="net-b g" onclick="document.getElementById(\'net-ov\').remove()">Not now</button><button type="button" class="net-b p" id="net-give" onclick="netInvGive(\'' + t + '\')">Give ' + netE(D.en) + ' title</button></div></div>';
  document.body.appendChild(ov);
}
async function netInvGive(t) {
  var x = (_net.inv || {})[t]; if (!x || !x.got) return; var g = x.got, T = x.kind, D = NF_TITLE[T], b = document.getElementById('net-give'); if (b) b.disabled = true;
  var by = nfrBy(), now = new Date().toISOString(), id = 'H' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), st = (typeof nfrStateCode === 'function' && nfrStateCode(g.state)) || x.st || null;
  var p = Object.assign({}, x.p || {}, { by: by, at: now }), rec = { name: g.name, designation: g.designation, org: g.org || null, st: st, state: st ? nfrStateName(st) : (g.state || null), facilities: x.facilities || null,
    about: g.about || null, linkedin: g.linkedin || null, photo: g.photo || null, consentAt: g.at || now, invite: t, addedBy: by, at: now };
  rec[D.field] = p;
  var ok = await fbSet('sc_pioneers/' + id, JSON.parse(JSON.stringify(rec)));
  if (!ok) { var e = document.getElementById('net-err'); if (e) e.textContent = 'Could not save.'; if (b) b.disabled = false; return; }
  var lk = 'P' + Date.now().toString(36), le = { act: 'given', by: by, at: now }; if (D.cit) { le.year = p.year; le.citation = p.citation; } else le.note = p.note;
  await fbSet('sc_pioneers/' + id + '/' + D.log + '/' + lk, le); rec[D.log] = {}; rec[D.log][lk] = le;
  await fbSet('sc_title_invites/' + t + '/status', 'given'); await fbSet('sc_title_invites/' + t + '/hon', id); await fbSet('sc_title_invites/' + t + '/givenAt', now);
  x.status = 'given'; x.hon = id; x.givenAt = now; _nfR.hon = _nfR.hon || {}; _nfR.hon[id] = rec;
  var o = document.getElementById('net-ov'); if (o) o.remove(); nfrRender(); showToast(g.name + ' is now a ' + D.en + '.', 'ok'); netCongrats(T, 'hon:' + id);
}

// ══ IN6 · Send congratulations ══
async function netCongrats(T, ref) {
  var u = (typeof nfrPioRec === 'function' && nfrPioRec(ref)) || {}, name = u.name || '', D = NF_TITLE[T], mob = '', url = '';
  if (ref.slice(0, 4) === 'hon:') { var I = _net.inv || {}; Object.keys(I).forEach(function (k) { if (I[k] && I[k].hon === ref.slice(4)) mob = I[k].mob || ''; }); }
  else { var s = (_scSupervisors || {})[ref.slice(4)] || {}; mob = (typeof nfMobile === 'function' ? nfMobile(s.mobile || '') : '') || ''; }
  try { var r = await fbGet('sc_impact/' + nfrPioKey(ref)); if (r && r.publicId) { await nfImpCfg(); url = nfImpVerifyUrl(r); } } catch (e) {}
  _net.cg = { T: T, ref: ref, name: name, mob: mob, url: url }; netCongratsPaint();
}
function netCongratsMsg(hi) {
  var C = _net.cg, T = C.T, link = C.url ? C.url.replace(/^https?:\/\//, '') : '';
  if (hi) return 'हार्दिक बधाई ' + C.name + '!\nगुणवत्तापूर्ण देखभाल में आपके योगदान के लिए HealSol Academy ने आपको Qi FAST पर ' + NET_TITLE[T][1] + ' के रूप में सम्मानित किया है।' + (link ? '\nअपना सम्मान देखें: ' + link : '') + '\n— HealSol Academy';
  return 'Congratulations ' + C.name + '!\nHealSol Academy has recognised you as a ' + NET_TITLE[T][0] + ' on Qi FAST, for your contribution to quality of care.' + (link ? '\nSee your recognition: ' + link : '') + '\n— HealSol Academy';
}
function netCongratsPost() { var C = _net.cg; return 'HealSol Academy congratulates ' + C.name + ', our new ' + NET_TITLE[C.T][0] + ', for their contribution to quality of care in public health facilities. 👏' + (C.url ? '\n' + C.url : '') + '\n#QualityOfCare #PublicHealth #QiFAST'; }
function netCongratsPaint() {
  var C = _net.cg; if (!C) return; var hi = _net.cl === 'hi', D = NF_TITLE[C.T], old = document.getElementById('net-ov'); if (old) old.remove();
  var ov = document.createElement('div'); ov.className = 'net-ov'; ov.id = 'net-ov'; ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
  ov.innerHTML = '<div class="net-dlg" role="dialog" aria-modal="true" aria-label="Send congratulations"><div class="net-dh"><span class="net-pill g"><i class="ti ti-check"></i>Title given</span><b>Send congratulations</b><button type="button" class="net-x" aria-label="Close" onclick="document.getElementById(\'net-ov\').remove()"><i class="ti ti-x"></i></button></div>'
    + '<div class="net-seg"><button type="button" class="' + (hi ? 'on' : '') + '" onclick="_net.cl=\'hi\';netCongratsPaint()">Hindi</button><button type="button" class="' + (hi ? '' : 'on') + '" onclick="_net.cl=\'en\';netCongratsPaint()">English</button></div>'
    + '<textarea class="net-msg" id="net-cmsg" rows="6">' + netE(netCongratsMsg(hi)) + '</textarea>'
    + (C.url ? '<p class="net-mute"><i class="ti ti-eye"></i> Their Verify page: <a href="' + netE(C.url) + '" target="_blank" rel="noopener">' + netE(C.url.replace(/^https?:\/\//, '')) + '</a></p>'
      : '<p class="net-warn">Their card and Verify page are made at the next update. <button type="button" class="net-b g sm" id="net-cupd" onclick="netCongratsUpdate()"><i class="ti ti-refresh"></i>Update cards now</button> then the link is added here.</p>')
    + '<div class="net-btns"><button type="button" class="net-b wa" onclick="netOpen(\'https://wa.me/' + (C.mob ? '91' + netE(C.mob) : '') + '?text=\'+encodeURIComponent(document.getElementById(\'net-cmsg\').value))"><i class="ti ti-brand-whatsapp"></i>' + (C.mob ? 'Send to them on WhatsApp' : 'WhatsApp') + '</button>'
    + '<button type="button" class="net-b li" onclick="netCopy(netCongratsPost(),\'Post copied — paste it on LinkedIn and tag them.\');netOpen(\'https://www.linkedin.com/sharing/share-offsite/?url=\'+encodeURIComponent(_net.cg.url||\'' + netBase() + '\'))"><i class="ti ti-brand-linkedin"></i>Post on LinkedIn</button>'
    + '<button type="button" class="net-b" onclick="netCopy(document.getElementById(\'net-cmsg\').value,\'Message copied.\')"><i class="ti ti-copy"></i>Copy</button></div>'
    + '<p class="net-mute">LinkedIn: the button copies a post ("HealSol Academy congratulates ' + netE(C.name) + '…") and opens LinkedIn with their Verify page; you paste and tag them.</p></div>';
  document.body.appendChild(ov);
}
async function netCongratsUpdate() { var b = document.getElementById('net-cupd'); if (b) { b.disabled = true; b.innerHTML = '<i class="ti ti-loader"></i>Updating… about a minute'; }
  try { await nfCall('refreshSummary', { all: true }); } catch (e) { showToast(e.message || 'Could not update.', 'err'); }
  var C = _net.cg; if (C) await netCongrats(C.T, C.ref); }

// ══ hooks into Recognition and Settings ══
(function () {
  if (typeof nfrTitleHTML === 'function') { var oH = nfrTitleHTML; nfrTitleHTML = function (T) { var h = oH.apply(this, arguments);
    try { var inv = netInvRowsHTML(T), k = '<div class="nfr-crit">'; if (inv) { var i = h.indexOf(k); h = i > 0 ? h.slice(0, i) + inv + h.slice(i) : h + inv; }
      h = h.replace(/<button type="button" class="nfr-btn ghost sm" onclick="nfrPioCard\('([^']+)'\)">/g, function (m, r) { return '<button type="button" class="nfr-btn ghost sm" onclick="netCongrats(\'' + T + '\',\'' + r + '\')"><i class="ti ti-brand-whatsapp"></i> Congratulate</button>' + m; }); } catch (e) {}
    return h; }; }
  if (typeof nfrRender === 'function') { var oR = nfrRender; nfrRender = async function (load) { if (typeof appMode !== 'undefined' && appMode === 'sc-admin') { netMeName(); if (!_net.inv || load) await netInvLoad(!!load); } return oR.apply(this, arguments); }; }
  if (typeof nfrTitleForm === 'function') { var oF = nfrTitleForm; nfrTitleForm = function (T, ref) { var r = oF.apply(this, arguments); if (!ref) { try { netInjectInvite(); } catch (e) {} } return r; }; }
  if (typeof nfrPioKind === 'function') { var oK = nfrPioKind; nfrPioKind = function (k) { var r = oK.apply(this, arguments); try { var sb = document.querySelector('#nfr-ov .nfr-fb button[type=submit]'); if (sb && k === 'sup') sb.textContent = 'Give title'; else if (k === 'hon') netInviteModePaint(); } catch (e) {} return r; }; }
  if (typeof nfrTitleSave === 'function') { var oS = nfrTitleSave; nfrTitleSave = async function (T, editRef) {
    if (!editRef && NF_TITLE[T] && NF_TITLE[T].hon && _nfR.pk === 'hon' && document.getElementById('net-im') && netInviteMode()) return netInviteSave(T);
    var before = nfrTitleList(T); var r = await oS.apply(this, arguments);
    try { if (!editRef) { var nw = nfrTitleList(T).filter(function (x) { return before.indexOf(x) < 0; })[0]; if (nw) netCongrats(T, nw); } } catch (e) {}
    return r; }; }
  if (typeof hsEnsureTabs === 'function') { var oE = hsEnsureTabs; hsEnsureTabs = function () { var r = oE.apply(this, arguments); try { netPanelPaint(); if (typeof hsTagSetup === 'function') hsTagSetup(); } catch (e) {} return r; }; }
  if (typeof hsSetupGroup === 'function') { var oG = hsSetupGroup; hsSetupGroup = function (el) { return el && el.id === 'net-inv' ? 'enrol' : oG.apply(this, arguments); }; }
})();

// ══ IN5 · the private page (?p=TOKEN), before any login ══
var _npp = { t: '', d: null, hi: false, f: { name: '', designation: '', org: '', state: '', about: '', linkedin: '', photo: '', consent: false }, err: '', busy: false, done: false };
function nppT(en, hi) { return _npp.hi ? hi : en; }
function nppPaint() {
  var el = document.getElementById('net-pp'); if (!el) return; var D = _npp.d, F = _npp.f;
  if (!D) { el.innerHTML = '<div class="npp-card"><div class="npp-top"><b>Qi FAST</b><span>HealSol Academy</span></div><div class="npp-body">' + (_npp.err ? '<p class="npp-err" role="alert">' + netE(_npp.err) + '</p><a class="npp-btn" href="' + netBase() + '">' + nppT('Open Qi FAST', 'Qi FAST खोलें') + '</a>' : '<p>' + nppT('Opening your invite…', 'आपका निमंत्रण खुल रहा है…') + '</p>') + '</div></div>'; return; }
  var T = NET_TITLE[D.kind] || NET_TITLE.leader, hi = _npp.hi;
  if (_npp.done) { el.innerHTML = '<div class="npp-card"><div class="npp-top"><b>Qi FAST</b><span>HealSol Academy</span></div><div class="npp-body npp-done"><span class="npp-ok"><i class="ti ti-check"></i></span><h1>' + nppT('Thank you', 'धन्यवाद') + '</h1><p>'
    + nppT('HealSol Academy has your details. We will let you know on WhatsApp when your ' + T[0] + ' title is given.', 'HealSol Academy को आपकी जानकारी मिल गई है। आपका ' + T[1] + ' सम्मान दिए जाने पर हम आपको WhatsApp पर बताएँगे।') + '</p></div></div>'; return; }
  var states = (typeof NF_STATE_LIST !== 'undefined' ? NF_STATE_LIST : [['Uttar Pradesh', 'UP']]).map(function (s) { return '<option' + (F.state === s[0] ? ' selected' : '') + '>' + netE(s[0]) + '</option>'; }).join('');
  var inp = function (id, k, lab, ex) { return '<label for="' + id + '">' + netE(lab) + '</label><input id="' + id + '" value="' + netE(F[k]) + '" oninput="_npp.f.' + k + '=this.value"' + (ex || '') + '>'; };
  el.innerHTML = '<div class="npp-card"><div class="npp-top"><div class="npp-tr"><b>Qi FAST</b><span>HealSol Academy</span><div class="npp-lang"><button type="button" class="' + (hi ? '' : 'on') + '" onclick="_npp.hi=false;nppPaint()">EN</button><button type="button" class="' + (hi ? 'on' : '') + '" onclick="_npp.hi=true;nppPaint()">हि</button></div></div>'
    + '<div class="npp-hd"><span class="npp-em">' + T[2] + '</span><div><small>' + netE(hi ? T[1] : T[0].toUpperCase()) + '</small><h1>' + nppT('Namaste ', 'नमस्ते ') + netE(D.name) + '</h1></div></div>'
    + '<p>' + nppT('HealSol Academy would like to recognise your contribution to quality of care. Please check how your details should appear.', 'HealSol Academy गुणवत्तापूर्ण देखभाल में आपके योगदान को सम्मानित करना चाहती है। कृपया देखें कि आपकी जानकारी कैसे दिखे।') + '</p></div>'
    + '<div class="npp-body">' + netWhyHTML(D.kind, hi)
    + inp('npp-n', 'name', nppT('Name as it should appear *', 'नाम जैसा दिखना चाहिए *'), ' maxlength="80" autocomplete="name"')
    + inp('npp-d', 'designation', nppT('Designation *', 'पद *'), ' maxlength="80" placeholder="' + nppT('e.g. Former District Quality Consultant', 'जैसे पूर्व ज़िला क्वालिटी कंसल्टेंट') + '"')
    + '<div class="npp-2"><div>' + inp('npp-o', 'org', nppT('Organisation', 'संस्था'), ' maxlength="80"') + '</div><div><label for="npp-s">' + nppT('State *', 'राज्य *') + '</label><select id="npp-s" onchange="_npp.f.state=this.value"><option value="">' + nppT('Choose…', 'चुनें…') + '</option>' + states + '</select></div></div>'
    + '<label for="npp-a">' + nppT('About your work (2–3 lines, optional)', 'आपके काम के बारे में (2–3 पंक्तियाँ, वैकल्पिक)') + '</label><textarea id="npp-a" rows="3" maxlength="400" oninput="_npp.f.about=this.value">' + netE(F.about) + '</textarea>'
    + '<div class="npp-2"><div><label for="npp-p">' + nppT('Photo (optional)', 'फ़ोटो (वैकल्पिक)') + '</label><label class="npp-ph" for="npp-p">' + (F.photo ? '<img src="' + F.photo + '" alt="">' + nppT('Change', 'बदलें') : '<i class="ti ti-camera"></i>' + nppT('Add photo', 'फ़ोटो जोड़ें')) + '</label><input id="npp-p" type="file" accept="image/*" class="npp-file" onchange="nppPhoto(this)"></div>'
    + '<div>' + inp('npp-l', 'linkedin', nppT('LinkedIn (optional)', 'LinkedIn (वैकल्पिक)'), ' maxlength="160" placeholder="linkedin.com/in/…"') + '</div></div>'
    + '<label class="npp-ag"><input type="checkbox" id="npp-c"' + (F.consent ? ' checked' : '') + ' onchange="_npp.f.consent=this.checked"> <span>' + nppT('I agree that my name, title, photo and these details can be shown on the Qi FAST Verify page. My mobile number is never shown.', 'मैं सहमत हूँ कि मेरा नाम, सम्मान, फ़ोटो और यह जानकारी Qi FAST Verify पेज पर दिखाई जा सकती है। मेरा मोबाइल नंबर कभी नहीं दिखाया जाता।') + '</span></label>'
    + (_npp.err ? '<p class="npp-err" role="alert">' + netE(_npp.err) + '</p>' : '')
    + '<button type="button" class="npp-btn" id="npp-send" onclick="nppSend()"' + (_npp.busy ? ' disabled' : '') + '><i class="ti ti-send"></i>' + (_npp.busy ? nppT('Sending…', 'भेज रहे हैं…') : nppT('Send to HealSol Academy', 'HealSol Academy को भेजें')) + '</button>'
    + '<small class="npp-foot"><i class="ti ti-lock"></i>' + nppT('Only for you', 'केवल आपके लिए') + (D.daysLeft != null ? ' · ' + nppT('works for ' + D.daysLeft + ' more days', 'और ' + D.daysLeft + ' दिन चलेगा') : '') + ' · ' + nppT('not you? ignore it', 'आप नहीं? अनदेखा करें') + '</small></div></div>';
}
function nppPhoto(inp) {
  var f = inp.files && inp.files[0]; if (!f) return; var rd = new FileReader();
  rd.onload = function () { var im = new Image(); im.onload = function () { var s = Math.min(1, 480 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); var q = 0.82, u = c.toDataURL('image/jpeg', q); while (u.length > 280000 && q > 0.4) { q -= 0.1; u = c.toDataURL('image/jpeg', q); }
    _npp.f.photo = u; nppPaint(); }; im.src = rd.result; };
  rd.readAsDataURL(f);
}
async function nppSend() {
  var F = _npp.f, li = String(F.linkedin || '').trim();
  _npp.err = String(F.name || '').trim().length < 3 ? nppT('Please write your name as it should appear.', 'कृपया अपना नाम लिखें।') : !String(F.designation || '').trim() ? nppT('Please write your designation.', 'कृपया अपना पद लिखें।')
    : !F.state ? nppT('Please choose your state.', 'कृपया अपना राज्य चुनें।') : (li && !/^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/[A-Za-z0-9_\-\/%.]+$/i.test(li)) ? nppT('Please paste your LinkedIn profile address, or leave it empty.', 'कृपया अपनी LinkedIn प्रोफ़ाइल का पता लिखें, या खाली छोड़ें।')
    : !F.consent ? nppT('Please tick that we may show your name and title.', 'कृपया टिक करें कि हम आपका नाम और सम्मान दिखा सकते हैं।') : '';
  if (_npp.err) { nppPaint(); return; }
  _npp.busy = true; nppPaint();
  try { await nfCall('titleInviteSend', { t: _npp.t, name: String(F.name).trim(), designation: String(F.designation).trim(), org: String(F.org || '').trim(), state: F.state, about: String(F.about || '').trim(), linkedin: li, photo: F.photo || null, consent: true }); _npp.done = true; }
  catch (e) { _npp.err = (typeof nfErrText === 'function' ? nfErrText(e) : '') || e.message || nppT('Could not send. Please try again.', 'भेज नहीं सके। फिर से कोशिश करें।'); }
  _npp.busy = false; nppPaint();
}
(function () {
  var m = /[?&]p=([A-Za-z2-9]{5}-[A-Za-z2-9]{5})\b/.exec(location.search || ''); if (!m) return;
  _npp.t = m[1].toUpperCase(); try { _npp.hi = localStorage.getItem('nf_lang') === 'hi'; } catch (e) {}
  try { history.replaceState(null, '', location.pathname + '?p=' + _npp.t); } catch (e) {}
  var go = function () {
    if (!document.body) return setTimeout(go, 50);
    var el = document.getElementById('net-pp'); if (!el) { el = document.createElement('div'); el.id = 'net-pp'; el.className = 'npp'; document.body.appendChild(el); document.body.classList.add('npp-on'); } nppPaint();
    var k = 0, t = setInterval(function () { if (typeof nfCall !== 'function') { if (++k > 80) { clearInterval(t); _npp.err = 'Could not open the invite. Please try again.'; nppPaint(); } return; } clearInterval(t);
      nfCall('titleInviteGet', { t: _npp.t }).then(function (d) { _npp.d = d; _npp.f.name = d.name || ''; nppPaint(); }, function (e) { _npp.err = (e && e.message) || 'This link is not valid. Please ask HealSol Academy for a new one.'; nppPaint(); }); }, 150);
  };
  go();
})();
