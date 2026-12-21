// ══════════════════════════════════════════════════════════════
// TRAININGS WITH HEALSOL (11 Dec 2026, designs X1–X5, approved)
//  • HealSol Academy plans every online session (sc_live_sessions). A session may "count as" a checklist training
//    (cp|sid|j) or a topic made from Knowledge gaps (tp:<id>), with a master trainer as co-host.
//  • State / District / Block: "Ask for a session" (sc_train_req/{login}/{id}) and nominate a master trainer
//    (sc_master_trainers; the phone in sc_mt_phone, read by HealSol only). They may still organise a government
//    training in person (sc_gd decisions, kind train, with gov details) — staff and every level above and below see it.
//  • Gaps & decisions → Trainings: what is planned (where, when, for whom, who attended) and who still needs which training.
//  • HealSol → Programme: Training demand (suggested sessions ranked by staff waiting, with the requests) and Master trainers.
//  • Staff: My trainings · planned on Today; after a training, "Did you attend?" — yes marks the checklist training done.
// ══════════════════════════════════════════════════════════════
var _tr = { req: null, reqAt: 0, mts: null, ph: null, att: {}, attAt: {}, my: {}, ask: null, gov: null, dpg: 1, busy: 0 };
var TR_TOPICS = [
  ['vac', 'Vaccine handling, cold chain and AEFI', 'टीका प्रबंधन, कोल्ड चेन और AEFI', ['E-092:E-108', 'A-006', 'G-009', 'D-016']],
  ['ncd', 'Hypertension, diabetes and NAFLD', 'उच्च रक्तचाप, मधुमेह और NAFLD', ['E-052:E-061', 'A-025:A-027']],
  ['cancer', 'Cancer screening: oral, breast, cervical', 'कैंसर जाँच: मुख, स्तन, गर्भाशय ग्रीवा', ['E-062:E-068', 'A-028']],
  ['anc', 'Antenatal care and high-risk pregnancy', 'प्रसव पूर्व देखभाल और उच्च जोखिम गर्भावस्था', ['E-126:E-147', 'A-001:A-002']],
  ['labour', 'Delivery, PPH and newborn care', 'प्रसव, PPH और नवजात देखभाल', ['E-148:E-161', 'E-089:E-091', 'A-003:A-005', 'A-053', 'G-018:G-019']],
  ['child', 'Childhood illness: ARI, diarrhoea, malnutrition', 'बाल रोग: ARI, दस्त, कुपोषण', ['E-109:E-115', 'A-007:A-008', 'E-124:E-125']],
  ['fp', 'Family planning counselling', 'परिवार नियोजन परामर्श', ['E-116:E-123', 'A-010']],
  ['vbd', 'Malaria, dengue and vector control', 'मलेरिया, डेंगू और वाहक नियंत्रण', ['E-029:E-036', 'A-011:A-012']],
  ['tb', 'TB, leprosy and HIV', 'TB, कुष्ठ और HIV', ['E-037:E-046', 'A-013:A-019']],
  ['idsp', 'Disease surveillance (IDSP) and hepatitis', 'रोग निगरानी (IDSP) और हेपेटाइटिस', ['E-047:E-051', 'A-020:A-024', 'D-055']],
  ['eyeent', 'Eye and ENT care', 'नेत्र और ENT देखभाल', ['E-006:E-019', 'A-033:A-036']],
  ['oral', 'Oral health', 'मुख स्वास्थ्य', ['E-020:E-023', 'A-037:A-039']],
  ['mh', 'Mental health and substance use', 'मानसिक स्वास्थ्य और नशा', ['E-024:E-028', 'E-069:E-071', 'A-043:A-044', 'A-031:A-032']],
  ['emerg', 'Emergencies, BLS and disasters', 'आपात स्थिति, BLS और आपदा', ['E-002:E-005', 'A-042']],
  ['elder', 'Elderly and palliative care', 'वृद्ध और उपशामक देखभाल', ['E-080:E-088', 'A-040:A-041']],
  ['nutri', 'Nutrition, Eat Right and yoga', 'पोषण, ईट राइट और योग', ['E-072:E-079', 'A-045:A-048']],
  ['med', 'Safe prescribing and medication safety', 'सुरक्षित पर्चा और दवा सुरक्षा', ['E-177:E-198', 'A-050:A-052']],
  ['drug', 'Drugs and stores management', 'दवा और भंडार प्रबंधन', ['D-007:D-018']],
  ['rec', 'Records, IT platforms and teleconsultation', 'रिकॉर्ड, IT प्लेटफ़ॉर्म और टेलीकंसल्टेशन', ['D-019:D-029', 'E-162:E-176', 'E-200']],
  ['comm', 'Community platforms: JAS, VHSNC, support groups', 'सामुदायिक मंच: JAS, VHSNC, सहायता समूह', ['D-030:D-054']],
  ['ipc', 'Infection prevention and biomedical waste', 'संक्रमण रोकथाम और बायोमेडिकल कचरा', ['F']],
  ['qual', 'Quality systems: work instructions, audits, PDCA', 'गुणवत्ता प्रणाली: कार्य निर्देश, ऑडिट, PDCA', ['G']],
  ['rights', 'Patient rights, privacy and grievances', 'मरीज़ के अधिकार, गोपनीयता और शिकायत', ['B']],
  ['fac', 'Roles, fire safety and the facility', 'भूमिकाएँ, अग्नि सुरक्षा और केंद्र', ['C', 'D-001:D-006']]
];
function trCpNum(id) { var m = /^([A-Z])-(\d+)/.exec(String(id || '')); return m ? [m[1], +m[2]] : null; }
function trTopicOf(cpid) {
  var c = trCpNum(cpid); if (!c) return null;
  for (var i = 0; i < TR_TOPICS.length; i++) { var R = TR_TOPICS[i][3];
    for (var j = 0; j < R.length; j++) { var r = R[j]; if (r.length === 1) { if (c[0] === r) return TR_TOPICS[i]; continue; }
      var ab = r.split(':'), a = trCpNum(ab[0]), b = trCpNum(ab[1] || ab[0]); if (a && b && c[0] === a[0] && c[1] >= a[1] && c[1] <= b[1]) return TR_TOPICS[i]; } }
  return null;
}
function trForGap(cpid, x) { if (x && x.tkey) return x.tkey; var t = trTopicOf(cpid); return t ? 'tp:' + t[0] : ''; }
function trTopicName(id) { var dm = /^(UPHC|PHC|CHC|uphc|phc|chc)\.(.+)$/.exec(String(id || '')); if (dm) { var T = dm[1].toLowerCase(), nm = typeof gpdDeptName === 'function' ? gpdDeptName(T, dm[2]) : dm[2]; return gpT(nm + ' · knowledge & skills (' + T.toUpperCase() + ')', nm + ' · ज्ञान और कौशल (' + T.toUpperCase() + ')'); }   // 21 Dec 2026: UPHC / PHC / CHC by department until their training lists come
  var t = TR_TOPICS.filter(function (x) { return x[0] === id; })[0]; return t ? gpT(t[1], t[2]) : id; }
function trIsTopic(k) { return /^tp:/.test(String(k || '')); }
function trKeyName(k, fallback) { if (trIsTopic(k)) return trTopicName(String(k).slice(3)); return fallback || k; }
function trHS() { return typeof appMode !== 'undefined' && appMode === 'sc-admin'; }
function trOfficial() { try { return scIsDistrict() && !!_scSup; } catch (e) { return false; } }
function trMyLvl() { try { return trHS() ? 'HealSol' : _scSup.scope === 'block' ? 'Block' : _scSup.scope === 'state' ? 'State' : 'District'; } catch (e) { return 'District'; } }
function trMyArea() { try { var s = _scSup || {}, str = function (x) { return typeof x === 'string' ? x : ''; }; s = { scope: s.scope, block: str(s.block), state: str(s.state), district: str(s.district) }; return s.scope === 'block' ? (s.block ? s.block + gpT(' block', ' ब्लॉक') : 'Block') : s.scope === 'state' ? (s.state || 'State') : (s.district || ((scMasterFacilities || {})[(gpCodes() || [])[0]] || {}).district || 'District'); } catch (e) { return ''; } }
function trLvlTxt(l) { return l === 'State' ? gpT('State', 'राज्य') : l === 'Block' ? gpT('Block', 'ब्लॉक') : l === 'HealSol' ? 'HealSol Academy' : gpT('District', 'ज़िला'); }
function trDT(iso) { try { return scFmtDateTime(iso); } catch (e) { return String(iso || '').slice(0, 16); } }
function trDaysSince(iso) { var t = Date.parse(iso || ''); return isNaN(t) ? 0 : Math.floor((Date.now() - t) / 864e5); }

// ── loading ──
async function trLoad(force) {
  var now = Date.now(); if (!force && _tr.req && now - _tr.reqAt < 60000) return;
  _tr.reqAt = now;
  var jobs = [];
  if (typeof scLoadLive === 'function') jobs.push(scLoadLive().catch(function () {}));
  if (trHS()) jobs.push(fbGet('sc_train_req').then(function (v) { _tr.req = v || {}; }, function () { _tr.req = {}; }));
  else if (trOfficial() && _scSup.id) jobs.push(fbGet('sc_train_req/' + _scSup.id).then(function (v) { var o = {}; o[_scSup.id] = v || {}; _tr.req = o; }, function () { _tr.req = {}; }));
  else _tr.req = {};
  jobs.push(trLoadMts(force));
  await Promise.all(jobs);
}
async function trLoadMts(force) {
  if (!(trHS() || trOfficial())) { _tr.mts = _tr.mts || {}; return; }
  if (_tr.mts && !force) return;
  try { _tr.mts = (await fbGet('sc_master_trainers')) || {}; } catch (e) { _tr.mts = {}; }
  if (trHS()) { try { _tr.ph = (await fbGet('sc_mt_phone')) || {}; } catch (e) { _tr.ph = {}; } }
}
function trReqList() { var out = []; Object.keys(_tr.req || {}).forEach(function (dist) { var D = _tr.req[dist] || {}; Object.keys(D).forEach(function (id) { var r = D[id]; if (r) out.push(Object.assign({ id: id, dist: dist }, r)); }); }); return out.sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); }); }
function trLiveList() { return Object.keys((typeof _scLive !== 'undefined' && _scLive) || {}).map(function (id) { return Object.assign({ id: id }, _scLive[id]); }); }
function trLiveHits(s, codes) { var fc = scAsList(s.facilities); if (!fc.length) return true; for (var i = 0; i < codes.length; i++) if (fc.indexOf(codes[i]) >= 0) return true; return false; }
function trLiveFor(tkey, codes) { return trLiveList().filter(function (s) { return s.tkey === tkey && trLiveHits(s, codes); }).sort(function (a, b) { return String(a.startAt).localeCompare(String(b.startAt)); }); }

// ── who needs what: mandated trainings not done (C-020 to C-023) and Knowledge gaps grouped into topics ──
function trDemand(codes) {
  var out = {}, F = scMasterFacilities || {};
  var add = function (key, base, p) { var r = out[key] || (out[key] = Object.assign({ tkey: key, people: {}, roles: {}, facs: {}, gaps: 0 }, base)); var k = p.code + '|' + p.mob; if (!r.people[k]) { r.people[k] = p; r.roles[p.role || 'Staff'] = 1; r.facs[p.code] = 1; } };
  try { gpTrainRows(codes).forEach(function (r) { r.people.forEach(function (p) { add(r.key, { kind: 'cl', t: r.t, cp: r.cp, own: r.own }, p); }); }); } catch (e) { console.warn('[TR] rows', e); }
  codes.forEach(function (code) { var v = null; try { v = gpFac(code); } catch (e) {} if (!v) return; var S = (v.f && v.f.staff) || (F[code] || {}).staff || {};
    v.items.forEach(function (x) { if (x.cat !== 'know' || !x.open) return; var tp = x.dept && x.tkey ? [x.tkey.slice(3), trTopicName(x.tkey.slice(3)), trTopicName(x.tkey.slice(3))] : trTopicOf(x.cp.id); if (!tp) return; var key = 'tp:' + tp[0];
      var own = x.owners || []; if (!own.length) return; own.forEach(function (m) { var st = S[m] || {}; if (st.disabled) return; add(key, { kind: 'tp', t: gpT(tp[1], tp[2]), tp: tp[0] }, { code: code, mob: m, name: st.name || st.role || gpT('Staff', 'स्टाफ़'), role: st.role || '' }); });
      out[key].gaps++; }); });
  return Object.keys(out).map(function (k) { var r = out[k]; r.n = Object.keys(r.people).length; r.nfac = Object.keys(r.facs).length; return r; }).filter(function (r) { return r.n; });
}
// the status of a training for this area: planned (a HealSol session linked to it) · asked (a request waiting) · nothing yet
function trStatus(tkey, codes) {
  var L = trLiveFor(tkey, codes).filter(function (s) { return scLiveStatus(s) !== 'ended'; })[0];
  if (L) return { k: 'planned', s: L, txt: gpT('Planned · ', 'तय · ') + trDT(L.startAt) };
  var R = trReqList().filter(function (r) { return r.tkey === tkey && r.st === 'asked'; })[0];
  if (R) return { k: 'asked', r: R, txt: gpT('Asked ', 'माँगा ') + gpDay(String(R.at).slice(0, 10)) + gpT(' · waiting', ' · प्रतीक्षा'), sub: gpT('HealSol replies within 7 days', 'HealSol 7 दिन में जवाब देगा') };
  return { k: '', txt: gpT('Not asked yet', 'अभी नहीं माँगा') };
}
function trStatusHTML(S) { return S.k === 'planned' ? '<span class="gp-st g">' + gpE(S.txt) + '</span>' : S.k === 'asked' ? '<span class="gp-st n">' + gpE(S.txt) + '</span><small class="gp-sm">' + gpE(S.sub) + '</small>' : '<small class="gp-sm">' + gpE(S.txt) + '</small>'; }

// ══ X1 · Trainings tab: planned trainings ══
function trPlannedRows(codes) {
  var rows = [], today = scTodayStr(), since = hsAddDaysSafe(today, -45), G = {}, cset = {}; codes.forEach(function (c) { cset[c] = 1; });
  codes.forEach(function (code) { var D = _gp.dec[code] || {}; Object.keys(D).forEach(function (id) { var d = D[id]; if (!d || d.kind !== 'train' || d.st === 'closed') return; if (String((d.gov || {}).to || d.due || '') < since) return;
    var g = G[d.grp || id] || (G[d.grp || id] = { kind: 'gov', d: d, codes: [], mobs: {}, miss: 0, decs: [] }); g.codes.push(code); g.decs.push({ code: code, id: id, d: d }); Object.keys(d.mobs || {}).forEach(function (m) { g.mobs[code + '|' + m] = 1; }); g.miss += Object.keys(d.miss || {}).length; }); });
  Object.keys(G).forEach(function (k) { var g = G[k], d = g.d, at = 0;
    if (String((d.gov || {}).to || d.due) <= today) { codes.forEach(function (code) { var D = _gp.dec[code] || {}; Object.keys(D).forEach(function (id) { var x = D[id]; if (x && x.kind === 'self' && x.tkey === d.tkey && g.mobs[code + '|' + x.byId] && String(x.at) >= String(d.at)) at++; }); }); g.att = at; }
    rows.push({ kind: 'gov', when: d.due, to: (d.gov || {}).to || '', time: (d.gov || {}).time || '', t: d.t, sub: d.cp, by: (d.gov && d.gov.lvl) || (/MOIC/.test(d.byRole || '') ? 'Block' : /State/.test(d.byRole || '') ? 'State' : /HealSol/.test(d.byRole || '') ? 'HealSol' : 'District'), trainer: (d.gov && d.gov.by) || ((d.by || '') + (d.byRole ? ', ' + d.byRole : '')), place: d.place || '', n: Object.keys(g.mobs).length, nfac: g.codes.length, att: g.att, miss: g.miss, past: String((d.gov || {}).to || d.due) < today }); });
  trLiveList().forEach(function (s) { if (!s.tkey || !trLiveHits(s, codes)) return; if (String(s.startAt).slice(0, 10) < since) return;
    var fc = scAsList(s.facilities).filter(function (c) { return cset[c]; }), nf = fc.length || codes.length, st = scLiveStatus(s), A = _tr.att[s.id], ay = 0, an = 0;
    if (st === 'ended' && A) Object.keys(A).forEach(function (c) { if (!cset[c]) return; Object.keys(A[c] || {}).forEach(function (m) { if (A[c][m].a === 'y') ay++; else an++; }); });
    rows.push({ kind: 'live', s: s, when: String(s.startAt).slice(0, 10), t: s.title || trKeyName(s.tkey, s.tkeyT), sub: trIsTopic(s.tkey) ? gpT('Topic from Knowledge gaps', 'ज्ञान की कमियों से विषय') : String(s.tkey).split('|')[0], mt: s.mtName || '', nfac: nf, roles: scAsList(s.roles).join(', '), past: st === 'ended', att: st === 'ended' && A ? ay : null, miss: an }); });
  return rows.sort(function (a, b) { return (a.past - b.past) || (a.past ? String(b.when).localeCompare(String(a.when)) : String(a.when).localeCompare(String(b.when))); });
}
function trPlannedHTML(codes) {
  var R = trPlannedRows(codes); trAttLoad(R, codes);
  var h = '<div class="tr-card"><div class="tr-ch"><b>' + gpE(gpT('Planned trainings', 'तय प्रशिक्षण')) + '</b><span class="gp-sm">' + gpE(gpT('what is planned, where, and for whom · the Block, Supervisors, staff, the State and HealSol see the same', 'क्या, कहाँ और किसके लिए तय है · ब्लॉक, सुपरवाइज़र, स्टाफ़, राज्य और HealSol यही देखते हैं')) + '</span></div>';
  if (!R.length) return h + '<div class="nfo-empty sm">' + gpE(gpT('Nothing planned yet. Ask HealSol for a session below, or organise a government training.', 'अभी कुछ तय नहीं। नीचे HealSol से सत्र माँगें, या सरकारी प्रशिक्षण आयोजित करें।')) + '</div></div>';
  return h + '<div class="gp-tw"><table class="gp-t"><thead><tr><th>' + gpE(gpT('When', 'कब')) + '</th><th>' + gpE(gpT('Training', 'प्रशिक्षण')) + '</th><th>' + gpE(gpT('Run by', 'कौन चलाएगा')) + '</th><th>' + gpE(gpT('Where', 'कहाँ')) + '</th><th>' + gpE(gpT('For whom', 'किसके लिए')) + '</th><th>' + gpE(gpT('Attended', 'उपस्थित')) + '</th></tr></thead><tbody>'
    + R.slice(0, 20).map(function (r) {
      if (r.kind === 'live') { var s = r.s, t = scLiveTimes(s);
        return '<tr><td><b>' + gpE(trDT(s.startAt)) + '</b><small class="gp-sm">' + t.dur + ' min</small></td><td><b>' + gpE(r.t) + '</b><small class="gp-sm">' + gpE(r.sub) + '</small></td><td><span class="tr-chip on">' + gpE(gpT('HealSol · online', 'HealSol · ऑनलाइन')) + '</span>' + (r.mt ? '<small class="gp-sm">' + gpE(gpT('Master trainer: ', 'मास्टर ट्रेनर: ') + r.mt) + '</small>' : '') + '</td><td>' + gpE(scLivePlatform(s.link).label) + '<small class="gp-sm">' + gpE(gpT('Join on Today', 'Today पर जुड़ें')) + '</small></td><td>' + gpE((r.roles || gpT('All staff', 'सभी स्टाफ़'))) + '<small class="gp-sm">' + gpE(r.nfac + gpFs(r.nfac)) + '</small></td><td>' + (r.att != null ? '<b>' + r.att + '</b>' + gpE(gpT(' attended', ' उपस्थित')) + (r.miss ? '<small class="gp-sm">' + gpE(r.miss + gpT(' missed', ' छूटे')) + '</small>' : '') : '<small class="gp-sm">—</small>') + '</td></tr>'; }
      return '<tr><td><b>' + gpE(gpDay(r.when) + (r.to && r.to !== r.when ? ' – ' + gpDay(r.to) : '')) + '</b>' + (r.time ? '<small class="gp-sm">' + gpE(r.time) + '</small>' : '') + '</td><td><b>' + gpE(r.t) + '</b><small class="gp-sm">' + gpE(r.sub) + '</small></td><td><span class="tr-chip gov">' + gpE(trLvlTxt(r.by) + gpT(' · in person', ' · प्रत्यक्ष')) + '</span><small class="gp-sm">' + gpE(r.trainer) + '</small></td><td>' + gpE(r.place || '—') + '</td><td>' + gpE(r.n + gpT(' staff', ' स्टाफ़')) + '<small class="gp-sm">' + gpE(r.nfac + gpFs(r.nfac)) + '</small></td><td>' + (r.past ? '<b>' + (r.att || 0) + '</b>' + gpE(gpT(' of ', ' में से ') + r.n) + (r.miss ? '<small class="gp-sm">' + gpE(r.miss + gpT(' missed', ' छूटे')) + '</small>' : '') : '<small class="gp-sm">—</small>') + '</td></tr>'; }).join('')
    + '</tbody></table></div></div>';
}
// attendance of ended HealSol sessions: HealSol reads the whole session; officials read their facilities
function trAttLoad(R, codes) {
  var need = R.filter(function (r) { return r.kind === 'live' && r.past && !_tr.att[r.s.id] && !_tr.attAt[r.s.id]; }).slice(0, 3); if (!need.length) return;
  need.forEach(function (r) { _tr.attAt[r.s.id] = Date.now(); });
  Promise.all(need.map(function (r) { var id = r.s.id;
    if (trHS()) return fbGet('sc_live_att/' + id).then(function (v) { _tr.att[id] = v || {}; }, function () { _tr.att[id] = {}; });
    var fc = scAsList(r.s.facilities), cs = (fc.length ? codes.filter(function (c) { return fc.indexOf(c) >= 0; }) : codes).slice(0, 300), A = {};
    return Promise.all(cs.map(function (c) { return fbGet('sc_live_att/' + id + '/' + c).then(function (v) { if (v) A[c] = v; }, function () {}); })).then(function () { _tr.att[id] = A; });
  })).then(function () { if (document.getElementById('gp-view') && _gp.tab === 'train') gpRender(); try { if (document.getElementById('scx-live-list')) scRenderLiveList(); } catch (e) {} });
}

// ══ X1 · who still needs which training (replaces the old "Plan a batch" table) ══
function trNeedsHTML(R, codes, can) {
  var hs = trHS(), ofl = trOfficial(), btn = function (tkey) { var S = trStatus(tkey, codes), k = gpJ(tkey);
    if (hs) return '<button type="button" class="gp-btn' + (S.k === 'planned' ? ' o' : '') + '" onclick="trPlan(\'' + k + '\')">' + gpE(S.k === 'planned' ? gpT('Plan another', 'एक और तय करें') : gpT('Plan a session', 'सत्र तय करें')) + '</button>';
    if (!ofl) return '';
    return S.k ? '<button type="button" class="gp-btn o" onclick="trAskOpen(\'' + k + '\')">' + gpE(S.k === 'asked' ? gpT('See request', 'अनुरोध देखें') : gpT('Ask again', 'फिर माँगें')) + '</button>' : '<button type="button" class="gp-btn" onclick="trAskOpen(\'' + k + '\')">' + gpE(gpT('Ask for a session', 'सत्र माँगें')) + '</button>'; };
  var who = function (o) { return o === 'ALL' || !o ? gpT('All staff', 'सभी स्टाफ़') : String(o).replace(/\+/g, ', '); };
  R.sort(function (a, b) { return (b.not - a.not) || String(a.cp).localeCompare(String(b.cp)); });
  var h = '<div class="tr-card"><div class="tr-ch"><b>' + gpE(gpT('Who still needs which training', 'किसे कौन-सा प्रशिक्षण चाहिए')) + '</b>' + (ofl && can ? '<button type="button" class="gp-btn o" onclick="trGovOpen(\'\')">' + gpE(gpT('Organise a government training', 'सरकारी प्रशिक्षण आयोजित करें')) + '</button>' : '') + '</div>'
    + gpPaged(R, function (P) { return '<div class="gp-tw"><table class="gp-t"><thead><tr><th>' + gpE(gpT('Training', 'प्रशिक्षण')) + '</th><th>' + gpE(gpT('Who must have it', 'किसके लिए')) + '</th><th>' + gpE(gpT('Trained', 'प्रशिक्षित')) + '</th><th>' + gpE(gpT('Not yet', 'अभी नहीं')) + '</th><th>' + gpE(gpT('With HealSol', 'HealSol के पास')) + '</th><th></th></tr></thead><tbody>'
      + P.map(function (r) { var tot = r.done + r.not, p = Math.round(r.done * 100 / Math.max(1, tot)), S = trStatus(r.key, codes), gov = gpTrainBatch(r.key);
        return '<tr><td><b>' + gpE(r.t) + '</b><small class="gp-sm">' + gpE(r.cp) + '</small></td><td>' + gpE(who(r.own)) + '</td><td>' + r.done + gpE(gpT(' of ', ' में से ')) + tot + ' · ' + p + '%<span class="gp-bar b"><i style="width:' + p + '%"></i></span></td><td><b>' + r.not + '</b>' + (r.not ? '<small class="gp-sm">' + gpE(Object.keys(r.people.reduce(function (o, x) { o[x.code] = 1; return o; }, {})).length + gpFs(Object.keys(r.people.reduce(function (o, x) { o[x.code] = 1; return o; }, {})).length)) + '</small>' : '') + '</td><td>' + trStatusHTML(S) + (gov ? '<small class="gp-sm">' + gpE(gpT('In person ', 'प्रत्यक्ष ') + gpDay(gov.due) + (gov.place ? ' · ' + gov.place : '')) + '</small>' : '') + '</td><td class="gp-r">' + (r.not ? btn(r.key) + (ofl && can ? ' <button type="button" class="gp-btn o" onclick="trGovOpen(\'' + gpJ(r.key) + '\')">' + gpE(gpT('Organise', 'आयोजित करें')) + '</button>' : '') : '') + '</td></tr>'; }).join('')
      + '</tbody></table></div>'; }) + '</div>';
  // topics from Knowledge gaps
  var T = trDemand(codes).filter(function (r) { return r.kind === 'tp'; }).sort(function (a, b) { return b.n - a.n; });
  if (T.length) h += '<div class="tr-card"><div class="tr-ch"><b>' + gpE(gpT('Suggested from Knowledge gaps', 'ज्ञान की कमियों से सुझाव')) + '</b><span class="gp-sm">' + gpE(gpT('lines staff could not explain or do, grouped into session topics', 'जो स्टाफ़ बता या कर नहीं सका, सत्र विषयों में')) + '</span></div><div class="gp-tw"><table class="gp-t"><thead><tr><th>' + gpE(gpT('Topic', 'विषय')) + '</th><th>' + gpE(gpT('Staff', 'स्टाफ़')) + '</th><th>' + gpE(gpT('Open gaps', 'खुली कमियाँ')) + '</th><th>' + gpE(gpT('With HealSol', 'HealSol के पास')) + '</th><th></th></tr></thead><tbody>'
    + T.slice(0, 12).map(function (r) { return '<tr><td><b>' + gpE(r.t) + '</b><small class="gp-sm">' + gpE(Object.keys(r.roles).join(', ')) + '</small></td><td><b>' + r.n + '</b><small class="gp-sm">' + gpE(r.nfac + gpFs(r.nfac)) + '</small></td><td>' + r.gaps + '</td><td>' + trStatusHTML(trStatus(r.tkey, codes)) + '</td><td class="gp-r">' + btn(r.tkey) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  h += '<span class="gp-sm">' + gpE(hs ? gpT('Only HealSol plans online sessions. Officials ask for them and nominate master trainers; they may also organise government trainings in person.', 'ऑनलाइन सत्र केवल HealSol तय करता है।') : gpT('"Ask for a session" goes to HealSol Academy, which plans every online session. Trainings the State, District or Block run themselves are recorded with "Organise".', '"सत्र माँगें" HealSol Academy को जाता है, जो हर ऑनलाइन सत्र तय करता है। राज्य, ज़िला या ब्लॉक के अपने प्रशिक्षण "आयोजित करें" से दर्ज होते हैं।')) + '</span>';
  return h;
}

// ── people picker: grouped by block, tick a block or a person ──
function trPeople(tkey, codes) { var r = trDemand(codes).filter(function (x) { return x.tkey === tkey; })[0]; return r ? Object.keys(r.people).map(function (k) { return r.people[k]; }) : []; }
function trPickHTML(S, path) {
  var F = scMasterFacilities || {}, B = {}; S.people.forEach(function (p) { var b = (F[p.code] || {}).block || gpT('No block', 'ब्लॉक नहीं'); (B[b] = B[b] || []).push(p); });
  return '<div class="tr-pick">' + Object.keys(B).sort().map(function (b) { var L = B[b], on = L.filter(function (p) { return S.sel[p.code + '|' + p.mob]; }).length, roles = {}, fac = {};
    L.forEach(function (p) { roles[p.role || 'Staff'] = (roles[p.role || 'Staff'] || 0) + 1; fac[p.code] = 1; }); var op = S.open === b;
    return '<div class="tr-blk"><label><input type="checkbox"' + (on === L.length ? ' checked' : '') + ' onchange="trPickBlk(\'' + path + '\',\'' + gpJ(b) + '\',this.checked)"> <b>' + gpE(b) + '</b></label><span>' + gpE(on + gpT(' of ', ' / ') + L.length + gpT(' staff · ', ' स्टाफ़ · ') + Object.keys(roles).map(function (r) { return r + ' ' + roles[r]; }).join(', ')) + '</span><small class="gp-sm">' + gpE(Object.keys(fac).length + gpFs(Object.keys(fac).length)) + '</small><button type="button" class="gp-lnk" onclick="_tr.' + path + '.open=_tr.' + path + '.open===\'' + gpJ(b) + '\'?\'\':\'' + gpJ(b) + '\';' + (path === 'ask' ? 'trAskPaint()' : 'trGovPaint()') + '">' + gpE(op ? gpT('Hide names', 'नाम छिपाएँ') : gpT('Names', 'नाम')) + '</button></div>'
      + (op ? '<div class="tr-names">' + L.map(function (p) { var k = p.code + '|' + p.mob; return '<label><input type="checkbox"' + (S.sel[k] ? ' checked' : '') + ' onchange="trPickOne(\'' + path + '\',\'' + gpJ(k) + '\',this.checked)"> ' + gpE(p.name + ' (' + (p.role || '') + ') · ' + ((F[p.code] || {}).name || p.code)) + '</label>'; }).join('') + '</div>' : ''); }).join('') + '</div>';
}
function trPickBlk(path, b, on) { var S = _tr[path], F = scMasterFacilities || {}; S.people.forEach(function (p) { if (((F[p.code] || {}).block || gpT('No block', 'ब्लॉक नहीं')) !== b) return; if (on) S.sel[p.code + '|' + p.mob] = 1; else delete S.sel[p.code + '|' + p.mob]; }); path === 'ask' ? trAskPaint() : trGovPaint(); }
function trPickOne(path, k, on) { var S = _tr[path]; if (on) S.sel[k] = 1; else delete S.sel[k]; path === 'ask' ? trAskPaint() : trGovPaint(); }
function trSelFacs(S) { var o = {}; Object.keys(S.sel).forEach(function (k) { var a = k.split('|'); (o[a[0]] = o[a[0]] || {})[a[1]] = true; }); return o; }
function trSelSum(S) { var F = scMasterFacilities || {}, fac = trSelFacs(S), n = Object.keys(S.sel).length, nf = Object.keys(fac).length, bl = {}; Object.keys(fac).forEach(function (c) { bl[(F[c] || {}).block || ''] = 1; }); return { n: n, nf: nf, nb: Object.keys(bl).filter(Boolean).length, blocks: Object.keys(bl).filter(Boolean).join(', '), fac: fac }; }
function trOv(id) { var ov = document.getElementById(id); if (!ov) { ov = document.createElement('div'); ov.id = id; ov.className = 'gp-ov'; document.body.appendChild(ov); } return ov; }
function trClose(id) { var o = document.getElementById(id); if (o) o.remove(); }

// ══ X2 · Ask HealSol for a session ══
async function trAskOpen(tkey) {
  await trLoadMts();
  var codes = gpCodes().filter(gpInBlk), ppl = trPeople(tkey, codes), D = trDemand(codes).filter(function (x) { return x.tkey === tkey; })[0] || {};
  var S = trStatus(tkey, codes), prev = S.k === 'asked' ? S.r : null, sel = {};
  if (prev) Object.keys(prev.facs || {}).forEach(function (c) { Object.keys(prev.facs[c] || {}).forEach(function (m) { sel[c + '|' + m] = 1; }); }); else ppl.forEach(function (p) { sel[p.code + '|' + p.mob] = 1; });
  var mine = trMtMine(), mt0 = prev ? (prev.mt || '') : (mine[0] ? mine[0][0] : '');
  _tr.ask = { tkey: tkey, t: D.t || trKeyName(tkey, ((trCatalog().filter(function (x) { return x.value === tkey; })[0]) || {}).t), kind: trIsTopic(tkey) ? 'tp' : 'cl', cp: D.cp || '', people: ppl, sel: sel, open: '', pref: prev ? prev.pref || '' : '', lang: prev ? prev.lang || 'Hindi' : (gpHi() ? 'Hindi' : 'Hindi'), note: prev ? prev.note || '' : '', mt: mt0, mtNew: { name: '', role: '', phone: '' }, prev: prev };
  trAskPaint();
}
function trMtMine() {   // master trainers this login may nominate: those of its own state (HealSol: all)
  var st = ''; try { st = (_scSup || {}).state || (((scMasterFacilities || {})[(gpCodes() || [])[0]] || {}).state) || ''; } catch (e) {}
  return Object.keys(_tr.mts || {}).map(function (id) { return [id, _tr.mts[id]]; }).filter(function (x) { return x[1] && !x[1].off && (trHS() || !st || !x[1].state || x[1].state === st); })
    .sort(function (a, b) { var me = ((_scSup || {}).id || ''); return ((b[1].byDist === me) - (a[1].byDist === me)) || String(a[1].name).localeCompare(String(b[1].name)); });
}
function trAskPaint() {
  var S = _tr.ask; if (!S) return; var sum = trSelSum(S), ov = trOv('tr-ask'), y = (ov.querySelector('.gp-dlg') || {}).scrollTop || 0, M = trMtMine(), ro = !!(S.prev && false);
  var mtSel = '<select onchange="_tr.ask.mt=this.value;trAskPaint()"><option value="">' + gpE(gpT('No master trainer for now', 'अभी कोई मास्टर ट्रेनर नहीं')) + '</option>' + M.map(function (x) { return '<option value="' + gpE(x[0]) + '"' + (S.mt === x[0] ? ' selected' : '') + '>' + gpE(x[1].name + ' · ' + x[1].role + (x[1].area ? ' · ' + x[1].area : '') + (trMtSt(x[1]) === 'new' ? ' · not verified yet' : '')) + '</option>'; }).join('') + '<option value="new"' + (S.mt === 'new' ? ' selected' : '') + '>' + gpE(gpT('+ Add a new master trainer…', '+ नया मास्टर ट्रेनर जोड़ें…')) + '</option></select>';
  ov.innerHTML = '<div class="gp-dlg tr-dlg" role="dialog" aria-label="Ask HealSol for a session"><div class="gp-dh"><i style="background:#2563EB"></i><div><small style="color:#2563EB">' + gpE(gpT('ASK HEALSOL ACADEMY FOR A SESSION', 'HEALSOL ACADEMY से सत्र माँगें')) + '</small><b>' + gpE(S.t) + '</b><span class="gp-sm">' + gpE((S.kind === 'tp' ? gpT('Suggested by the app from Knowledge gaps', 'ऐप द्वारा ज्ञान की कमियों से सुझाया गया') : S.cp + gpT(' · mandated training', ' · अनिवार्य प्रशिक्षण')) + ' · ' + trMyArea()) + '</span></div><button type="button" class="gp-x" aria-label="Close" onclick="trClose(\'tr-ask\');_tr.ask=null">×</button></div>'
    + (S.prev ? '<div class="gp-info">' + gpE(gpT('Asked on ', 'माँगा गया ') + gpDay(String(S.prev.at).slice(0, 10)) + gpT(' · waiting for HealSol. You can change it until HealSol plans the session.', ' · HealSol की प्रतीक्षा। सत्र तय होने तक आप बदल सकते हैं।')) + '</div>' : '')
    + '<div class="gp-lb">' + gpE(gpT('1 · WHO NEEDS IT', '1 · किसे चाहिए')) + '</div>' + (S.people.length ? trPickHTML(S, 'ask') : '<div class="gp-note">' + gpE(gpT('No one in your area needs it right now.', 'अभी आपके क्षेत्र में किसी को नहीं चाहिए।')) + '</div>')
    + '<small class="gp-sm">' + gpE(gpT('Counted from the staff\'s own checklist answers. HealSol sees these names when it plans the session.', 'स्टाफ़ के अपने चेकलिस्ट उत्तरों से। सत्र तय करते समय HealSol ये नाम देखता है।')) + '</small>'
    + '<div class="gp-row"><label style="flex:1">' + gpE(gpT('Preferred dates', 'पसंद की तारीख़ें')) + ' <input type="text" maxlength="80" placeholder="' + gpE(gpT('e.g. before 20 Dec · weekday mornings', 'जैसे 20 दिस से पहले · सुबह')) + '" value="' + gpE(S.pref) + '" oninput="_tr.ask.pref=this.value"></label><label>' + gpE(gpT('Language', 'भाषा')) + ' <select onchange="_tr.ask.lang=this.value">' + ['Hindi', 'English', 'Hindi and English'].map(function (l) { return '<option' + (S.lang === l ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select></label></div>'
    + '<div class="gp-lb">' + gpE(gpT('2 · MASTER TRAINER (OPTIONAL)', '2 · मास्टर ट्रेनर (वैकल्पिक)')) + '</div><div class="gp-row"><label style="flex:1">' + mtSel + '</label></div>'
    + (S.mt === 'new' ? '<div class="gp-row"><label style="flex:1">' + gpE(gpT('Name', 'नाम')) + ' <input type="text" maxlength="80" value="' + gpE(S.mtNew.name) + '" oninput="_tr.ask.mtNew.name=this.value"></label><label style="flex:1">' + gpE(gpT('Role and place', 'पद और स्थान')) + ' <input type="text" maxlength="80" placeholder="' + gpE(gpT('e.g. Medical Officer, Fatehabad PHC', 'जैसे चिकित्सा अधिकारी, फ़तेहाबाद PHC')) + '" value="' + gpE(S.mtNew.role) + '" oninput="_tr.ask.mtNew.role=this.value"></label><label>' + gpE(gpT('Phone', 'फ़ोन')) + ' <input type="tel" maxlength="14" inputmode="tel" value="' + gpE(S.mtNew.phone) + '" oninput="_tr.ask.mtNew.phone=this.value"></label></div>' : '')
    + '<small class="gp-sm">' + gpE(gpT('HealSol contacts this person to fix the date, share the content and co-host the session. A new one is saved as "Not verified yet" until HealSol checks their experience. Only HealSol sees the phone number.', 'HealSol इनसे तारीख़ तय करने, सामग्री साझा करने और सत्र साथ चलाने के लिए संपर्क करेगा। फ़ोन नंबर केवल HealSol देखता है।')) + '</small>'
    + '<div class="gp-row"><label style="flex:1">' + gpE(gpT('Note to HealSol (optional)', 'HealSol के लिए नोट (वैकल्पिक)')) + ' <input type="text" maxlength="300" value="' + gpE(S.note) + '" oninput="_tr.ask.note=this.value"></label></div>'
    + '<div class="gp-note">' + gpE(gpT('HealSol replies within 7 days. The request shows on your Trainings tab as "Asked · waiting", then "Planned" with the date. The invited staff, their Supervisors, the Block and the State see it once it is planned.', 'HealSol 7 दिन में जवाब देगा। अनुरोध आपके प्रशिक्षण टैब पर "माँगा · प्रतीक्षा" और फिर तारीख़ के साथ "तय" दिखेगा।')) + '</div>'
    + '<div class="gp-acts"><small class="gp-sm" style="flex:1">' + gpE(sum.n + gpT(' staff · ', ' स्टाफ़ · ') + sum.nf + gpFs(sum.nf) + (sum.nb ? ' · ' + sum.nb + gpT(sum.nb === 1 ? ' block' : ' blocks', ' ब्लॉक') : '')) + '</small>' + (S.prev ? '<button type="button" class="gp-btn o" onclick="trAskCancel(this)">' + gpE(gpT('Withdraw', 'वापस लें')) + '</button>' : '<button type="button" class="gp-btn o" onclick="trClose(\'tr-ask\');_tr.ask=null">' + gpE(gpT('Cancel', 'रद्द करें')) + '</button>') + '<button type="button" class="gp-btn" onclick="trAskSend(this)">' + gpE(S.prev ? gpT('Save changes', 'बदलाव सेव करें') : gpT('Send the request', 'अनुरोध भेजें')) + '</button></div></div>';
  var d = ov.querySelector('.gp-dlg'); if (d && y) d.scrollTop = y;
}
async function trAskSend(btn) {
  var S = _tr.ask; if (!S) return; var sum = trSelSum(S);
  if (!sum.n) { showToast(gpT('Tick at least one person.', 'कम से कम एक व्यक्ति चुनें।'), 'err'); return; }
  var dist = (_scSup || {}).id; if (!dist) { showToast(gpT('Sign in again and try.', 'फिर से साइन इन करें।'), 'err'); return; }
  var up = {}, at = rqNow(), mt = S.mt, mtName = '', F = scMasterFacilities || {}, f0 = F[Object.keys(sum.fac)[0]] || {};
  if (mt === 'new') { var nm = String(S.mtNew.name || '').trim(), rl = String(S.mtNew.role || '').trim(), ph = String(S.mtNew.phone || '').replace(/[^0-9+ -]/g, '').trim();
    if (!nm || !rl) { showToast(gpT('Write the master trainer\'s name and role.', 'मास्टर ट्रेनर का नाम और पद लिखें।'), 'err'); return; }
    if (ph && !/^[0-9+ -]{6,16}$/.test(ph)) { showToast(gpT('Check the phone number.', 'फ़ोन नंबर जाँचें।'), 'err'); return; }
    mt = db.ref('x').push().key; mtName = nm;
    up['sc_master_trainers/' + mt] = scClean({ name: nm, role: rl, st: 'new', spec: [S.tkey], area: trMyArea(), state: (_scSup || {}).state || f0.state || '', district: f0.district || '', byDist: dist, by: gpMeName(), byRole: gpMeRole(), at: at });
    if (ph) up['sc_mt_phone/' + mt] = ph; }
  else if (mt) mtName = ((_tr.mts || {})[mt] || {}).name || '';
  var roles = {}; S.people.forEach(function (p) { if (S.sel[p.code + '|' + p.mob]) roles[p.role || 'Staff'] = 1; });
  var id = S.prev ? S.prev.id : db.ref('x').push().key;
  up['sc_train_req/' + dist + '/' + id] = scClean({ tkey: S.tkey, t: String(S.t).slice(0, 200), kind: S.kind, cp: S.cp || null, roles: Object.keys(roles).join(', '), n: sum.n, nfac: sum.nf, facs: sum.fac, blocks: sum.blocks || null,
    pref: String(S.pref || '').trim().slice(0, 80) || null, lang: S.lang || null, note: String(S.note || '').trim().slice(0, 300) || null, mt: mt || null, mtName: mtName || null,
    by: gpMeName(), byRole: gpMeRole(), lvl: trMyLvl(), area: trMyArea(), state: (_scSup || {}).state || f0.state || '', district: f0.district || '', at: S.prev ? S.prev.at : at, upd: S.prev ? at : null, st: 'asked' });
  if (btn) btn.disabled = true;
  try { await db.ref().update(up); } catch (e) { if (btn) btn.disabled = false; showToast(gpT('Could not send — check the internet and try again.', 'नहीं भेजा जा सका — इंटरनेट जाँचकर फिर कोशिश करें।'), 'err'); return; }
  trClose('tr-ask'); _tr.ask = null; showToast(gpT('Sent to HealSol Academy. It replies within 7 days.', 'HealSol Academy को भेजा। 7 दिन में जवाब आएगा।'), 'ok');
  _tr.mts = null; await trLoad(true); gpRender();
}
async function trAskCancel(btn) {
  var S = _tr.ask; if (!S || !S.prev) return; if (btn) btn.disabled = true;
  try { await db.ref('sc_train_req/' + S.prev.dist + '/' + S.prev.id).remove(); } catch (e) { if (btn) btn.disabled = false; showToast(gpT('Could not save.', 'सेव नहीं हुआ।'), 'err'); return; }
  trClose('tr-ask'); _tr.ask = null; showToast(gpT('Request withdrawn.', 'अनुरोध वापस लिया।'), 'ok'); await trLoad(true); gpRender();
}

// ══ X3 · Organise a government training (in person) ══
function trCatalog() {   // every mandated training of the Sub-Centre checklist (C-020 to C-023)
  if (_tr.cat) return _tr.cat; var out = [], pid = 'nqas_12A';
  try { var F = scMasterFacilities || {}, c0 = Object.keys(F).filter(function (c) { return gpIsSc(F[c]) && F[c].progId; })[0]; if (c0) pid = F[c0].progId; } catch (e) {}
  try { var N = typeof blsBaseN === 'function' ? blsBaseN() : 7; for (var di = 0; di < N; di++) { var d = scDayDef(pid, di); if (!d) continue;
    d.cps.forEach(function (cp) { blsSlots(cp, {}).filter(function (s) { return s.ty === 'train'; }).forEach(function (s) { (s.items || []).forEach(function (it, i) { out.push({ value: cp.id + '|' + s.id + '|' + i, t: String(it.n || ''), cp: cp.id, own: s.own, label: cp.id + ' · ' + it.n + (s.own ? ' (' + blsOwnLabel(s.own) + ')' : '') }); }); }); }); } } catch (e) { console.warn('[TR] catalog', e); }
  _tr.cat = out; return out;
}
function trGovOpen(tkey) {
  var codes = gpCodes().filter(gpInBlk), cat = trCatalog();
  if (!tkey) { var R = gpTrainRows(codes).filter(function (r) { return r.not; }).sort(function (a, b) { return b.not - a.not; }); tkey = R[0] ? R[0].key : (cat[0] || {}).value; }
  var ppl = trPeople(tkey, codes), sel = {}; ppl.forEach(function (p) { sel[p.code + '|' + p.mob] = 1; });
  var c = cat.filter(function (x) { return x.value === tkey; })[0] || {};
  _tr.gov = { tkey: tkey, t: c.t || '', cp: c.cp || String(tkey).split('|')[0], own: c.own || '', people: ppl, sel: sel, open: '', lvl: trMyLvl() === 'HealSol' ? 'District' : trMyLvl(), by: gpMeName() + (gpMeRole() ? ', ' + gpMeRole() : ''), from: '', to: '', time: '10:00', seats: '', place: '' };
  trGovPaint();
}
function trGovMsg(G) {
  var when = (G.from ? gpDay(G.from) : '…') + (G.to && G.to !== G.from ? ' – ' + gpDay(G.to) : '') + (G.time ? ', ' + G.time : ''), who = gpMeName() + ', ' + gpMeRole() + (trMyArea() ? ', ' + trMyArea() : '');
  return { en: 'Training on "' + G.t + '", ' + when + ', ' + (G.place || '…') + '. Run by the ' + G.lvl + '. Please attend; after it, tap "I attended". — ' + who,
    hi: '"' + G.t + '" पर प्रशिक्षण, ' + when + ', ' + (G.place || '…') + '। ' + (G.lvl === 'State' ? 'राज्य' : G.lvl === 'Block' ? 'ब्लॉक' : 'ज़िला') + ' द्वारा। कृपया आएँ; बाद में "मैंने भाग लिया" दबाएँ। — ' + who };
}
function trGovPaint() {
  var G = _tr.gov; if (!G) return; var sum = trSelSum(G), ov = trOv('tr-gov'), y = (ov.querySelector('.gp-dlg') || {}).scrollTop || 0, codes = gpCodes().filter(gpInBlk), M = trGovMsg(G), seats = parseInt(G.seats, 10) || 0;
  var rows = gpTrainRows(codes), nn = {}; rows.forEach(function (r) { nn[r.key] = r.not; });
  ov.innerHTML = '<div class="gp-dlg tr-dlg" role="dialog" aria-label="Organise a government training"><div class="gp-dh"><i style="background:#B45309"></i><div><small style="color:#B45309">' + gpE(gpT('ORGANISE A GOVERNMENT TRAINING · IN PERSON', 'सरकारी प्रशिक्षण आयोजित करें · प्रत्यक्ष')) + '</small><b>' + gpE(G.t) + '</b><span class="gp-sm">' + gpE(G.cp + (G.own ? gpT(' · mandated for ', ' · अनिवार्य: ') + blsOwnLabel(G.own) : '') + gpT(' · run by the State, District or Block', ' · राज्य, ज़िला या ब्लॉक द्वारा')) + '</span></div><button type="button" class="gp-x" aria-label="Close" onclick="trClose(\'tr-gov\');_tr.gov=null">×</button></div>'
    + '<div class="gp-row"><label style="flex:1">' + gpE(gpT('Training', 'प्रशिक्षण')) + ' <select onchange="trGovOpen(this.value)">' + trCatalog().map(function (x) { return '<option value="' + gpE(x.value) + '"' + (x.value === G.tkey ? ' selected' : '') + '>' + gpE(x.label + (nn[x.value] ? ' · ' + nn[x.value] + gpT(' not yet', ' बाकी') : '')) + '</option>'; }).join('') + '</select></label></div>'
    + '<div class="gp-row"><label>' + gpE(gpT('Run by', 'कौन चलाएगा')) + ' <select onchange="_tr.gov.lvl=this.value;trGovPaint()">' + ['State', 'District', 'Block'].map(function (l) { return '<option value="' + l + '"' + (G.lvl === l ? ' selected' : '') + '>' + gpE(trLvlTxt(l)) + '</option>'; }).join('') + '</select></label><label style="flex:1">' + gpE(gpT('Trainer / organiser', 'प्रशिक्षक / आयोजक')) + ' <input type="text" maxlength="100" value="' + gpE(G.by) + '" oninput="_tr.gov.by=this.value"></label></div>'
    + '<div class="gp-row"><label>' + gpE(gpT('From', 'से')) + ' <input type="date" min="' + scTodayStr() + '" value="' + gpE(G.from) + '" onchange="_tr.gov.from=this.value;trGovPaint()"></label><label>' + gpE(gpT('To (optional)', 'तक (वैकल्पिक)')) + ' <input type="date" min="' + gpE(G.from || scTodayStr()) + '" value="' + gpE(G.to) + '" onchange="_tr.gov.to=this.value;trGovPaint()"></label><label>' + gpE(gpT('Time', 'समय')) + ' <input type="time" value="' + gpE(G.time) + '" onchange="_tr.gov.time=this.value;trGovPaint()"></label><label>' + gpE(gpT('Seats', 'सीटें')) + ' <input type="number" min="1" max="500" style="width:80px" value="' + gpE(G.seats) + '" onchange="_tr.gov.seats=this.value;trGovPaint()"></label></div>'
    + '<div class="gp-row"><label style="flex:1">' + gpE(gpT('Place', 'स्थान')) + ' <input type="text" maxlength="120" value="' + gpE(G.place) + '" onchange="_tr.gov.place=this.value;trGovPaint()"></label></div>'
    + '<div class="gp-lb">' + gpE(gpT('WHO IS INVITED', 'किसे बुलाया')) + '</div>' + (G.people.length ? trPickHTML(G, 'gov') : '<div class="gp-note">' + gpE(gpT('No one in your area needs it right now.', 'अभी आपके क्षेत्र में किसी को नहीं चाहिए।')) + '</div>')
    + '<small class="gp-sm">' + gpE(sum.n + gpT(' invited', ' आमंत्रित') + (seats ? ' · ' + (seats >= sum.n ? (seats - sum.n) + gpT(' seats free', ' सीटें खाली') : (sum.n - seats) + gpT(' more than the seats — untick some, or plan a second training', ' सीटों से ज़्यादा — कुछ हटाएँ, या दूसरा प्रशिक्षण रखें')) : '') + gpT('. Only staff who have not done it yet are listed.', '। केवल जिन्होंने अभी नहीं किया, वे दिखते हैं।')) + '</small>'
    + '<div class="gp-lb">' + gpE(gpT('WHO SEES IT', 'कौन देखेगा')) + '</div><div class="tr-chips">' + [gpT('Invited staff · on their Today', 'आमंत्रित स्टाफ़ · उनके Today पर'), gpT('Their Supervisors', 'उनके सुपरवाइज़र'), gpT('Block MOICs', 'ब्लॉक MOIC'), gpT('The District and State', 'ज़िला और राज्य'), 'HealSol Academy'].map(function (x) { return '<span class="tr-chip ok">' + gpE(x) + '</span>'; }).join('') + '</div>'
    + '<div class="gp-lb">' + gpE(gpT('MESSAGE TO THE STAFF', 'स्टाफ़ को संदेश')) + '</div><div class="gp-note" style="background:#FBFCFC;border:1px dashed #CFDAD6">' + gpE(M.en) + '</div><div class="gp-hi" lang="hi">' + gpE(M.hi) + '</div>'
    + '<div class="gp-acts"><small class="gp-sm" style="flex:1">' + gpE(sum.n + gpT(' staff · ', ' स्टाफ़ · ') + sum.nf + gpFs(sum.nf)) + '</small><button type="button" class="gp-btn o" onclick="trClose(\'tr-gov\');_tr.gov=null">' + gpE(gpT('Cancel', 'रद्द करें')) + '</button><button type="button" class="gp-btn tr-gov-btn" onclick="trGovSend(this)">' + gpE(gpT('Send to ', 'भेजें: ') + sum.n + gpT(' staff', ' स्टाफ़')) + '</button></div></div>';
  var d = ov.querySelector('.gp-dlg'); if (d && y) d.scrollTop = y;
}
async function trGovSend(btn) {
  var G = _tr.gov; if (!G) return; var sum = trSelSum(G), place = String(G.place || '').trim();
  if (!sum.n) { showToast(gpT('Tick at least one person.', 'कम से कम एक व्यक्ति चुनें।'), 'err'); return; }
  if (!G.from) { showToast(gpT('Choose the date.', 'तारीख़ चुनें।'), 'err'); return; }
  if (G.to && G.to < G.from) { showToast(gpT('The end date is before the start.', 'अंतिम तारीख़ शुरू से पहले है।'), 'err'); return; }
  if (!place) { showToast(gpT('Write the place.', 'स्थान लिखें।'), 'err'); return; }
  var a = String(G.tkey).split('|'), M = trGovMsg(G), at = rqNow(), grp = db.ref('x').push().key, up = {};
  Object.keys(sum.fac).forEach(function (code) { var id = db.ref('x').push().key;
    up['sc_gd/' + code + '/' + id] = scClean({ cat: 'know', kind: 'train', cp: a[0], sid: a[1], j: +a[2], t: String(G.t).slice(0, 200), gkey: G.tkey, tkey: G.tkey, route: 'L', due: G.from, place: place.slice(0, 120),
      gov: { lvl: G.lvl, by: String(G.by || '').trim().slice(0, 100), to: G.to || null, time: G.time || null, seats: parseInt(G.seats, 10) || null },
      msg: M.en.slice(0, 600), msgHi: M.hi.slice(0, 600), by: gpMeName(), byId: (trHS() ? 'healsol' : ((_scSup || {}).id || '')), byRole: gpMeRole(), at: at, grp: grp, st: 'open', mobs: sum.fac[code] }); });
  if (btn) btn.disabled = true;
  try { await db.ref().update(up); } catch (e) { if (btn) btn.disabled = false; showToast(gpT('Could not send — check the internet and try again.', 'नहीं भेजा जा सका — इंटरनेट जाँचकर फिर कोशिश करें।'), 'err'); return; }
  Object.keys(up).forEach(function (p) { var x = p.split('/'); (_gp.dec[x[1]] = _gp.dec[x[1]] || {})[x[2]] = up[p]; });
  trClose('tr-gov'); _tr.gov = null; showToast(gpT('Sent to ' + sum.n + ' staff. Their Supervisors and the Block see it too.', sum.n + ' स्टाफ़ को भेजा।'), 'ok'); gpRender();
}

// ══ X4 · HealSol: Training demand · Master trainers ══
function trDemandRows() {
  var F = scMasterFacilities || {}, codes = Object.keys(F).filter(function (c) { return gpIsSc(F[c]); }), D = trDemand(codes), by = {};
  D.forEach(function (r) { by[r.tkey] = r; });
  trReqList().forEach(function (q) { if (q.st === 'closed') return; var r = by[q.tkey] || (by[q.tkey] = { tkey: q.tkey, t: q.t, kind: q.kind || (trIsTopic(q.tkey) ? 'tp' : 'cl'), cp: q.cp, people: {}, roles: {}, facs: {}, n: 0, nfac: 0, gaps: 0 }); (r.reqs = r.reqs || []).push(q); });
  return Object.keys(by).map(function (k) { var r = by[k], ds = {}; Object.keys(r.facs).forEach(function (c) { ds[(F[c] || {}).district || ''] = 1; }); r.nd = Object.keys(ds).filter(Boolean).length;
    var ask = (r.reqs || []).filter(function (q) { return q.st === 'asked'; }); r.asked = ask.length ? ask[0].at : ''; r.live = trLiveFor(k, codes).filter(function (s) { return scLiveStatus(s) !== 'ended'; })[0] || null; return r; })
    .sort(function (a, b) { return (!!b.asked && !b.live) - (!!a.asked && !a.live) || String(a.asked || '~').localeCompare(String(b.asked || '~')) || (b.n - a.n); });
}
async function trDemandPaint() {
  var box = document.getElementById('tr-demand'); if (!box) return;
  if (!_tr.dLoaded) { box.innerHTML = '<div class="nfo-empty sm">Loading every Sub-Centre\'s answers…</div>'; await gpLoadAdminData(); _tr.dLoaded = 1; }
  await trLoad(); box = document.getElementById('tr-demand'); if (!box) return;
  var R = trDemandRows(), n = Math.min(R.length, 25 * (_tr.dpg || 1));
  box.innerHTML = '<div class="gp-info">Suggested by the app from every facility\'s checklist: mandated trainings not done (C-020 to C-023) and Knowledge gaps grouped into topics. Requests from the State, Districts and Blocks come first; then by staff waiting. Only HealSol plans online sessions.</div>'
    + (R.length ? '<div class="gp-tw"><table class="gp-t"><thead><tr><th>Suggested session</th><th>Staff waiting</th><th>Requests</th><th>Master trainers</th><th>Status</th><th></th></tr></thead><tbody>'
    + R.slice(0, n).map(function (r) { var Q = (r.reqs || []).filter(function (q) { return q.st === 'asked'; }), mts = {}; (r.reqs || []).forEach(function (q) { if (q.mtName) mts[q.mtName] = q.area || ''; });
      var left = r.asked ? 7 - trDaysSince(r.asked) : null;
      var st = r.live ? '<span class="gp-st g">Planned · ' + gpE(trDT(r.live.startAt)) + '</span>' : r.asked ? '<span class="gp-st ' + (left < 0 ? 'r' : 'n') + '">' + gpE(left < 0 ? (-left) + ' days past the 7-day reply' : left === 0 ? 'Reply today' : left + (left === 1 ? ' day' : ' days') + ' left to reply') + '</span>' : '<small class="gp-sm">Suggested</small>';
      return '<tr><td><b>' + gpE(r.t) + '</b><small class="gp-sm">' + gpE((r.kind === 'tp' ? 'from Knowledge gaps · ' + r.gaps + ' open' : r.cp) + (Object.keys(r.roles).length ? ' · ' + Object.keys(r.roles).join(', ') : '')) + '</small></td><td><b>' + r.n + '</b><small class="gp-sm">' + gpE(r.nfac + gpFs(r.nfac) + (r.nd ? ' · ' + r.nd + (r.nd === 1 ? ' district' : ' districts') : '')) + '</small></td>'
        + '<td>' + (Q.length ? Q.map(function (q) { return gpE((q.area || q.lvl || '') + ' · ' + gpDay(String(q.at).slice(0, 10))) + '<small class="gp-sm">' + gpE([q.n + ' staff', q.lang, q.pref, q.note ? '"' + q.note + '"' : ''].filter(Boolean).join(' · ')) + '</small>'; }).join('') : '<small class="gp-sm">No requests yet</small>') + '</td>'
        + '<td>' + (Object.keys(mts).length ? Object.keys(mts).map(function (m) { return gpE(m) + '<small class="gp-sm">' + gpE(mts[m]) + '</small>'; }).join('') : '<small class="gp-sm">—</small>') + '</td><td>' + st + '</td><td class="gp-r"><button type="button" class="gp-btn' + (Q.length && !r.live ? '' : ' o') + '" onclick="trPlan(\'' + gpJ(r.tkey) + '\')">' + (r.live ? 'Plan another' : 'Plan this session') + '</button></td></tr>'; }).join('')
    + '</tbody></table></div>' + (n < R.length ? '<div class="gp-more"><small class="gp-sm">Showing ' + n + ' of ' + R.length + '</small><button type="button" class="gp-btn o" onclick="_tr.dpg=(_tr.dpg||1)+1;trDemandPaint()">Show 25 more</button></div>' : '') : '<div class="nfo-empty sm">No training needs yet — they come from the baseline.</div>');
}
// "Plan this session": the schedule form, filled in
async function trPlan(tkey) {
  if (!trHS()) return; await trLoad();
  var F = scMasterFacilities || {}, codes = Object.keys(F).filter(function (c) { return gpIsSc(F[c]); }), r = trDemand(codes).filter(function (x) { return x.tkey === tkey; })[0] || {};
  var Q = trReqList().filter(function (q) { return q.tkey === tkey && q.st === 'asked'; }), c = trCatalog().filter(function (x) { return x.value === tkey; })[0] || {};
  var t = r.t || (Q[0] || {}).t || c.t || trKeyName(tkey), facs = Object.keys(r.facs || {}); Q.forEach(function (q) { Object.keys(q.facs || {}).forEach(function (cd) { if (facs.indexOf(cd) < 0) facs.push(cd); }); });
  var roleIds = ((NF_LEVELS.sc || {}).roles || []).map(function (x) { return x.id; }), roles = Object.keys(r.roles || {}).filter(function (x) { return roleIds.indexOf(x) >= 0; });
  var lang = Q.map(function (q) { return q.lang; }).filter(Boolean)[0] || '';
  var pre = { title: (t + (lang && lang !== 'English' ? ' (' + lang + ')' : '')).slice(0, 120), description: Q.length ? 'Asked by ' + Q.map(function (q) { return q.area || q.lvl; }).join(', ') + '.' : '', types: ['sc'], roles: roles, facilities: facs, tkey: tkey, mt: (Q.filter(function (q) { return q.mt; })[0] || {}).mt || '' };
  var id = await scEditLive(null, pre); if (!id) return;
  var s = (_scLive || {})[id] || {}, up = {};
  Q.forEach(function (q) { var b = 'sc_train_req/' + q.dist + '/' + q.id + '/'; up[b + 'st'] = 'planned'; up[b + 'liveId'] = id; up[b + 'startAt'] = s.startAt || null; up[b + 'plannedAt'] = rqNow(); });
  if (Object.keys(up).length) { try { await db.ref().update(up); } catch (e) { showToast('Session saved, but the requests were not marked planned.', 'err'); } }
  await trLoad(true); if (document.getElementById('tr-demand')) trDemandPaint(); if (document.getElementById('gp-view')) gpRender();
}
function trMtOptions() { return [{ value: '', label: 'No master trainer' }].concat(Object.keys(_tr.mts || {}).filter(function (id) { return !(_tr.mts[id] || {}).off; }).sort(function (a, b) { return (trMtSt(_tr.mts[a]) === 'ok' ? 0 : 1) - (trMtSt(_tr.mts[b]) === 'ok' ? 0 : 1); }).map(function (id) { var m = _tr.mts[id]; return { value: id, label: m.name + ' · ' + m.role + (m.area ? ' · ' + m.area : '') + (trMtSt(m) === 'new' ? ' · not verified yet' : '') }; })); }
// Y4 · the schedule form: suggested master trainers for the topic (verified, specialty, area of the invited staff, named in requests)
function trMtRank(tkey, codes, named) {
  var F = scMasterFacilities || {}, cp = String(tkey || '').split('|')[0], tp = tkey && !trIsTopic(tkey) ? trForGap(cp) : '';
  return Object.keys(_tr.mts || {}).map(function (id) { var m = _tr.mts[id]; if (!m || m.off) return null; var sp = m.spec || [], hit = tkey && (sp.indexOf(tkey) >= 0 || (tp && sp.indexOf(tp) >= 0)), inA = 0;
    (codes || []).forEach(function (c) { var f = F[c] || {}; if ((m.block && f.block === m.block) || (!m.block && m.district && f.district === m.district) || (!m.block && !m.district && m.state && f.state === m.state)) inA++; });
    var sc = (trMtSt(m) === 'ok' ? 8 : 0) + (hit ? 6 : 0) + (named && named.indexOf(id) >= 0 ? 3 : 0) + Math.min(4, inA);
    return { id: id, m: m, hit: hit, inA: inA, named: named && named.indexOf(id) >= 0, sc: sc }; }).filter(function (x) { return x && (x.hit || x.named || x.inA); }).sort(function (a, b) { return b.sc - a.sc; });
}
function trMtSuggest(I, s) {
  try { if (!I.mt || !I.tkey) return; var host = I.mt.el.parentNode, box = document.createElement('div'); box.className = 'tr-mtc'; host.insertBefore(box, I.mt.el);
    var paint = function () { var tk = I.tkey.el.value, codes = scAsList((s || {}).facilities), named = trReqList().filter(function (q) { return q.tkey === tk && q.mt; }).map(function (q) { return q.mt; });
      var R = trMtRank(tk, codes, named).slice(0, 3); if (!R.length) { box.innerHTML = ''; return; }
      box.innerHTML = '<b style="font-size:12px">Suggested for this topic</b>' + R.map(function (r) { var m = r.m; return '<button type="button" data-id="' + gpE(r.id) + '" class="' + (I.mt.el.value === r.id ? 'on' : '') + '"><i></i><span><b>' + gpE(m.name) + '</b> · ' + gpE(m.role || '') + ' ' + trMtStHTML(m) + '<small>' + gpE([(m.spec || []).slice(0, 2).map(trSpecLabel).join(', '), m.langs, m.ytr != null ? 'trainer ' + m.ytr + ' yrs' : '', m.area || m.district].filter(Boolean).join(' · ') + (r.inA ? ' — ' + r.inA + (r.inA === 1 ? ' invited facility' : ' invited facilities') + ' in this area' : '') + (r.named ? ' · named in the request' : '') + (trMtSt(m) === 'new' ? ' — verify before choosing' : '')) + '</small></span></button>'; }).join('');
      box.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { I.mt.el.value = b.getAttribute('data-id'); paint(); }); }); };
    I.tkey.el.addEventListener('change', paint); I.mt.el.addEventListener('change', paint); paint();
  } catch (e) { console.warn('[TR] suggest', e); }
}
function trCatOptions() { return [{ value: '', label: 'Not a checklist training (an ordinary session)' }].concat(trCatalog().map(function (x) { return { value: x.value, label: x.label }; })).concat(TR_TOPICS.map(function (t) { return { value: 'tp:' + t[0], label: 'Topic · ' + t[1] }; })); }
function trCatLabel(k) { if (!k) return ''; if (trIsTopic(k)) return 'Topic · ' + trTopicName(k.slice(3)); var c = trCatalog().filter(function (x) { return x.value === k; })[0]; return c ? c.label : k; }
// ══ Y2 · Y3 · master trainers with specialty and experience ══
function trMtSt(m) { return !m ? '' : m.off ? 'off' : m.st === 'verified' ? 'ok' : 'new'; }
function trMtStHTML(m) { var k = trMtSt(m); return k === 'ok' ? '<span class="tr-chip ok">Verified</span>' : k === 'off' ? '<span class="tr-chip" style="background:#EEF2F0;color:#55665F">Retired</span>' : '<span class="tr-chip gov">Not verified yet</span>'; }
function trSpecOptions() { return TR_TOPICS.map(function (t) { return { value: 'tp:' + t[0], label: t[1] }; }).concat(trCatalog().map(function (x) { return { value: x.value, label: 'Mandated · ' + x.cp + ' ' + x.t }; })); }
function trSpecLabel(k) { if (trIsTopic(k)) return trTopicName(k.slice(3)); var c = trCatalog().filter(function (x) { return x.value === k; })[0]; return c ? c.t : k; }
function trMtVerifyN() { return Object.keys(_tr.mts || {}).filter(function (id) { return trMtSt(_tr.mts[id]) === 'new'; }).length; }
async function trMtForm(id) {
  if (!trHS()) return; await trLoadMts(true);
  var m = id ? (_tr.mts || {})[id] || {} : {}, ph = id ? ((_tr.ph || {})[id] || '') : '', em = '';
  if (id) { try { em = (await fbGet('sc_mt_email/' + id)) || ''; } catch (e) {} }
  var v = await scDialog({ title: id ? (trMtSt(m) === 'new' ? 'Verify master trainer' : 'Edit master trainer') : 'Add a master trainer', icon: '🎓', wide: true, okLabel: id && trMtSt(m) !== 'new' ? 'Save' : (id ? 'Save as Verified' : 'Add master trainer'),
    message: id && trMtSt(m) === 'new' ? 'Added by ' + (m.by || 'an official') + (m.byRole ? ', ' + m.byRole : '') + '. Check and complete the experience, then save — they become Verified.' : 'Saved as Verified. Phone and email show only to HealSol.',
    fields: [
      { key: 'name', label: 'Name', required: true, value: m.name || '', maxLength: 80 },
      { key: 'role', label: 'Designation', required: true, value: m.desig || m.role || '', maxLength: 80, placeholder: 'e.g. Medical Officer' },
      { key: 'place', label: 'Place of work', value: m.place || '', maxLength: 80, placeholder: 'e.g. Bah CHC' },
      { key: 'state', label: 'State', value: m.state || '', maxLength: 40 },
      { key: 'district', label: 'District', value: m.district || '', maxLength: 40 },
      { key: 'block', label: 'Block (optional)', value: m.block || '', maxLength: 40 },
      { key: 'spec', label: 'Specialty · tick all that apply', type: 'checklist', value: m.spec || [], options: trSpecOptions() },
      { key: 'yph', label: 'Years in public health', type: 'number', min: 0, value: m.yph != null ? m.yph : '' },
      { key: 'ytr', label: 'Years as a trainer', type: 'number', min: 0, value: m.ytr != null ? m.ytr : '' },
      { key: 'langs', label: 'Languages', value: m.langs || 'Hindi, English', maxLength: 80 },
      { key: 'certs', label: 'Certifications and ToT courses', type: 'textarea', value: m.certs || '', maxLength: 300, placeholder: 'e.g. NQAS internal assessor (NHSRC, 2023) · SBA ToT (SIHFW, 2021)' },
      { key: 'phone', label: 'Phone', type: 'tel', value: ph, maxLength: 16 },
      { key: 'email', label: 'Email (optional)', type: 'email', value: em, maxLength: 120 }
    ],
    validate: function (x) { if (x.phone && !/^[0-9+ -]{6,16}$/.test(x.phone)) return 'Check the phone number (digits, spaces, + or -).'; if (x.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x.email)) return 'Check the email.'; if (!(x.spec || []).length) return 'Tick at least one specialty.'; return null; } });
  if (!v) return;
  var key = id || db.ref('x').push().key, at = rqNow(), up = {};
  up['sc_master_trainers/' + key] = scClean(Object.assign({}, m, { name: v.name, role: v.role + (v.place ? ', ' + v.place : ''), desig: v.role, place: v.place || null, state: v.state || null, district: v.district || null, block: v.block || null,
    area: v.block ? v.block + ' block' : (v.district || v.state || ''), spec: v.spec, yph: v.yph === '' ? null : +v.yph, ytr: v.ytr === '' ? null : +v.ytr, langs: v.langs || null, certs: v.certs || null,
    st: 'verified', vBy: 'HealSol Academy', vAt: at, at: m.at || at, by: m.by || 'HealSol Academy', byRole: m.byRole || 'HealSol', byDist: m.byDist || null, off: m.off || null }));
  up['sc_mt_phone/' + key] = v.phone || null; up['sc_mt_email/' + key] = v.email || null;
  try { await db.ref().update(up); } catch (e) { showToast('Could not save — check the internet and try again.', 'err'); return; }
  showToast(id ? 'Saved — verified.' : 'Master trainer added.', 'ok'); _tr.mts = null; trMtPaint();
}
async function trMtPaint() {
  var box = document.getElementById('tr-mts'); if (!box) return; await trLoadMts(true); box = document.getElementById('tr-mts'); if (!box) return;
  var f = _tr.mf || (_tr.mf = { q: '', sp: '', st: '', s: '' }), ses = {}; trLiveList().forEach(function (x) { if (x.mt) ses[x.mt] = (ses[x.mt] || 0) + 1; });
  var all = Object.keys(_tr.mts || {}).map(function (id) { return Object.assign({ id: id }, _tr.mts[id]); });
  var L = all.filter(function (m) { var q = f.q.toLowerCase(); return (!q || (String(m.name) + ' ' + m.role + ' ' + (m.area || '') + ' ' + (m.district || '')).toLowerCase().indexOf(q) >= 0) && (!f.sp || (m.spec || []).indexOf(f.sp) >= 0) && (!f.st || m.state === f.st) && (!f.s || trMtSt(m) === f.s); })
    .sort(function (a, b) { var o = { new: 0, ok: 1, off: 2 }; return (o[trMtSt(a)] - o[trMtSt(b)]) || String(a.name).localeCompare(String(b.name)); });
  var sts = hlUniqSafe(all.map(function (m) { return m.state; })), sps = trSpecOptions().filter(function (o) { return all.some(function (m) { return (m.spec || []).indexOf(o.value) >= 0; }); });
  var sel = function (k, all0, opts) { return '<select onchange="_tr.mf.' + k + '=this.value;trMtPaint()"><option value="">' + gpE(all0) + '</option>' + opts.map(function (o) { return '<option value="' + gpE(o.value) + '"' + (f[k] === o.value ? ' selected' : '') + '>' + gpE(o.label) + '</option>'; }).join('') + '</select>'; };
  box.innerHTML = '<div class="gp-info">Added by HealSol, or by State, District and Block officials when they ask for a session (those show as "Not verified yet" until HealSol checks them). HealSol contacts them to fix the date, share the content and co-host. Phone and email show only here.</div>'
    + '<div class="gp-filt tr-mtf"><input type="search" placeholder="Search name, place…" value="' + gpE(f.q) + '" onchange="_tr.mf.q=this.value;trMtPaint()">' + sel('sp', 'All specialties', sps) + sel('st', 'All states', sts.map(function (x) { return { value: x, label: x }; })) + sel('s', 'Status: all', [{ value: 'new', label: 'Not verified yet' }, { value: 'ok', label: 'Verified' }, { value: 'off', label: 'Retired' }]) + '</div>'
    + (L.length ? '<div class="gp-tw"><table class="gp-t"><thead><tr><th>Master trainer</th><th>Specialty</th><th>Experience</th><th>Area</th><th>Status</th><th>Sessions</th><th></th></tr></thead><tbody>' + L.map(function (m) { var ph = (_tr.ph || {})[m.id] || '', k = trMtSt(m);
      return '<tr' + (k === 'off' ? ' style="opacity:.55"' : k === 'new' ? ' style="background:#FFFBEB"' : '') + '><td><b>' + gpE(m.name) + '</b><small class="gp-sm">' + gpE(m.role || '') + '</small>' + (ph ? '<small class="gp-sm">Phone <a style="color:#1E6B5E;font-weight:600" href="tel:' + gpE(ph.replace(/[^0-9+]/g, '')) + '">' + gpE(ph) + '</a></small>' : '') + (k === 'new' ? '<small class="gp-sm">Added by ' + gpE((m.by || '') + (m.byRole ? ', ' + m.byRole : '')) + '</small>' : '') + '</td>'
        + '<td>' + ((m.spec || []).length ? gpE((m.spec || []).slice(0, 3).map(trSpecLabel).join(' · ') + ((m.spec || []).length > 3 ? ' +' + ((m.spec || []).length - 3) : '')) : '<small class="gp-sm">—</small>') + (m.langs ? '<small class="gp-sm">' + gpE(m.langs) + '</small>' : '') + '</td>'
        + '<td>' + (m.yph != null || m.ytr != null ? gpE((m.yph != null ? m.yph + ' yrs' : '') + (m.ytr != null ? ' · trainer ' + m.ytr + ' yrs' : '')) : '<small class="gp-sm">Not given yet</small>') + (m.certs ? '<small class="gp-sm">' + gpE(String(m.certs).slice(0, 60)) + '</small>' : '') + '</td>'
        + '<td>' + gpE(m.area || m.district || '—') + '<small class="gp-sm">' + gpE(m.state || '') + '</small></td><td>' + trMtStHTML(m) + '</td><td>' + (ses[m.id] || 0) + '</td><td class="gp-r">' + (k === 'off' ? '<button type="button" class="gp-btn o" onclick="trMtOff(\'' + gpJ(m.id) + '\',false)">Bring back</button>' : (k === 'new' ? '<button type="button" class="gp-btn" onclick="trMtForm(\'' + gpJ(m.id) + '\')">Verify</button>' : '<button type="button" class="gp-btn o" onclick="trMtForm(\'' + gpJ(m.id) + '\')">Edit</button>') + ' <button type="button" class="gp-btn o" onclick="trMtOff(\'' + gpJ(m.id) + '\',true)">Retire</button>') + '</td></tr>'; }).join('') + '</tbody></table></div>'
      : '<div class="nfo-empty sm">' + (all.length ? 'No master trainer matches these filters.' : 'No master trainers yet. Add one, or officials nominate them when they ask for a session.') + '</div>');
  try { var b = Array.prototype.slice.call(document.querySelectorAll('#hs-prog .hs-tabs button')).filter(function (x) { return /^Master trainers/.test(x.textContent); })[0], n = trMtVerifyN(); if (b) b.textContent = 'Master trainers' + (all.length ? ' · ' + all.length : '') + (n ? ' · ' + n + ' to verify' : ''); } catch (e) {}
}
function hlUniqSafe(L) { var o = {}; L.forEach(function (x) { if (x) o[x] = 1; }); return Object.keys(o).sort(); }
async function trMtOff(id, off) { try { await db.ref('sc_master_trainers/' + id + '/off').set(off ? true : null); } catch (e) { showToast('Could not save.', 'err'); return; } _tr.mts = null; trMtPaint(); }
function trTabCount() { try { var b = Array.prototype.slice.call(document.querySelectorAll('#hs-prog .hs-tabs button')).filter(function (x) { return /^Training demand/.test(x.textContent); })[0], n = trReqCount(); if (b) b.textContent = 'Training demand' + (n ? ' · ' + n + (n === 1 ? ' request' : ' requests') : ''); } catch (e) {} }
function trReqCount() { return trReqList().filter(function (q) { return q.st === 'asked'; }).length; }

// the live session card (HealSol): what it counts for, who asked, who attended
(function () {
  if (typeof scLiveCardHTML !== 'function') return; var o = scLiveCardHTML;
  scLiveCardHTML = function (s, canManage) { var h = o.apply(this, arguments);
    try { if (!canManage || !s || !s.tkey) return h;
      var Q = trReqList().filter(function (q) { return q.liveId === s.id; }), st = scLiveStatus(s), A = _tr.att[s.id], ay = 0, an = 0;
      if (st === 'ended' && !A && !_tr.attAt[s.id]) { _tr.attAt[s.id] = Date.now(); fbGet('sc_live_att/' + s.id).then(function (v) { _tr.att[s.id] = v || {}; scRenderLiveList(); }, function () {}); }
      if (A) Object.keys(A).forEach(function (c) { Object.keys(A[c] || {}).forEach(function (m) { if (A[c][m].a === 'y') ay++; else an++; }); });
      var x = '<div class="tr-lk"><b>Counts as training:</b> ' + gpE(s.tkeyT || trCatLabel(s.tkey)) + (s.mtName ? '<br><b>Master trainer:</b> ' + gpE(s.mtName) : '') + (Q.length ? '<br><b>Asked by:</b> ' + gpE(Q.map(function (q) { return (q.area || q.lvl) + ' · ' + q.n + ' staff'; }).join(' · ')) : '') + (st === 'ended' ? '<br><b>Attendance:</b> ' + (A ? ay + ' said "I attended" · ' + an + ' missed' : 'loading…') : '') + '</div>';
      return h.replace(/(<div class="scx-live-meta">[\s\S]*?<\/div>)/, '$1' + x); } catch (e) { return h; } };
})();

// ══ X5 · Staff: planned trainings, "Did you attend?" ══
function trMyTrainKeys() {   // this person's mandated trainings: key → y / n / null
  var o = {}; try { var code = choState.facilityCode, f = gpfF(), P = gpfP(), me = gpfMe(), role = gpfRole(), ctx = rqCtx(code, f, P), N = (typeof blsBaseN === 'function' ? blsBaseN() : 7);
    for (var di = 0; di < N; di++) { var d = scDayDef(f.progId, di); if (!d) continue;
      d.cps.forEach(function (cp, ci) { blsSlots(cp, f.clFlags).filter(function (s) { return s.ty === 'train' && blsOwnerOK(s.own, role, ctx.present); }).forEach(function (s) { (s.items || []).forEach(function (it, i) { var st = gpTrainState(P, me, f.progId, cp, di, ci, s, i); if (st !== 'x') o[cp.id + '|' + s.id + '|' + i] = st; }); }); }); } } catch (e) {}
  return o;
}
function trMySessions() {   // HealSol sessions linked to a training that this person can see
  var aud = null; try { aud = scLiveAudience(); } catch (e) {}
  return trLiveList().filter(function (s) { return s.tkey && scLiveVisible(s, aud); }).sort(function (a, b) { return String(a.startAt).localeCompare(String(b.startAt)); });
}
async function trMyAttLoad() {
  var code = choState.facilityCode, me = gpfMe(); if (!code || !me) return;
  var L = trMySessions().filter(function (s) { return scLiveStatus(s) === 'ended' && Date.now() - scLiveTimes(s).end < 14 * 864e5 && _tr.my[s.id] === undefined; });
  await Promise.all(L.map(function (s) { return fbGet('sc_live_att/' + s.id + '/' + code + '/' + me).then(function (v) { _tr.my[s.id] = v || null; }, function () { _tr.my[s.id] = null; }); }));
}
function trStaffHTML() {
  if (typeof appMode === 'undefined' || appMode !== 'cho') return ''; var me = gpfMe(), today = scTodayStr(), K = trMyTrainKeys(), up = [], ask = [];
  gpfList(true).forEach(function (d) { if (d.kind !== 'train' || !gpfMine(d) || d.st === 'done') return; var end = (d.gov || {}).to || d.due; if (end && end >= today) up.push({ kind: 'gov', d: d, at: d.due }); });
  trMySessions().forEach(function (s) { var st = scLiveStatus(s); if (!trIsTopic(s.tkey) && K[s.tkey] === undefined) return;
    if (st !== 'ended') { if (K[s.tkey] !== 'y') up.push({ kind: 'live', s: s, at: String(s.startAt).slice(0, 10) }); return; }
    if (Date.now() - scLiveTimes(s).end > 14 * 864e5 || _tr.my[s.id] !== null || K[s.tkey] === 'y') return; ask.push(s); });
  if (!up.length && !ask.length) return '';
  up.sort(function (a, b) { return String(a.at).localeCompare(String(b.at)); });
  var h = '<div class="nf-card gpf-card tr-my" id="tr-my">';
  if (up.length) h += '<div class="gpf-h"><b>' + gpE(gpT('My trainings · planned', 'मेरे प्रशिक्षण · तय')) + '</b></div>' + up.slice(0, 4).map(function (x) {
    if (x.kind === 'gov') { var d = x.d, g = d.gov || {}; return '<div class="tr-row"><span class="tr-chip gov">' + gpE(gpT('In person', 'प्रत्यक्ष')) + '</span><span><b>' + gpE(d.t) + '</b><small>' + gpE(gpDay(d.due) + (g.to && g.to !== d.due ? ' – ' + gpDay(g.to) : '') + (g.time ? ' · ' + g.time : '')) + '</small><small>' + gpE(d.place || '') + '</small><small>' + gpE(gpT('Run by the ', '') + trLvlTxt(g.lvl || gpfLevel(d)) + gpT('', ' द्वारा') + ' · ' + gpT('counts for ', 'गिना जाएगा: ') + d.cp) + '</small></span></div>'; }
    var s = x.s, live = scLiveStatus(s) === 'live';
    return '<div class="tr-row"><span class="tr-chip ' + (live ? 'ok' : 'on') + '">' + gpE(live ? gpT('● Live now', '● अभी लाइव') : gpT('Online', 'ऑनलाइन')) + '</span><span><b>' + gpE(s.title || trKeyName(s.tkey, s.tkeyT)) + '</b><small>' + gpE(trDT(s.startAt) + ' · ' + scLivePlatform(s.link).label) + '</small><small>' + gpE('HealSol Academy' + (s.mtName ? gpT(' · with ', ' · साथ में ') + s.mtName : '') + (live ? '' : gpT(' · Join appears 10 min before', ' · जुड़ें बटन 10 मिनट पहले'))) + '</small></span>' + (live ? '<button type="button" class="tr-join" onclick="scJoinLive(\'' + gpJ(s.id) + '\')">' + gpE(gpT('Join', 'जुड़ें')) + '</button>' : '') + '</div>'; }).join('');
  if (ask.length) h += ask.slice(0, 2).map(function (s) { return '<div class="tr-ask"><b>' + gpE(gpT('Did you attend "', 'क्या आपने "') + (s.title || trKeyName(s.tkey, s.tkeyT)) + gpT('"?', '" में भाग लिया?')) + '</b><small>' + gpE(trIsTopic(s.tkey) ? gpT('HealSol Academy · ', 'HealSol Academy · ') + trDT(s.startAt) : gpT('Yes marks it done on your checklist (', 'हाँ से यह आपकी चेकलिस्ट (') + String(s.tkey).split('|')[0] + gpT('). Your Supervisor sees it.', ') पर पूरा होगा। सुपरवाइज़र देखेंगे।')) + '</small><div class="gpf-acts"><button type="button" onclick="trLiveAnswer(\'' + gpJ(s.id) + '\',\'y\',this)">' + gpE(gpT('I attended', 'मैंने भाग लिया')) + '</button><button type="button" class="o" onclick="trLiveAnswer(\'' + gpJ(s.id) + '\',\'n\',this)">' + gpE(gpT('I missed it', 'छूट गया')) + '</button></div></div>'; }).join('');
  return h + '</div>';
}
async function trLiveAnswer(id, a, btn) {
  var s = (_scLive || {})[id], code = choState.facilityCode, me = gpfMe(); if (!s || !code || !me) return; if (btn) btn.disabled = true;
  var rec = { a: a, at: rqNow(), name: choState.staffName || '', role: gpfRole() };
  try { await db.ref('sc_live_att/' + id + '/' + code + '/' + me).set(rec); } catch (e) { if (btn) btn.disabled = false; showToast(gpT('Could not save — check the internet and try again.', 'सेव नहीं हुआ — इंटरनेट जाँचकर फिर कोशिश करें।'), 'err'); return; }
  _tr.my[id] = rec;
  if (a === 'y' && !trIsTopic(s.tkey)) { var x = gpfSelfItem(s.tkey, true); if (x) { _gpfS = { x: x, k: 'train', src: '', note: '', date: String(s.startAt).slice(0, 10) > scTodayStr() ? scTodayStr() : trIstDate(s.startAt), place: ('HealSol Academy live session · ' + (s.title || '')).slice(0, 100) }; await gpfSelfSave(null); } }
  else showToast(a === 'y' ? gpT('Thank you — marked attended.', 'धन्यवाद — उपस्थित दर्ज।') : gpT('Noted. The training stays open for the next session.', 'नोट किया। अगले सत्र के लिए प्रशिक्षण खुला रहेगा।'), 'ok');
  gpfTodayPaint();
}
function trIstDate(iso) { try { return new Date(Date.parse(iso) + 5.5 * 3600e3).toISOString().slice(0, 10); } catch (e) { return scTodayStr(); } }
// a government training this person was invited to: after its date — I attended / I missed it
async function trGovAnswer(id, a, btn) {
  var code = choState.facilityCode, d = (_gpf.dec || {})[id], me = gpfMe(); if (!d) return; if (btn) btn.disabled = true;
  if (a === 'y') { var x = gpfSelfItem(d.gkey || d.tkey, true); if (!x) { if (btn) btn.disabled = false; return; } _gpfS = { x: x, k: 'train', src: '', note: '', date: d.due > scTodayStr() ? scTodayStr() : d.due, place: String(d.place || '').slice(0, 100) }; await gpfSelfSave(null);
    if (_gpfS) { if (btn) btn.disabled = false; return; }   // not saved (the message was shown)
    var rx = { at: rqNow(), by: choState.staffName || '', mob: me, fixed: true, note: 'Attended the training' + (d.place ? ' at ' + d.place : '') };
    try { await db.ref('sc_gd/' + code + '/' + id).update({ st: 'done', rx: rx }); d.st = 'done'; d.rx = rx; } catch (e) {}
    gpfTodayPaint(); return; }
  try { await db.ref('sc_gd/' + code + '/' + id + '/miss/' + me).set(rqNow()); } catch (e) { if (btn) btn.disabled = false; showToast(gpT('Could not save.', 'सेव नहीं हुआ।'), 'err'); return; }
  (d.miss = d.miss || {})[me] = rqNow(); showToast(gpT('Noted. The training stays open for the next one.', 'नोट किया। अगले प्रशिक्षण के लिए खुला रहेगा।'), 'ok'); gpfTodayPaint();
}
(function () {
  if (typeof gpfMsgHTML === 'function') { var om = gpfMsgHTML;
    gpfMsgHTML = function (d, opts) { var h = om.apply(this, arguments);
      try { if (!d || d.kind !== 'train' || !gpfMine(d) || d.st === 'done' || d.st === 'received') return h; var me = gpfMe(), end = (d.gov || {}).to || d.due, today = scTodayStr();
        if (!end || end > today) return h;
        var acts = (d.miss || {})[me] ? '<span class="gpf-who">' + gpE(gpT('You said you missed it — it stays open for the next training.', 'आपने बताया कि छूट गया — अगले प्रशिक्षण के लिए खुला है।')) + '</span>'
          : '<div class="gpf-acts"><b style="flex-basis:100%;font-size:12.5px">' + gpE(gpT('Did you attend?', 'क्या आपने भाग लिया?')) + '</b><button type="button" onclick="trGovAnswer(\'' + gpJ(d.id) + '\',\'y\',this)">' + gpE(gpT('I attended', 'मैंने भाग लिया')) + '</button><button type="button" class="o" onclick="trGovAnswer(\'' + gpJ(d.id) + '\',\'n\',this)">' + gpE(gpT('I missed it', 'छूट गया')) + '</button></div>';
        var i = Math.max(h.lastIndexOf('<div class="gpf-acts">'), h.lastIndexOf('<span class="gpf-ok">'), h.lastIndexOf('<span class="gpf-who">'));
        return (i > 0 ? h.slice(0, i) : h.slice(0, h.length - 6)) + acts + '</div>'; } catch (e) { return h; } }; }
  if (typeof gpfList === 'function') { var ol = gpfList;   // a training already "Noted" stays on Today until the person says whether they attended (up to 14 days after it)
    gpfList = function (all) { var L = ol.apply(this, arguments); if (all) return L;
      try { var have = {}, me = gpfMe(), today = scTodayStr(), from = hsAddDaysSafe(today, -14); L.forEach(function (d) { have[d.id] = 1; });
        ol(true).forEach(function (d) { if (have[d.id] || d.kind !== 'train' || !gpfMine(d) || d.st === 'done') return; var end = (d.gov || {}).to || d.due; if (end && end <= today && end >= from && !(d.miss || {})[me]) L.unshift(d); }); } catch (e) {}
      return L; }; }
  if (typeof gpfTodayHTML === 'function') { var ot = gpfTodayHTML;
    gpfTodayHTML = function () { var h = ot.apply(this, arguments), x = ''; try { x = trStaffHTML(); } catch (e) {} if (!x) return h; return h ? h.replace(/^<div id="gpf-today">/, '<div id="gpf-today">' + x) : '<div id="gpf-today">' + x + '</div>'; }; }
  if (typeof nfRenderToday === 'function') { var on = nfRenderToday;
    nfRenderToday = function () { var r = on.apply(this, arguments);
      try { if (appMode === 'cho' && choState.facilityCode && !_tr.staffLd) { _tr.staffLd = 1; Promise.resolve(typeof scLoadLive === 'function' ? scLoadLive() : null).then(trMyAttLoad).then(function () { _tr.staffLd = 0; gpfTodayPaint(); }, function () { _tr.staffLd = 0; }); } } catch (e) {}
      return r; }; }
})();
