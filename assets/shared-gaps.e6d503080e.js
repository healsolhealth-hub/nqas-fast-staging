// ══════════════════════════════════════════════════════════════
// GAPS BY TYPE · DECISIONS · TRAININGS (9 Dec 2026, design "Gap categories and decisions", approved 9 Dec)
//  • every line of the Sub-Centre checklist has a type (line card t) → 8 gap types; HR = lines of "Human Resources"
//    checkpoints; training lines (t: train, C-020 … C-023) are the mandated trainings, tracked on their own
//  • a gap = a line (or a list item) whose current answer is not met: the newest of baseline → fix → end-line
//  • District Admin / MOIC block logins with "can decide" (HealSol sets it) decide on a gap for one or more facilities:
//    sc_gd/{code}/{id} = {cat, kind, cp, sid, j, t, gkey, due, msg, msgHi, by, byId, byRole, at, grp, st, mobs}
//    It goes straight to the facility (staff who answer the line, the CHO); the Supervisor and Champion see it.
// ══════════════════════════════════════════════════════════════
var GP_CATS = [
  ['drug', 'Drugs & consumables', 'दवाएँ और सामग्री', '#B42318', '#FDECEC'],
  ['dx', 'Diagnostics', 'जाँच', '#C2410C', '#FBE7DD'],
  ['equip', 'Equipment', 'उपकरण', '#92400E', '#F6EBDD'],
  ['infra', 'Infrastructure & display', 'भवन और प्रदर्शन', '#0F766E', '#E0F1EE'],
  ['hr', 'HR · staff in post', 'मानव संसाधन', '#7C3AED', '#F3EEFE'],
  ['know', 'Knowledge & skills', 'ज्ञान और कौशल', '#2563EB', '#E3EBFD'],
  ['rec', 'Records & reporting', 'रिकॉर्ड और रिपोर्टिंग', '#475569', '#EEF2F7'],
  ['pat', 'Patient & community', 'मरीज़ और समुदाय', '#BE185D', '#FCE7F1']];
var GP_UP = { drug: 1, dx: 1, equip: 1, infra: 1, hr: 1 };   // usually needs the Block / District
var GP_KIND = { supply: ['Supply by a date', 'तारीख़ तक आपूर्ति'], fac: ['Facility to fix', 'केंद्र स्वयं सुधारे'], train: ['Training on a date', 'तारीख़ पर प्रशिक्षण'], up: ['Sent up', 'ऊपर भेजा'], no: ['Not possible now', 'अभी संभव नहीं'], self: ['Arranged by the facility', 'केंद्र ने व्यवस्था की'] };
var _gp = { blk: '', cat: '', tab: 'types', dec: {}, at: {}, cache: {}, can: null, sel: {} };
function gpHi() { return typeof _appLang !== 'undefined' && _appLang === 'hi'; }
function gpT(en, hi) { return gpHi() && hi ? hi : en; }
function gpFs(n) { return gpT(n === 1 ? ' facility' : ' facilities', ' केंद्र'); }
function gpE(s) { return scEsc(s == null ? '' : String(s)); }
function gpJ(s) { return scJs(String(s == null ? '' : s)); }
function gpCat(k) { return GP_CATS.filter(function (c) { return c[0] === k; })[0] || GP_CATS[6]; }
function gpCatName(k) { var c = gpCat(k); return gpT(c[1], c[2]); }

// ── the type of a line ──
function gpCatOf(s, cp) {
  var t = s.ty || ''; if (t === 'train') return 'train';
  if (s.kind === 'mcq' || t === 'know' || t === 'do' || t === 'use') return 'know';
  var cid = String(cp && cp.id || '');
  // Standard C on the Sub-Centre list: C-001 to C-011 are rooms, water, power, fire and IT (Infrastructure); HR is staffing only
  if (/^C-0(0\d|1[01])$/.test(cid)) return 'infra';
  if (cp && (cp.svc === 'Human Resources' || (typeof nfCcOf === 'function' && nfCcOf(cp).indexOf('Human Resources') >= 0))) return 'hr';
  if (t === 'drug' || t === 'stock') return 'drug'; if (t === 'tests') return 'dx'; if (t === 'equip') return 'equip';
  if (t === 'disp' || t === 'obs' || t === 'avail') return 'infra'; if (t === 'client' || t === 'people') return 'pat';
  if (!t) { var m = String(s.m || ''); if (/OB/.test(m)) return 'infra'; if (/PI/.test(m)) return 'pat'; if (/SI/.test(m)) return 'know'; }
  return 'rec';
}
// short gap name for a non-list line (data/sc/gap-names.js); the question stays as q
function gpGapName(s) { var g = typeof SC_GAP !== 'undefined' && s && SC_GAP[s.key]; return g ? String(gpHi() && g[1] ? g[1] : g[0]) : ''; }
function gpRouteOf(s, cat) { var L = null; try { L = blsLC(s.key); } catch (e) {} var r = L && L.r; if (s.kind === 'mcq') return 'L'; if (r) return r; return GP_UP[cat] ? 'A' : cat === 'know' ? 'L' : cat === 'pat' ? 'P' : 'R'; }
function gpIsSc(f) { return !!f && !f.migratedTo && (!f.type || f.type === 'sc'); }

// ── every line and list item of a facility: baseline and now ──
function gpFac(code, P0, f0) {
  var F = (typeof scMasterFacilities !== 'undefined' && scMasterFacilities) || {}, f = f0 || F[code]; if (!gpIsSc(f)) return null;
  var P = P0 || ((typeof scMasterProgress !== 'undefined' && scMasterProgress) || {})[code] || {};
  var sig = Object.keys(P).map(function (m) { return m + ':' + Object.keys(P[m] || {}).map(function (k) { var r = P[m][k] || {}; return k + (r.updatedAt || r.ts || '') + (r.fx ? JSON.stringify(r.fx).length : 0); }).join(','); }).join(';');
  var C = _gp.cache[code]; if (C && C.sig === sig && C.lang === gpHi()) return C.v;
  var ctx = rqCtx(code, f, P), items = [], N = (typeof blsBaseN === 'function' ? blsBaseN() : 7);
  for (var di = 0; di < N; di++) { var d = scDayDef(f.progId, di); if (!d) continue;
    d.cps.forEach(function (cp, ci) {
      var L; try { L = imfLines(ctx, cp); } catch (e) { return; }
      var E = {}; Object.keys(P).forEach(function (m) { var r = (P[m] || {})['day_' + (49 + di)]; if (r && r.taskDone && r.blAns) { var A = cOf(r.blAns, ci) || {}; Object.keys(A).forEach(function (sid) { E[sid] = A[sid]; }); } });
      L.S.forEach(function (s) {
        var x = L.st[s.id], raw = E[s.id] !== undefined ? E[s.id] : x.nraw, braw = x.raw, cat = gpCatOf(s, cp), route = gpRouteOf(s, cat);
        var owners = Object.keys(ctx.staff || {}).filter(function (m) { var st = ctx.staff[m] || {}; return !st.disabled && blsOwnerOK(s.own, st.role, ctx.present); });
        var base = { code: code, cp: cp, ci: ci, di: di, s: s, sid: s.id, cat: cat, route: route, owners: owners, fixedAt: x.at || '', endline: E[s.id] !== undefined };
        if (s.kind === 'list') {
          (s.items || []).forEach(function (it, i) {
            var sb = braw != null ? blsItemState(s, String(braw), i) : null, sn = raw != null ? blsItemState(s, String(raw), i) : null;
            if (sb === null && sn === null) return;
            items.push(Object.assign({}, base, { j: i, t: String(it.n || ''), q: rqLineText(s), was: sb === 'n', open: sn === 'n', why: sn === 'n' && typeof blsItemGap === 'function' ? blsItemGap(s, String(raw), i) : '' }));
          });
        } else {
          var vb = blsVal(s, braw), vn = blsVal(s, raw); if (vb === null && vn === null) return;
          var gn = gpGapName(s); items.push(Object.assign({}, base, { j: -1, t: gn || rqLineText(s), q: gn ? rqLineText(s) : '', was: vb !== null && vb < 0.9999, open: vn !== null && vn < 0.9999 }));
        }
      });
    }); }
  items.forEach(function (x) { x.gkey = x.cp.id + '|' + x.sid + '|' + x.j; });
  var v = { code: code, f: f, items: items };
  _gp.cache[code] = { sig: sig, lang: gpHi(), v: v };
  return v;
}

// ── decisions ──
async function gpLoadDec(codes, force) {
  await Promise.all(codes.map(function (c) { if (!force && _gp.dec[c] && Date.now() - (_gp.at[c] || 0) < 60000) return null;
    return fbGet('sc_gd/' + c).then(function (v) { _gp.dec[c] = v || {}; _gp.at[c] = Date.now(); }, function () { _gp.dec[c] = _gp.dec[c] || {}; }); }));
}
function gpDecOf(code, gkey) {   // the newest decision on this gap at this facility (closed ones left out)
  var D = _gp.dec[code] || {}, best = null;
  Object.keys(D).forEach(function (id) { var d = D[id]; if (!d || d.gkey !== gkey || d.st === 'closed') return; if (!best || String(d.at) > String(best.at)) best = Object.assign({ id: id }, d); });
  return best;
}
function gpSelfTxt(d) {   // what the facility did itself, without who
  var SL = { store: 'from the Block / District store', untied: 'untied fund', jas: 'JAS / RKS fund', donated: 'donated', other: 'borrowed / other' };
  return (d.src === 'learn' ? gpT('Learned at the facility', 'केंद्र पर सीखा') : d.src === 'rec' ? gpT('Records maintained', 'रिकॉर्ड रखा') : d.src === 'train' ? gpT('Attended training', 'प्रशिक्षण लिया') + (d.due ? ' ' + gpDay(d.due) : '') : gpT('Arranged by the facility', 'केंद्र ने व्यवस्था की') + (SL[d.src] ? ' · ' + SL[d.src] : ''));
}
function gpDecTxt(d) {
  if (!d) return '';
  if (d.kind === 'self') return gpSelfTxt(d) + ' · ' + (d.by || '') + (d.byRole ? ' (' + d.byRole + ')' : '');
  var k = d.kind, w = k === 'supply' ? gpT('Supply by ', 'आपूर्ति ') + gpDay(d.due) : k === 'train' ? gpT('Training ', 'प्रशिक्षण ') + gpDay(d.due) : k === 'fac' ? gpT('Facility to fix', 'केंद्र स्वयं सुधारे') : k === 'up' ? (d.to === 'state' ? gpT('Sent up to the State', 'राज्य को भेजा') : gpT('Sent up to the District', 'ज़िले को भेजा')) : gpT('Not possible now', 'अभी संभव नहीं');
  return w + ' · ' + (d.byRole || '');
}
function gpDay(iso) { if (!iso) return ''; try { return scFmtDate(iso); } catch (e) { return iso; } }
function gpStTxt(d) {
  var st = d && d.st; if (!st || st === 'open') return '';
  if (st === 'done' && d.rx && d.rx.early) return gpT('Arranged by the facility first', 'केंद्र ने पहले ही व्यवस्था की');
  return st === 'received' ? gpT('Received', 'मिल गया') : st === 'notyet' ? gpT('Not received yet', 'अभी नहीं मिला') : st === 'noted' ? gpT('Noted', 'नोट किया') : st === 'done' ? gpT('Done', 'हो गया') : '';
}
function gpLate(d) { return d && d.kind === 'supply' && d.due && d.st !== 'received' && d.due < scTodayStr(); }

// ── who may decide ──
function gpCanDecide() {
  if (typeof appMode !== 'undefined' && appMode === 'sc-admin') return true;
  try { return scIsDistrict() && !!(_scSup && _scSup.canDecide); } catch (e) { return false; }
}
// who may decide: the person's own setting ("Always" true / "Never" false) or, when not set, the role switch HealSol sets
function gpRoleKey(d) { var sc = (d || {}).scope; return sc === 'block' ? 'block' : sc === 'state' ? 'state' : 'district'; }
function gpIsState() { try { return scIsDistrict() && _scSup && _scSup.scope === 'state'; } catch (e) { return false; } }
function gpSlug(x) { return String(x || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
// 11 Dec 2026: where "Send up" goes — MOIC → District; District → the State when it has an active State login, else HealSol
function gpUpTo() { try { if (appMode === 'sc-admin' || gpIsState()) return ''; if (scIsDistrict() && _scSup.scope === 'block') return 'district'; return _gp.stateOn ? 'state' : 'healsol'; } catch (e) { return ''; } }
function gpUpName(to) { return to === 'district' ? gpT('District', 'ज़िला') : to === 'state' ? gpT('State', 'राज्य') : 'HealSol'; }
function gpUpForMe(d) { if (!d || d.kind !== 'up' || d.st === 'closed' || gpMineUp(d)) return false; try { if (appMode === 'sc-admin') return d.to === 'healsol' || d.to === 'state'; if (gpIsState()) return d.to === 'state'; if (scIsDistrict() && _scSup.scope !== 'block') return d.to === 'district'; } catch (e) {} return false; }
function gpCanBy(d, roles) { var v = (d || {}).canDecide; return v === true || (v !== false && !!(roles || {})[gpRoleKey(d)]); }
async function gpLoadCan() {
  try {
    if (_gp.roles == null || _gp.reCan) { var r = await fbGet('sc_gd_roles'); _gp.roles = r || {}; }
    if (scIsDistrict() && _scSup && _scSup.scope !== 'block' && _scSup.scope !== 'state' && (_gp.stateOn == null || _gp.reCan)) { var st = _scSup.state || (((scMasterFacilities || {})[(_scSup.facilities || [])[0]] || {}).state) || ''; _gp.stateOn = st ? (await fbGet('sc_state_on/' + gpSlug(st))) === true : false; }
    if (scIsDistrict() && _scSup && _scSup.id && (_scSup.canDecide == null || _gp.reCan)) { var v = await fbGet('sc_district_admins/' + _scSup.id + '/canDecide'); _scSup.canDecide = gpCanBy({ canDecide: v, scope: _scSup.scope }, _gp.roles); }
    _gp.reCan = 0;
  } catch (e) {}
}
function gpMeRole() { try { if (appMode === 'sc-admin') return 'HealSol Academy'; if (scIsDistrict()) return _scSup.scope === 'block' ? 'MOIC' + (_scSup.block ? ' ' + _scSup.block : '') : _scSup.scope === 'state' ? 'State Admin' + (_scSup.state ? ' · ' + _scSup.state : '') : 'District Admin'; } catch (e) {} return 'Supervisor'; }
function gpMeName() { try { return appMode === 'sc-admin' ? 'HealSol Academy' : ((_scSup || {}).name || ''); } catch (e) { return ''; } }

// ── the facilities in view ──
function gpFt0() { return (typeof _gp !== 'undefined' && _gp.ft) || 'sc'; }
function gpCodes() { var F = scMasterFacilities || {}; var L = []; try { L = scVisibleFacilityCodes(); } catch (e) {} var ft = (_gp && _gp.ft) || 'sc'; return L.filter(function (c) { return ft === 'sc' ? gpIsSc(F[c]) : (typeof gpTypeOf === 'function' && gpTypeOf(F[c]) === ft); }); }
function gpBlocks(codes) { var F = scMasterFacilities || {}, b = {}; codes.forEach(function (c) { var k = (F[c] || {}).block || ''; if (k) b[k] = (b[k] || 0) + 1; }); return Object.keys(b).sort(); }
function gpInBlk(c) { return !_gp.blk || ((scMasterFacilities || {})[c] || {}).block === _gp.blk; }

// everything for the view: per type, and the gaps grouped by item across facilities
function gpData() {
  var codes = gpCodes().filter(gpInBlk), T = {}, G = {}, facN = {};
  GP_CATS.forEach(function (c) { T[c[0]] = { open: 0, was: 0, facs: {}, blks: {}, need: 0, dec: 0 }; });
  codes.forEach(function (code) { var v = gpFac(code); if (!v) return; var blk = v.f.block || '';
    v.items.forEach(function (x) { if (x.cat === 'train' || (_gp.dpt && x.dept !== _gp.dpt)) return; var t = T[x.cat]; if (!t) return;
      if (x.was) t.was++;
      if (!x.open) return; t.open++; t.facs[code] = (t.facs[code] || 0) + 1; if (blk) t.blks[blk] = 1;
      var g = G[x.gkey] || (G[x.gkey] = { gkey: x.gkey, cat: x.cat, route: x.route, t: x.t, q: x.q || '', cp: x.cp, sid: x.sid, j: x.j, dept: x.dept || '', deptName: x.deptName || '', tkey: x.tkey || null, facs: {}, dec: {}, nodec: 0 });
      var d = gpDecOf(code, x.gkey); g.facs[code] = x; if (d) g.dec[code] = d; else g.nodec++; }); });
  var groups = Object.keys(G).map(function (k) { return G[k]; });
  groups.forEach(function (g) { var t = T[g.cat]; if (!t) return; var upd = Object.keys(g.dec).some(function (c) { return gpUpForMe(g.dec[c]); });
    g.needs = (GP_UP[g.cat] || g.route === 'A' || g.route === 'L') && (g.nodec > 0 || upd); g.upd = upd; if (g.needs) t.need++; else if (Object.keys(g.dec).length) t.dec++; });
  return { codes: codes, T: T, groups: groups };
}
function gpMineUp(d) { try { return d.byId === (_scSup || {}).id; } catch (e) { return false; } }   // what I sent up does not ask me again

// ══ District / MOIC / Supervisor / HealSol: the Gaps view ══
function gpRender() {
  var main = document.querySelector('#admin-app .admin-main'); if (!main) return;
  var box = document.getElementById('gp-view'); if (!box) { box = document.createElement('div'); box.id = 'gp-view'; box.dataset.nfv = 'gaps'; main.insertBefore(box, main.firstChild); }
  if (typeof appMode !== 'undefined' && appMode === 'sc-admin' && !_gp.adminLoaded) { box.innerHTML = '<div class="nfo-empty sm">' + gpE(gpT('Loading the Sub-Centres…', 'उप-केंद्र लोड हो रहे हैं…')) + '</div>'; return; }
  var all = gpCodes(), blks = gpBlocks(all), can = gpCanDecide();
  var nUp = (appMode === 'sc-admin' || gpIsState()) ? gpUpList().length : 0;
  var tabs = [['over', gpT('Overview', 'सारांश')]].concat(appMode === 'sc-admin' && typeof hlOfficialsHTML === 'function' ? [['off', 'Officials' + (hlAdminN() ? ' · ' + hlAdminN() : '')]] : []).concat(appMode === 'sc-admin' || gpIsState() ? [['up', (gpIsState() ? gpT('Sent up to the State', 'राज्य को भेजे गए') : gpT('Sent up to HealSol', 'HealSol को भेजे गए')) + ' · ' + nUp]] : []).concat([['types', gpT('Gaps by type', 'प्रकार अनुसार कमियाँ')]]).concat(gpFt0() !== 'sc' ? [['dept', gpT('By department', 'विभाग अनुसार')]] : []).concat([['train', gpT('Trainings', 'प्रशिक्षण')], ['sent', gpT('Decisions', 'निर्णय')]]);
  var h = '<div class="nfo-top"><div><h1>' + gpE(gpT('Gaps and decisions', 'कमियाँ और निर्णय')) + '</h1><small>' + gpE(all.length + (gpFt0() !== 'sc' ? ' ' + gpFtLab(all.length) + ' · ' : gpT(all.length === 1 ? ' Sub-Centre · ' : ' Sub-Centres · ', ' उप-केंद्र · ')) + gpMeRole() + (can ? gpT(' · can decide', ' · निर्णय ले सकते हैं') : gpT(' · view only', ' · केवल देखें'))) + '</small></div>'
    + '<button type="button" class="nfo-ic" title="Refresh" onclick="gpOpen(true)"><i class="ti ti-refresh"></i></button></div>';
  if (typeof hlTopHTML === 'function') h += hlTopHTML();
  if (typeof gpdTypeChipsHTML === 'function') h += gpdTypeChipsHTML();   // 21 Dec 2026: Sub-Centres · UPHC · PHC · CHC
  if (_gp.ldt) { box.innerHTML = h + '<div class="nfo-empty sm">' + gpE(gpT('Loading the department cards…', 'विभाग कार्ड लोड हो रहे हैं…')) + '</div>'; return; }   // 11 Dec 2026: HealSol "See as" · reminders from HealSol for officials
  if (blks.length > 1) h += '<div class="gp-chips"><button type="button" class="' + (!_gp.blk ? 'on' : '') + '" onclick="_gp.blk=\'\';if(window._gpo)_gpo.fac=\'\';gpRender()">' + gpE(gpT('All blocks', 'सभी ब्लॉक')) + '</button>' + blks.map(function (b) { return '<button type="button" class="' + (_gp.blk === b ? 'on' : '') + '" onclick="_gp.blk=\'' + gpJ(b) + '\';if(window._gpo)_gpo.fac=\'\';gpRender()">' + gpE(b) + '</button>'; }).join('') + '</div>';
  h += '<div class="gp-tabs">' + tabs.map(function (t) { return '<button type="button" class="' + (_gp.tab === t[0] ? 'on' : '') + '" onclick="_gp.tab=\'' + t[0] + '\';_gp.cat=\'\';_gp.pg=1;if(window._gpo)_gpo.fac=\'\';gpRender()">' + gpE(t[1]) + '</button>'; }).join('') + '</div>';
  if (!can) h += '<div class="gp-info gp-vo"><i class="ti ti-lock"></i> ' + gpE(gpT('View only. The Decide and Organise buttons appear when HealSol turns on "can decide" for your login. After that, tap refresh ↻. You can still ask HealSol for a training session.', 'केवल देखें। HealSol आपके लॉगिन के लिए "निर्णय ले सकते हैं" चालू करेगा, तब Decide और Plan a batch बटन दिखेंगे। फिर ↻ दबाएँ।')) + '</div>';
  if (_gp.tab === 'over' && typeof gpOverHTML === 'function') h += gpOverHTML();
  else if (_gp.tab === 'train') h += gpFt0() !== 'sc' && typeof gpdTrainHTML === 'function' ? gpdTrainHTML(gpCodes().filter(gpInBlk), can) : gpTrainHTML();
  else if (_gp.tab === 'dept' && typeof gpdDeptTabHTML === 'function') h += gpdDeptTabHTML();
  else if (_gp.tab === 'off' && typeof hlOfficialsHTML === 'function') h += hlOfficialsHTML();
  else if (_gp.tab === 'sent') h += gpSentHTML();
  else if (_gp.tab === 'up') h += gpUpHTML(can);
  else if (_gp.cat) h += (typeof gpdDeptFilterHTML === 'function' ? gpdDeptFilterHTML() : '') + gpCatHTML(_gp.cat, can);
  else h += (typeof gpdDeptFilterHTML === 'function' ? gpdDeptFilterHTML() : '') + gpTypesHTML(can);
  if (typeof appMode !== 'undefined' && appMode === 'sc-admin') h += gpWhoHTML();
  box.innerHTML = h; box.classList.toggle('hl-hs', typeof appMode !== 'undefined' && appMode === 'sc-admin');
}
function gpTypesHTML(can) {
  var D = gpData(), T = D.T, tot = 0, was = 0; GP_CATS.forEach(function (c) { tot += T[c[0]].open; was += T[c[0]].was; });
  var h = '<p class="gp-sub">' + gpE(D.codes.length + gpFs(D.codes.length) + ' · ' + tot + gpT(' open gaps · baseline ', ' खुली कमियाँ · बेसलाइन ') + was) + '</p><div class="gp-grid">';
  GP_CATS.forEach(function (c) { var t = T[c[0]], nf = Object.keys(t.facs).length, nb = Object.keys(t.blks).length, pct = t.was ? Math.max(0, Math.min(100, Math.round(t.open * 100 / t.was))) : (t.open ? 100 : 0);
    var chip = GP_UP[c[0]] || c[0] === 'know' ? (t.need ? '<span class="gp-st r">' + gpE(t.need + (c[0] === 'know' ? gpT(' topics need training', ' विषय · प्रशिक्षण चाहिए') : gpT(' items need a decision', ' पर निर्णय बाकी'))) + '</span>' : t.open ? '<span class="gp-st g">' + gpE(gpT('All decided', 'सभी पर निर्णय')) + '</span>' : '') : (t.open ? '<span class="gp-st n">' + gpE(gpT('Facility fixes', 'केंद्र स्वयं सुधारे')) + '</span>' : '');
    h += '<button type="button" class="gp-card" style="--c:' + c[3] + ';--l:' + c[4] + '" onclick="_gp.cat=\'' + c[0] + '\';_gp.pg=1;gpRender()"><i class="gp-band"></i><span class="gp-cn">' + gpE(gpT(c[1], c[2])) + '</span><span class="gp-num"><b>' + t.open + '</b><small>' + gpE(gpT('open · was ', 'खुली · पहले ') + t.was) + '</small></span><span class="gp-bar"><i style="width:' + pct + '%"></i></span><small class="gp-fn">' + gpE(nf + gpFs(nf) + (nb ? ' · ' + nb + gpT(nb === 1 ? ' block' : ' blocks', ' ब्लॉक') : '')) + '</small>' + chip + '</button>'; });
  h += '</div>';
  var a = 0, l = 0, f = 0; D.groups.forEach(function (g) { var n = Object.keys(g.facs).length; if (g.route === 'A') a += n; else if (g.route === 'L') l += n; else f += n; });
  h += '<div class="gp-who"><b>' + gpE(gpT('Who has to act', 'किसे करना है')) + '</b><span><b>' + gpE(gpT('Arrange', 'व्यवस्था')) + '</b> ' + a + gpE(gpT(' · Block / District', ' · ब्लॉक / ज़िला')) + '</span><span><b>' + gpE(gpT('Learn', 'सीखना')) + '</b> ' + l + gpE(gpT(' · training', ' · प्रशिक्षण')) + '</span><span><b>' + gpE(gpT('Record / Practise', 'दर्ज / अभ्यास')) + '</b> ' + f + gpE(gpT(' · the facility', ' · केंद्र')) + '</span>'
    + '<button type="button" class="gp-lnk" onclick="gpXlsx(this)"><i class="ti ti-download"></i> ' + gpE(gpT('Needs list (Excel)', 'ज़रूरतों की सूची (Excel)')) + '</button></div>';
  var CO = {}; GP_CATS.forEach(function (c, i) { CO[c[0]] = i; });
  var need = D.groups.filter(function (g) { return g.needs; }).sort(function (x, y) { return (y.upd - x.upd) || (CO[x.cat] - CO[y.cat]) || (Object.keys(y.facs).length - Object.keys(x.facs).length); });
  h += '<h2 class="gp-h2" id="gp-need">' + gpE(gpT('Needs a decision', 'निर्णय बाकी') + ' · ' + need.length) + '</h2>';
  if (!need.length) return h + '<div class="nfo-empty sm">' + gpE(gpT('Nothing waits for a decision.', 'कोई निर्णय बाकी नहीं।')) + '</div>';
  h += gpFiltHTML(need, true); var L = gpFilt(need, true);
  return h + gpPaged(L, function (P) { return gpGroupTable(P, can, true); });
  return h;
}
// filters for the item tables: facility (and gap type on the needs list), 15 rows at a time
function gpFilt(list, byType) { return list.filter(function (g) { return (!_gp.fFac || g.facs[_gp.fFac]) && (!byType || !_gp.fCat || g.cat === _gp.fCat); }); }
function gpFiltHTML(list, byType) {
  var F = scMasterFacilities || {}, fc = {}; list.forEach(function (g) { if (byType && _gp.fCat && g.cat !== _gp.fCat) return; Object.keys(g.facs).forEach(function (c) { fc[c] = (fc[c] || 0) + 1; }); });
  var codes = Object.keys(fc).sort(function (a, b) { return String((F[a] || {}).name || a).localeCompare(String((F[b] || {}).name || b)); });
  if (_gp.fFac && !fc[_gp.fFac]) codes.unshift(_gp.fFac);
  var h = '<div class="gp-filt"><label>' + gpE(gpT('Facility', 'केंद्र')) + ' <select onchange="_gp.fFac=this.value;_gp.pg=1;gpRender()"><option value="">' + gpE(gpT('All facilities', 'सभी केंद्र')) + ' (' + codes.length + ')</option>'
    + codes.map(function (c) { return '<option value="' + gpE(c) + '"' + (_gp.fFac === c ? ' selected' : '') + '>' + gpE(((F[c] || {}).name || c) + ((F[c] || {}).block ? ' · ' + F[c].block : '') + ' (' + (fc[c] || 0) + ')') + '</option>'; }).join('') + '</select></label>';
  if (byType) { var ct = {}; list.forEach(function (g) { if (!_gp.fFac || g.facs[_gp.fFac]) ct[g.cat] = (ct[g.cat] || 0) + 1; });
    var all = Object.keys(ct).reduce(function (n, k) { return n + ct[k]; }, 0);
    h += '<div class="gp-chips"><button type="button" class="' + (!_gp.fCat ? 'on' : '') + '" onclick="_gp.fCat=\'\';_gp.pg=1;gpRender()">' + gpE(gpT('All types', 'सभी प्रकार') + ' ' + all) + '</button>'
      + GP_CATS.filter(function (c) { return ct[c[0]]; }).map(function (c) { return '<button type="button" class="' + (_gp.fCat === c[0] ? 'on' : '') + '" onclick="_gp.fCat=\'' + c[0] + '\';_gp.pg=1;gpRender()"><i class="gp-dot" style="background:' + c[3] + '"></i>' + gpE(gpT(c[1], c[2]).split(' ')[0] + ' ' + ct[c[0]]) + '</button>'; }).join('') + '</div>'; }
  return h + '</div>';
}
function gpPaged(L, draw) {
  if (!L.length) return '<div class="nfo-empty sm">' + gpE(gpT('Nothing for this filter.', 'इस फ़िल्टर में कुछ नहीं।')) + '</div>';
  var n = Math.min(L.length, 15 * (_gp.pg || 1));
  return draw(L.slice(0, n)) + '<div class="gp-more"><small class="gp-sm">' + gpE(gpT('Showing ', 'दिख रहे ') + n + gpT(' of ', ' / ') + L.length) + '</small>' + (n < L.length ? '<button type="button" class="gp-btn o" onclick="_gp.pg=(_gp.pg||1)+1;gpRender()">' + gpE(gpT('Show 15 more', '15 और दिखाएँ')) + '</button>' : '') + '</div>';
}
function gpFacList(codes) { var F = scMasterFacilities || {}; var n = codes.map(function (c) { return String((F[c] || {}).name || c).replace(/^(Demo )?(AAM-)?(SC|HSC)[- ]*/i, ''); }); return n.slice(0, 4).join(', ') + (n.length > 4 ? ' +' + (n.length - 4) : ''); }
function gpBlkTxt(codes) { var F = scMasterFacilities || {}, b = {}; codes.forEach(function (c) { var k = (F[c] || {}).block || '—'; b[k] = (b[k] || 0) + 1; }); return Object.keys(b).map(function (k) { return k + ' ' + b[k]; }).join(' · '); }
function gpGroupTable(list, can, needMode) {
  return '<div class="gp-tw"><table class="gp-t"><thead><tr><th>' + gpE(gpT('Item', 'मद')) + '</th><th>' + gpE(gpT('Type', 'प्रकार')) + '</th><th>' + gpE(gpT('Facilities', 'केंद्र')) + '</th><th>' + gpE(gpT('Blocks', 'ब्लॉक')) + '</th><th>' + gpE(gpT('Decision', 'निर्णय')) + '</th><th></th></tr></thead><tbody>'
    + list.map(function (g) { var cs = Object.keys(g.facs), c = gpCat(g.cat), dk = Object.keys(g.dec), d0 = dk.length ? g.dec[dk[0]] : null;
      var rx = dk.filter(function (k) { return g.dec[k].st === 'received' || g.dec[k].st === 'done'; }).length, late = dk.filter(function (k) { return gpLate(g.dec[k]); }).length;
      var dtxt = g.upd ? '<span class="gp-st v">' + gpE(gpT('Sent up by ', 'भेजा: ') + (d0 && d0.byRole || '')) + '</span>' : !dk.length ? '<span class="gp-st r">' + gpE(gpT('No decision yet', 'निर्णय बाकी')) + '</span>' : '<span class="gp-st g">' + gpE(gpDecTxt(d0)) + '</span>' + (g.nodec ? '<small class="gp-sm">' + gpE(g.nodec + gpT(' facilities still without one', ' केंद्र अभी बिना निर्णय')) + '</small>' : '') + ((rx || late) ? '<small class="gp-sm">' + gpE((rx ? gpT('Received / done at ', 'मिला / हुआ: ') + rx + gpT(' of ', ' में से ') + dk.length : '') + (late ? (rx ? ' · ' : '') + late + gpT(' late', ' देर से') : '')) + '</small>' : '');
      var btn = can && (g.nodec || g.upd) ? '<button type="button" class="gp-btn" onclick="gpDecide(\'' + gpJ(g.gkey) + '\')">' + gpE(g.cat === 'know' || g.route === 'L' ? gpT('Plan training', 'प्रशिक्षण तय करें') : gpT('Decide', 'निर्णय लें')) + '</button>' : '';
      return '<tr><td><b>' + gpE(g.t) + '</b>' + (g.q ? '<small class="gp-sm">' + gpE(g.cp.id + ' · ' + g.q.slice(0, 70)) + '</small>' : '<small class="gp-sm">' + gpE(g.cp.id) + '</small>') + '</td><td><span class="gp-chip" style="--c:' + c[3] + ';--l:' + c[4] + '">' + gpE(gpT(c[1], c[2]).split(' ')[0]) + '</span></td><td><b>' + cs.length + '</b><small class="gp-sm">' + gpE(gpFacList(cs)) + '</small></td><td>' + gpE(gpBlkTxt(cs)) + '</td><td>' + dtxt + '</td><td class="gp-r">' + btn + '</td></tr>'; }).join('')
    + '</tbody></table></div>';
}
function gpCatHTML(cat, can) {
  var D = gpData(), t = D.T[cat], c = gpCat(cat), G = D.groups.filter(function (g) { return g.cat === cat; }).sort(function (x, y) { return (y.needs - x.needs) || (Object.keys(y.facs).length - Object.keys(x.facs).length); });
  var h = '<button type="button" class="gp-back" onclick="_gp.cat=\'\';_gp.pg=1;gpRender()"><i class="ti ti-arrow-left"></i> ' + gpE(gpT('Gaps by type', 'प्रकार अनुसार कमियाँ')) + '</button>'
    + '<div class="gp-ch" style="--c:' + c[3] + '"><i></i><div><h2>' + gpE(gpT(c[1], c[2])) + '</h2><small>' + gpE(t.open + gpT(' open gaps · ', ' खुली कमियाँ · ') + Object.keys(t.facs).length + gpT((Object.keys(t.facs).length === 1 ? ' facility' : ' facilities') + ' · was ', ' केंद्र · पहले ') + t.was) + '</small></div></div>';
  h += G.length ? gpFiltHTML(G, false) + gpPaged(gpFilt(G, false), function (P) { return gpGroupTable(P, can); }) : '<div class="nfo-empty sm">' + gpE(gpT('No open gaps of this type.', 'इस प्रकार की कोई खुली कमी नहीं।')) + '</div>';
  var F = scMasterFacilities || {}, rows = Object.keys(t.facs).sort(function (a, b) { return t.facs[b] - t.facs[a]; }).slice(0, 8);
  if (rows.length) h += '<h2 class="gp-h2">' + gpE(gpT('Facilities with the most open gaps of this type', 'इस प्रकार की सबसे ज़्यादा कमियों वाले केंद्र')) + '</h2><div class="gp-tw"><table class="gp-t"><thead><tr><th>' + gpE(gpT('Facility', 'केंद्र')) + '</th><th>' + gpE(gpT('Block', 'ब्लॉक')) + '</th><th>' + gpE(gpT('Open', 'खुली')) + '</th><th></th></tr></thead><tbody>'
    + rows.map(function (code) { var f = F[code] || {}; return '<tr><td><b>' + gpE(f.name || code) + '</b></td><td>' + gpE(f.block || '—') + '</td><td>' + t.facs[code] + '</td><td class="gp-r"><button type="button" class="gp-lnk" onclick="scDrillIn(\'' + gpJ(code) + '\')">' + gpE(gpT('Open facility', 'केंद्र खोलें')) + ' ›</button></td></tr>'; }).join('') + '</tbody></table></div>';
  return h;
}
function gpSentHTML() {
  var F = scMasterFacilities || {}, rows = [];
  gpCodes().filter(gpInBlk).forEach(function (code) { var D = _gp.dec[code] || {}; Object.keys(D).forEach(function (id) { var d = D[id]; if (d && d.st !== 'closed') rows.push(Object.assign({ id: id, code: code }, d)); }); });
  var G = {}; rows.forEach(function (d) { var k = d.grp || d.id; (G[k] = G[k] || []).push(d); });
  var L = Object.keys(G).map(function (k) { return G[k]; }).sort(function (a, b) { return String(b[0].at).localeCompare(String(a[0].at)); });
  if (!L.length) return '<div class="nfo-empty sm">' + gpE(gpT('No decisions yet.', 'अभी कोई निर्णय नहीं।')) + '</div>';
  return '<div class="gp-tw"><table class="gp-t"><thead><tr><th>' + gpE(gpT('Decision', 'निर्णय')) + '</th><th>' + gpE(gpT('Item', 'मद')) + '</th><th>' + gpE(gpT('By', 'किसने')) + '</th><th>' + gpE(gpT('Facilities', 'केंद्र')) + '</th></tr></thead><tbody>'
    + L.map(function (A) { var d = A[0], c = gpCat(d.cat);
      return '<tr><td><span class="gp-chip" style="--c:' + c[3] + ';--l:' + c[4] + '">' + gpE(gpCatName(d.cat).split(' ')[0]) + '</span><br><b>' + gpE(d.kind === 'self' ? gpSelfTxt(d) : gpDecTxt(d).split(' · ')[0]) + '</b></td><td>' + gpE(d.t) + '<small class="gp-sm">' + gpE(d.msg || '') + '</small></td><td>' + gpE(d.by + ' · ' + d.byRole) + '<small class="gp-sm">' + gpE(gpDay(String(d.at).slice(0, 10))) + '</small></td><td>'
        + A.map(function (x) { var s = gpStTxt(x), late = gpLate(x); return '<div class="gp-fs"><span>' + gpE(((F[x.code] || {}).name || x.code)) + '</span><em class="' + (late ? 'r' : s ? 'g' : '') + '">' + gpE(late ? gpT('late', 'देर') : s || gpT('waiting', 'इंतज़ार')) + '</em>' + (x.nudge ? '<small class="gp-sm">' + gpE(gpT('Supervisor: ', 'सुपरवाइज़र: ') + (x.nudge.note || gpT('reminded', 'याद दिलाया'))) + '</small>' : '') + '</div>'; }).join('') + '</td></tr>'; }).join('')
    + '</tbody></table></div>';
}
// ── 11 Dec 2026 · "Sent up to the State" (State Admin) / "Sent up to HealSol" (HealSol): what the Districts and MOICs escalated ──
function gpUpList() {
  var D = gpData(), out = [];
  D.groups.forEach(function (g) { var ups = Object.keys(g.dec).map(function (c) { return g.dec[c]; }).filter(gpUpForMe); if (!ups.length) return;
    ups.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); }); out.push({ g: g, ups: ups, n: ups.length }); });
  return out.sort(function (a, b) { return b.n - a.n || String(b.ups[0].at).localeCompare(String(a.ups[0].at)); });
}
function gpUpHTML(can) {
  var L = gpUpList(), st = gpIsState();
  var h = '<div class="gp-info">' + gpE(st ? gpT('When a District Admin or Block MOIC chooses "Send up to the State", the item comes here. Your decision goes straight to the facilities, with the District and Block copied.', 'जब ज़िला या ब्लॉक "राज्य को भेजें" चुनते हैं, वह यहाँ आता है। आपका निर्णय सीधे केंद्रों तक जाता है।')
    : gpT('Items the Districts sent up while their state has no active State login. When HealSol switches a State login on, new items go to the State; these stay here.', 'जिन राज्यों में सक्रिय राज्य लॉगिन नहीं है, वहाँ के ज़िलों ने ये भेजे हैं।')) + '</div>';
  if (!L.length) return h + '<div class="nfo-empty sm">' + gpE(gpT('Nothing sent up.', 'कुछ ऊपर नहीं भेजा गया।')) + '</div>';
  return h + '<div class="gp-tw"><table class="gp-t"><thead><tr><th>' + gpE(gpT('Item', 'चीज़')) + '</th><th>' + gpE(gpT('Type', 'प्रकार')) + '</th><th>' + gpE(gpT('Sent up by', 'किसने भेजा')) + '</th><th>' + gpE(gpT('Facilities', 'केंद्र')) + '</th><th>' + gpE(gpT('Their note', 'उनका नोट')) + '</th><th></th></tr></thead><tbody>'
    + L.map(function (r) { var g = r.g, c = gpCat(g.cat), u = r.ups[0], who = {}; r.ups.forEach(function (x) { who[(x.byRole || '') + '|' + (x.by || '')] = x; });
      var by = Object.keys(who).map(function (k) { var x = who[k]; return gpE(x.byRole || x.by || '') + '<small class="gp-sm">' + gpE((x.by && x.byRole ? x.by + ' · ' : '') + gpDay(String(x.at).slice(0, 10))) + '</small>'; }).join('');
      var train = g.cat === 'know' || g.route === 'L';
      return '<tr><td><b>' + gpE(g.t) + '</b><small class="gp-sm">' + gpE(g.cp.id) + '</small></td><td><span class="gpo-chip" style="background:' + c[4] + ';color:' + c[3] + '">' + gpE(gpT(c[1], c[2]).split(' ')[0]) + '</span></td><td>' + by + '</td><td>' + r.n + gpFs(r.n) + '</td><td class="gp-sm">' + gpE(u.note || '—') + '</td><td class="gp-r">'
        + (train && typeof trForGap === 'function' && trForGap(g.cp.id, g) ? '<button type="button" class="gp-btn o" onclick="' + (appMode === 'sc-admin' ? 'trPlan' : 'trAskOpen') + '(\'' + gpJ(trForGap(g.cp.id, g)) + '\')">' + gpE(appMode === 'sc-admin' ? gpT('Plan a session', 'सत्र तय करें') : gpT('Ask for a session', 'सत्र माँगें')) + '</button> ' : '')
        + (can ? '<button type="button" class="gp-btn' + (train ? ' o' : '') + '" onclick="gpDecide(\'' + gpJ(g.gkey) + '\')">' + gpE(gpT('Decide', 'निर्णय लें')) + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
    + '<span class="gp-sm">' + gpE(gpT('Decided items move to the Decisions tab; the District and Block see your decision on their own list.', 'निर्णय हो चुकी चीज़ें "निर्णय" टैब में जाती हैं।')) + '</span>';
}
// HealSol: who may decide (District Admin and MOIC block logins)
function gpWhoHTML() {
  var D = (typeof _scDistricts !== 'undefined' && _scDistricts) || {}, ids = Object.keys(D).sort(), R = _gp.roles || {};
  var sw = function (k, lab, sub, dis) { return '<label class="gp-rs' + (dis ? ' dis' : '') + '"><input type="checkbox"' + (R[k] ? ' checked' : '') + (dis ? ' disabled' : '') + ' onchange="gpSetRole(\'' + k + '\',this.checked)"><span><b>' + gpE(lab) + '</b><small>' + gpE(sub) + '</small></span></label>'; };
  var nB = ids.filter(function (id) { return gpRoleKey(D[id]) === 'block'; }).length, nS = ids.filter(function (id) { return gpRoleKey(D[id]) === 'state'; }).length, nD = ids.length - nB - nS;
  var h = '<h2 class="gp-h2">Who may decide <small class="gp-sm">HealSol only · by role, with exceptions for a person</small></h2>'
    + '<div class="gp-roles">' + sw('block', 'All Block MOICs', nB + (nB === 1 ? ' login' : ' logins') + ' now · and every MOIC added later') + sw('district', 'All District Admins / Programme Managers', nD + (nD === 1 ? ' login' : ' logins') + ' now · and every one added later') + sw('state', 'All State officials', nS + (nS === 1 ? ' login' : ' logins') + ' now · and every one added later') + '</div>';
  if (!ids.length) return h;
  return h + '<div class="gp-tw"><table class="gp-t"><thead><tr><th>Login</th><th>Scope</th><th>Setting</th><th>Can decide now</th></tr></thead><tbody>'
    + ids.map(function (id) { var d = D[id] || {}, v = d.canDecide === true ? 'always' : d.canDecide === false ? 'never' : 'role', can = gpCanBy(d, R);
      return '<tr><td><b>' + gpE(d.name || id) + '</b><small class="gp-sm">' + gpE(id) + '</small></td><td>' + gpE(d.scope === 'block' ? 'MOIC · ' + (d.block || '') + ' block' : d.scope === 'state' ? 'State · ' + (d.state || '') + (d.disabled ? ' · off' : '') : 'District · ' + (d.district || '')) + '</td>'
        + '<td><select aria-label="Who may decide: ' + gpE(d.name || id) + '" onchange="gpSetCan(\'' + gpJ(id) + '\',this.value)">' + [['role', 'Follow the role'], ['always', 'Always'], ['never', 'Never']].map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></td>'
        + '<td>' + (can ? '<span class="gp-st g">Yes</span>' : '<span class="gp-st n">No</span>') + '</td></tr>'; }).join('')
    + '</tbody></table></div>';
}
async function gpSetRole(k, on) {
  try { await db.ref('sc_gd_roles/' + k).set(!!on); _gp.roles = _gp.roles || {}; _gp.roles[k] = !!on; showToast(on ? 'Turned on for the whole role.' : 'Turned off for the role · people set to "Always" still decide.', 'ok'); } catch (e) { showToast('Could not save.', 'err'); }
  gpRender();
}
async function gpSetCan(id, v) {
  var val = v === 'always' ? true : v === 'never' ? false : null;
  try { await db.ref('sc_district_admins/' + id + '/canDecide').set(val); (_scDistricts[id] = _scDistricts[id] || {}).canDecide = val; showToast(val === true ? 'Always may decide.' : val === false ? 'Never decides, whatever the role.' : 'Follows the role switch.', 'ok'); } catch (e) { showToast('Could not save.', 'err'); }
  gpRender();
}

// ── Decide ──
function gpDecide(gkey, only) {
  var D = gpData(), g = D.groups.filter(function (x) { return x.gkey === gkey; })[0]; if (!g) return;
  var cs = Object.keys(g.facs); _gp.sel = {}; cs.forEach(function (c) { if ((!g.dec[c] || g.upd) && (!only || c === only)) _gp.sel[c] = 1; });
  _gp.dg = { g: g, kind: g.cat === 'know' || g.route === 'L' ? 'train' : GP_UP[g.cat] ? 'supply' : 'fac', due: '', place: '', note: '', edited: false };
  gpDecPaint();
}
function gpDefMsg() {
  var X = _gp.dg, g = X.g, item = g.t, k = X.kind, due = X.due ? gpDay(X.due) : '…', who = gpMeName() + ', ' + gpMeRole(), lvl = /MOIC/.test(gpMeRole()) ? 'Block' : gpIsState() ? 'State' : 'District', upN = gpUpName(gpUpTo());
  var en = k === 'supply' ? 'The ' + lvl + ' will send ' + item + ' to your Sub-Centre by ' + due + '. When it arrives, tap "Received": the gap is marked fixed with a note.'
    : k === 'train' ? 'Training on "' + item + '" on ' + due + (X.place ? ', ' + X.place : '') + '. Please attend and tap "Noted".'
    : k === 'fac' ? 'Please fix this at your Sub-Centre: ' + item + '.' + (X.note ? ' ' + X.note : '') + ' Tap "Done" when it is done.'
    : k === 'up' ? 'We have asked ' + (upN === 'HealSol' ? 'HealSol Academy' : 'the ' + upN) + ' about ' + item + '.' + (X.note ? ' ' + X.note : '')
    : 'Not possible now: ' + item + '.' + (X.note ? ' ' + X.note : '');
  var hi = k === 'supply' ? (lvl === 'Block' ? 'ब्लॉक' : lvl === 'State' ? 'राज्य' : 'ज़िला') + ' ' + due + ' तक आपके उप-केंद्र पर ' + item + ' भेजेगा। मिलने पर "मिल गया" दबाएँ: कमी एक नोट के साथ सुधरी मानी जाएगी।'
    : k === 'train' ? '"' + item + '" पर प्रशिक्षण ' + due + (X.place ? ', ' + X.place : '') + '। कृपया आएँ और "नोट किया" दबाएँ।'
    : k === 'fac' ? 'कृपया अपने उप-केंद्र पर इसे ठीक करें: ' + item + '।' + (X.note ? ' ' + X.note : '') + ' होने पर "हो गया" दबाएँ।'
    : k === 'up' ? item + ' के बारे में ' + (upN === 'HealSol' ? 'HealSol Academy' : upN) + ' से पूछा गया है।' + (X.note ? ' ' + X.note : '')
    : 'अभी संभव नहीं: ' + item + '।' + (X.note ? ' ' + X.note : '');
  return { en: en + ' — ' + who, hi: hi + ' — ' + who };
}
function gpDecPaint() {
  var X = _gp.dg; if (!X) return; var g = X.g, c = gpCat(g.cat), F = scMasterFacilities || {}, cs = Object.keys(g.facs), n = Object.keys(_gp.sel).length;
  var ov = document.getElementById('gp-dec'); if (!ov) { ov = document.createElement('div'); ov.id = 'gp-dec'; ov.className = 'gp-ov'; document.body.appendChild(ov); }
  var block = /MOIC/.test(gpMeRole());
  var K = [['supply', gpT('Supply by a date', 'तारीख़ तक आपूर्ति'), gpT('Block or District sends it', 'ब्लॉक या ज़िला भेजेगा')], ['fac', gpT('Facility to fix', 'केंद्र स्वयं सुधारे'), gpT('e.g. buy from the untied fund, with your guidance', 'जैसे अनटाइड फ़ंड से, आपके मार्गदर्शन के साथ')], ['train', gpT('Government training (in person)', 'सरकारी प्रशिक्षण (प्रत्यक्ष)'), gpT('run by the State, District or Block, on a date · online sessions come from HealSol', 'राज्य, ज़िला या ब्लॉक द्वारा, तारीख़ पर · ऑनलाइन सत्र HealSol से')]].concat(gpUpTo() ? [['up', gpUpTo() === 'healsol' ? gpT('Send up to HealSol', 'HealSol को भेजें') : gpT('Send up to the ', 'ऊपर भेजें: ') + gpUpName(gpUpTo()), gpT('with a note on why · they decide, the facility sees it was sent up', 'कारण के साथ · वे निर्णय लेंगे')]] : []).concat([['no', gpT('Not possible now', 'अभी संभव नहीं'), gpT('with a reason the facility will see', 'कारण जो केंद्र देखेगा')]]);
  var M = X.edited ? { en: X.msg, hi: X.msgHi } : gpDefMsg();
  var needDate = X.kind === 'supply' || X.kind === 'train';
  ov.innerHTML = '<div class="gp-dlg" role="dialog" aria-label="Decide"><div class="gp-dh"><i style="background:' + c[3] + '"></i><div><small style="color:' + c[3] + '">' + gpE(gpT(c[1], c[2]).toUpperCase() + gpT(' · DECIDE', ' · निर्णय')) + '</small><b>' + gpE(g.t) + '</b></div><button type="button" class="gp-x" aria-label="Close" onclick="gpDecClose()">×</button></div>'
    + '<div class="gp-lb">' + gpE(gpT('FACILITIES · ', 'केंद्र · ') + n + gpT(' OF ', ' / ') + cs.length + gpT(' TICKED', ' चुने')) + '</div><div class="gp-fl">'
    + cs.map(function (code) { var f = F[code] || {}, d = g.dec[code]; return '<label><input type="checkbox"' + (_gp.sel[code] ? ' checked' : '') + ' onchange="gpSelT(\'' + gpJ(code) + '\',this.checked)"> ' + gpE((f.name || code) + (f.block ? ' · ' + f.block : '')) + (d && !g.upd ? ' <small class="gp-sm">(' + gpE(gpDecTxt(d).split(' · ')[0]) + ')</small>' : '') + '</label>'; }).join('') + '</div>'
    + '<div class="gp-lb">' + gpE(gpT('YOUR DECISION', 'आपका निर्णय')) + '</div><div class="gp-ops">'
    + K.map(function (k) { return '<label class="gp-op' + (X.kind === k[0] ? ' on' : '') + '"><input type="radio" name="gpk"' + (X.kind === k[0] ? ' checked' : '') + ' onchange="_gp.dg.kind=\'' + k[0] + '\';_gp.dg.edited=false;gpDecPaint()"><span><b>' + gpE(k[1]) + '</b><small>' + gpE(k[2]) + '</small></span></label>'; }).join('') + '</div>'
    + (needDate ? '<div class="gp-row"><label>' + gpE(X.kind === 'train' ? gpT('Date of the training', 'प्रशिक्षण की तारीख़') : gpT('Supply by', 'आपूर्ति की तारीख़')) + ' <input type="date" value="' + gpE(X.due) + '" min="' + scTodayStr() + '" onchange="_gp.dg.due=this.value;_gp.dg.edited=false;gpDecPaint()"></label>' + (X.kind === 'train' ? '<label>' + gpE(gpT('Place and time', 'स्थान और समय')) + ' <input type="text" maxlength="80" value="' + gpE(X.place) + '" onchange="_gp.dg.place=this.value;_gp.dg.edited=false;gpDecPaint()"></label>' : '') + '</div>' : '')
    + (X.kind !== 'supply' && X.kind !== 'train' ? '<div class="gp-row"><label style="flex:1">' + gpE(X.kind === 'fac' ? gpT('Guidance (optional)', 'मार्गदर्शन (वैकल्पिक)') : gpT('Reason / note', 'कारण / नोट')) + ' <input type="text" maxlength="160" value="' + gpE(X.note) + '" onchange="_gp.dg.note=this.value;_gp.dg.edited=false;gpDecPaint()"></label></div>' : '')
    + (X.kind === 'train' && typeof trForGap === 'function' && trForGap(g.cp.id, g) ? '<div class="gp-info">' + gpE(gpT('An online session instead? ', 'इसके बजाय ऑनलाइन सत्र? ')) + '<button type="button" class="gp-lnk" onclick="var k=\'' + gpJ(trForGap(g.cp.id, g)) + '\';gpDecClose();' + (appMode === 'sc-admin' ? 'trPlan(k)' : 'trAskOpen(k)') + '">' + gpE(appMode === 'sc-admin' ? gpT('Plan a HealSol session ›', 'HealSol सत्र तय करें ›') : gpT('Ask HealSol Academy for one ›', 'HealSol Academy से माँगें ›')) + '</button></div>' : '')
    + '<div class="gp-lb">' + gpE(gpT('MESSAGE TO THE FACILITIES', 'केंद्रों को संदेश')) + '</div><textarea id="gp-msg" rows="3" maxlength="560" oninput="_gp.dg.edited=true;_gp.dg.msg=this.value;_gp.dg.msgHi=_gp.dg.msgHi||' + "''" + '">' + gpE(M.en) + '</textarea><div class="gp-hi" lang="hi">' + gpE(M.hi) + '</div>'
    + '<div class="gp-note">' + gpE(X.kind === 'up' ? gpT('Facilities see that it was sent up; the ', 'केंद्र देखेंगे कि यह भेजा गया; ') + gpUpName(gpUpTo()) + gpT(' sees it to decide.', ' निर्णय के लिए देखेगा।') : gpT('Goes straight to the facility: the CHO and the staff who answer this line see it on Today and on the line itself. Copied to their Supervisor and Quality Champion.', 'सीधे केंद्र को जाता है: CHO और इस लाइन का उत्तर देने वाला स्टाफ़ इसे Today पर देखेंगे। सुपरवाइज़र और क्वालिटी चैंपियन को भी दिखेगा।')) + '</div>'
    + '<div class="gp-acts"><button type="button" class="gp-btn o" onclick="gpDecClose()">' + gpE(gpT('Cancel', 'रद्द करें')) + '</button><button type="button" class="gp-btn" onclick="gpDecSend(this)">' + gpE(gpT('Send to ', 'भेजें: ') + n + gpFs(n)) + '</button></div></div>';
}
function gpSelT(code, on) { if (on) _gp.sel[code] = 1; else delete _gp.sel[code]; var y = (document.querySelector('#gp-dec .gp-dlg') || {}).scrollTop; gpDecPaint(); var d = document.querySelector('#gp-dec .gp-dlg'); if (d && y) d.scrollTop = y; }
function gpDecClose() { var o = document.getElementById('gp-dec'); if (o) o.remove(); _gp.dg = null; }
async function gpDecSend(btn) {
  var X = _gp.dg; if (!X) return; var g = X.g, codes = Object.keys(_gp.sel);
  if (!codes.length) { showToast(gpT('Tick at least one facility.', 'कम से कम एक केंद्र चुनें।'), 'err'); return; }
  if ((X.kind === 'supply' || X.kind === 'train') && !X.due) { showToast(gpT('Choose the date.', 'तारीख़ चुनें।'), 'err'); return; }
  if ((X.kind === 'no' || X.kind === 'up') && !String(X.note || '').trim()) { showToast(gpT('Write the reason.', 'कारण लिखें।'), 'err'); return; }
  var M = X.edited ? { en: String(X.msg || '').trim(), hi: '' } : gpDefMsg(); if (!M.en) { showToast(gpT('Write the message.', 'संदेश लिखें।'), 'err'); return; }
  var me = {}; try { me = rqMe(); } catch (e) {}
  var grp = db.ref('x').push().key, at = rqNow(), up = {}, block = /MOIC/.test(gpMeRole());
  codes.forEach(function (code) { var x = g.facs[code]; if (!x) return; var id = db.ref('x').push().key, mobs = {}; (x.rcpt || x.owners || []).forEach(function (m) { mobs[m] = true; });   // UPHC / PHC / CHC: the department team, its in-charge, the MOIC (and Pharmacy for drugs)
    up['sc_gd/' + code + '/' + id] = scClean({ cat: g.cat, kind: X.kind, cp: g.cp.id, sid: g.sid, j: g.j, t: String(g.t).slice(0, 200), gkey: g.gkey, route: g.route, due: X.due || null, place: X.place || null, note: X.note || null,
      to: X.kind === 'up' ? gpUpTo() : null, msg: M.en.slice(0, 600), msgHi: M.hi ? M.hi.slice(0, 600) : null, tkey: X.tkey || null, by: gpMeName() || me.name || '', byId: (appMode === 'sc-admin' ? 'healsol' : ((_scSup || {}).id || '')), byRole: gpMeRole(), at: at, grp: grp, st: 'open', mobs: mobs }); });
  if (btn) btn.disabled = true;
  try { await db.ref().update(up); } catch (e) { if (btn) btn.disabled = false; showToast(gpT('Could not send — check the internet and try again.', 'नहीं भेजा जा सका — इंटरनेट जाँचकर फिर कोशिश करें।'), 'err'); return; }
  Object.keys(up).forEach(function (p) { var a = p.split('/'); (_gp.dec[a[1]] = _gp.dec[a[1]] || {})[a[2]] = up[p]; });
  gpDecClose(); showToast(gpT('Sent to ' + codes.length + gpFs(codes.length) + '.', codes.length + ' केंद्रों को भेजा।'), 'ok'); gpRender();
}

// ── Trainings (C-020 … C-023 lines; tracked apart from the gap types) ──
function gpTrainRows(codes) {
  var R = {}, F = scMasterFacilities || {};
  codes.forEach(function (code) { var f = F[code], P = (scMasterProgress || {})[code] || {}; if (!gpIsSc(f)) return; var ctx = rqCtx(code, f, P), N = (typeof blsBaseN === 'function' ? blsBaseN() : 7);
    for (var di = 0; di < N; di++) { var d = scDayDef(f.progId, di); if (!d) continue;
      d.cps.forEach(function (cp, ci) { var S = blsSlots(cp, ctx.flags).filter(function (s) { return s.ty === 'train'; }); if (!S.length) return;
        S.forEach(function (s) { (s.items || []).forEach(function (it, i) { var key = cp.id + '|' + s.id + '|' + i, r = R[key] || (R[key] = { key: key, cp: cp.id, sid: s.id, j: i, t: String(it.n || ''), own: s.own, done: 0, not: 0, people: [], na: 0 });
          Object.keys(ctx.staff || {}).forEach(function (m) { var st = ctx.staff[m] || {}; if (st.disabled || !blsOwnerOK(s.own, st.role, ctx.present)) return;
            var cur = gpTrainState(P, m, f.progId, cp, di, ci, s, i); if (cur === 'x') { r.na++; return; } var pp = { code: code, mob: m, name: st.name || st.role || gpT('Staff', 'स्टाफ़'), role: st.role || '', st: cur }; (r.all = r.all || []).push(pp); if (cur === 'y') r.done++; else if (cur === 'n') { r.not++; r.people.push(pp); } }); }); }); }); }
  });
  return Object.keys(R).map(function (k) { return R[k]; });
}
// a person's own answer to a training item: the end-line, else a fix on the checkpoint's implementation day, else the baseline
function gpTrainState(P, m, progId, cp, di, ci, s, i) {
  var pick = function (r, fld, c) { var A = r && cOf(r[fld], c); return A && A[s.id] != null ? String(A[s.id]) : null; }, R = P[m] || {}, v = null;
  var e = R['day_' + (49 + di)]; if (e && e.taskDone) v = pick(e, 'blAns', ci);
  if (v == null) { var im = null; try { im = imfImplLoc(progId, cp.id); } catch (x) {} var r = im && R['day_' + im.di], fx = r && cOf(r.fx, im.ci); if (fx && fx.st === 'done') v = pick(r, 'fxAns', im.ci); }
  if (v == null) { var b = R['day_' + di]; if (b && b.taskDone) v = pick(b, 'blAns', ci); }
  if (v == null) return null; return blsItemState(s, v, i);
}
function gpTrainHTML() {
  var all = gpCodes().filter(gpInBlk), F = scMasterFacilities || {}, can = gpCanDecide(), view = _gp.tv || 't';
  if (_gp.fFac && all.indexOf(_gp.fFac) < 0) _gp.fFac = '';
  var codes = _gp.fFac ? [_gp.fFac] : all, R = gpTrainRows(codes).filter(function (r) { return r.done + r.not; });
  var tr = typeof trPlannedHTML === 'function';   // 11 Dec 2026: trainings with HealSol (shared/trainings.js)
  if (tr && !_tr.req && !_tr.ld) { _tr.ld = 1; trLoad().then(function () { _tr.ld = 0; if (_gp.tab === 'train') gpRender(); }, function () { _tr.ld = 0; }); }
  var h = (tr ? trPlannedHTML(codes) : '') + '<div class="gp-info">' + gpE(gpT('From the Sub-Centre checklist itself: C-020 CHO · C-021 ANM and MPW · C-022 ASHA · C-023 all staff. Each staff member answers them in the baseline; fixes and the end-line update them.', 'उप-केंद्र चेकलिस्ट से: C-020 CHO · C-021 ANM और MPW · C-022 ASHA · C-023 सभी स्टाफ़।')) + '</div>';
  h += '<div class="gp-filt"><div class="gp-chips gp-seg">' + [['t', gpT('By training', 'प्रशिक्षण अनुसार')], ['s', gpT('By staff', 'स्टाफ़ अनुसार')]].map(function (v) { return '<button type="button" class="' + (view === v[0] ? 'on' : '') + '" onclick="_gp.tv=\'' + v[0] + '\';_gp.pg=1;gpRender()">' + gpE(v[1]) + '</button>'; }).join('') + '</div>'
    + (all.length > 1 ? '<label>' + gpE(gpT('Facility', 'केंद्र')) + ' <select onchange="_gp.fFac=this.value;_gp.pg=1;gpRender()"><option value="">' + gpE(gpT('All facilities', 'सभी केंद्र')) + ' (' + all.length + ')</option>' + all.slice().sort(function (a, b) { return String((F[a] || {}).name || a).localeCompare(String((F[b] || {}).name || b)); }).map(function (c) { return '<option value="' + gpE(c) + '"' + (_gp.fFac === c ? ' selected' : '') + '>' + gpE(((F[c] || {}).name || c) + ((F[c] || {}).block ? ' · ' + F[c].block : '')) + '</option>'; }).join('') + '</select></label>' : '')
    + (view === 's' ? '<label>' + gpE(gpT('Role', 'भूमिका')) + ' <select onchange="_gp.fRole=this.value;_gp.pg=1;gpRender()"><option value="">' + gpE(gpT('All roles', 'सभी भूमिकाएँ')) + '</option>' + ['CHO', 'ANM', 'MPW', 'ASHA'].map(function (r) { return '<option' + (_gp.fRole === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></label>' : '') + '</div>';
  if (!R.length) return h + '<div class="nfo-empty sm">' + gpE(gpT('No training answers yet — they come from the baseline.', 'अभी कोई उत्तर नहीं — ये बेसलाइन से आते हैं।')) + '</div>';
  if (view === 's') return h + gpTrainStaffHTML(R, can);
  if (tr) return h + trNeedsHTML(R, codes, can);
  R.sort(function (a, b) { return (b.not / Math.max(1, b.done + b.not)) - (a.not / Math.max(1, a.done + a.not)); });
  var who = function (o) { return o === 'ALL' || !o ? gpT('All staff', 'सभी स्टाफ़') : String(o).replace(/\+/g, ', '); };
  return h + gpPaged(R, function (P) { return '<div class="gp-tw"><table class="gp-t"><thead><tr><th>' + gpE(gpT('Training', 'प्रशिक्षण')) + '</th><th>' + gpE(gpT('Who must have it', 'किसके लिए')) + '</th><th>' + gpE(gpT('Trained', 'प्रशिक्षित')) + '</th><th>' + gpE(gpT('Not yet', 'अभी नहीं')) + '</th><th>' + gpE(gpT('Next batch', 'अगला बैच')) + '</th><th></th></tr></thead><tbody>'
      + P.map(function (r) { var tot = r.done + r.not, p = Math.round(r.done * 100 / Math.max(1, tot)), bt = gpTrainBatch(r.key);
        return '<tr><td><b>' + gpE(r.t) + '</b><small class="gp-sm">' + gpE(r.cp) + '</small></td><td>' + gpE(who(r.own)) + '</td><td>' + r.done + gpE(gpT(' of ', ' में से ')) + tot + ' · ' + p + '%<span class="gp-bar b"><i style="width:' + p + '%"></i></span></td><td><b>' + r.not + '</b>' + (r.not ? '<small class="gp-sm">' + gpE(r.people.slice(0, 3).map(function (x) { return String(x.name).split(' ')[0] + ' (' + x.role + ')'; }).join(', ') + (r.not > 3 ? ' +' + (r.not - 3) : '')) + '</small>' : '') + '</td><td>' + (bt ? '<span class="gp-st b">' + gpE(gpDay(bt.due) + (bt.place ? ' · ' + bt.place : '')) + '</span>' : '—') + '</td><td class="gp-r">' + (can && r.not ? '<button type="button" class="gp-btn" onclick="gpTrainPlan(\'' + gpJ(r.key) + '\')">' + gpE(gpT('Plan a batch', 'बैच तय करें')) + '</button>' : '') + '</td></tr>'; }).join('')
      + '</tbody></table></div>'; });
}
// By staff: each person, how many of their mandated trainings are done, and which are not yet
function gpTrainStaffHTML(R, can) {
  var F = scMasterFacilities || {}, S = {};
  R.forEach(function (r) { (r.all || []).forEach(function (p) { var k = p.code + '|' + p.mob, x = S[k] || (S[k] = { code: p.code, name: p.name, role: p.role, done: 0, not: [], na: 0 }); if (p.st === 'y') x.done++; else if (p.st === 'n') x.not.push(r); else x.na++; }); });
  var L = Object.keys(S).map(function (k) { return S[k]; }).filter(function (x) { return !_gp.fRole || x.role === _gp.fRole; })
    .sort(function (a, b) { return (b.not.length - a.not.length) || String(a.name).localeCompare(String(b.name)); });
  var tr = L.reduce(function (n, x) { return n + (!x.not.length && x.done ? 1 : 0); }, 0);
  return '<p class="gp-sub">' + gpE(L.length + gpT(' staff · ', ' स्टाफ़ · ') + tr + gpT(' have all their mandated trainings', ' के सभी अनिवार्य प्रशिक्षण पूरे')) + '</p>'
    + gpPaged(L, function (P) { return '<div class="gp-tw"><table class="gp-t"><thead><tr><th>' + gpE(gpT('Staff', 'स्टाफ़')) + '</th><th>' + gpE(gpT('Facility', 'केंद्र')) + '</th><th>' + gpE(gpT('Trained', 'प्रशिक्षित')) + '</th><th>' + gpE(gpT('Not yet', 'अभी नहीं')) + '</th></tr></thead><tbody>'
      + P.map(function (x) { var tot = x.done + x.not.length, p = Math.round(x.done * 100 / Math.max(1, tot)), f = F[x.code] || {};
        return '<tr><td><b>' + gpE(x.name) + '</b><small class="gp-sm">' + gpE(x.role) + '</small></td><td>' + gpE(f.name || x.code) + '<small class="gp-sm">' + gpE(f.block || '') + '</small></td><td>' + (tot ? x.done + gpE(gpT(' of ', ' में से ')) + tot + ' · ' + p + '%<span class="gp-bar b"><i style="width:' + p + '%"></i></span>' : '—') + (x.na ? '<small class="gp-sm">' + gpE(x.na + gpT(' not answered yet', ' का उत्तर बाकी')) + '</small>' : '') + '</td><td>'
          + (x.not.length ? '<div class="gp-tchips">' + x.not.map(function (r) { var bt = gpTrainBatch(r.key), lab = r.t + (bt ? ' · ' + gpDay(bt.due) : '');
              return can ? '<button type="button" class="gp-tc' + (bt ? ' b' : '') + '" title="' + gpE(appMode === 'sc-admin' ? gpT('Plan a session', 'सत्र तय करें') : gpT('Ask HealSol for a session', 'HealSol से सत्र माँगें')) + '" onclick="gpTrainPlan(\'' + gpJ(r.key) + '\',\'' + gpJ(x.code) + '\')">' + gpE(lab) + '</button>' : '<span class="gp-tc' + (bt ? ' b' : '') + '">' + gpE(lab) + '</span>'; }).join('') + '</div>'
            : x.done ? '<span class="gp-st g">' + gpE(gpT('All done', 'सभी पूरे')) + '</span>' : '<span class="gp-st n">' + gpE(gpT('Not answered yet', 'अभी उत्तर नहीं')) + '</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>'; });
}
function gpTrainBatch(key) { var best = null; Object.keys(_gp.dec).forEach(function (code) { var D = _gp.dec[code] || {}; Object.keys(D).forEach(function (id) { var d = D[id]; if (d && d.kind === 'train' && d.tkey === key && d.st !== 'closed' && d.due >= scTodayStr() && (!best || d.due < best.due)) best = d; }); }); return best; }
function gpTrainPlan(key, only) {
  if (typeof trAskOpen === 'function') { if (appMode === 'sc-admin') return trPlan(key); return trAskOpen(key); }   // 11 Dec 2026: online sessions with HealSol
  var codes = gpCodes().filter(gpInBlk), r = gpTrainRows(codes).filter(function (x) { return x.key === key; })[0]; if (!r) return;
  var facs = {}; r.people.forEach(function (p) { var x = facs[p.code] || (facs[p.code] = { code: p.code, owners: [], cp: { id: r.cp }, sid: r.sid, j: r.j }); x.owners.push(p.mob); });
  var g = { gkey: r.cp + '|' + r.sid + '|' + r.j, cat: 'know', route: 'L', t: r.t, cp: { id: r.cp }, sid: r.sid, j: r.j, facs: facs, dec: {}, nodec: Object.keys(facs).length, tkey: key };
  _gp.sel = {}; Object.keys(facs).forEach(function (c) { if (!only || c === only) _gp.sel[c] = 1; });
  _gp.dg = { g: g, kind: 'train', due: '', place: '', note: '', edited: false, tkey: key }; gpDecPaint();
}
// ── Excel: needs list, training needs, gaps by type, decisions ──
async function gpXlsx(btn) {
  var old = btn && btn.innerHTML; if (btn) { btn.disabled = true; btn.textContent = gpT('Preparing…', 'तैयार हो रहा है…'); }
  try { var X = await nfLoadXlsx(), wb = X.utils.book_new(), F = scMasterFacilities || {}, codes = (typeof _gpo !== 'undefined' && _gpo.fac && _gp.tab === 'over') ? [_gpo.fac] : gpCodes().filter(gpInBlk), today = scTodayStr();
    var head = function (t) { return [['NQAS | FAST — ' + t], ['Data as of', new Date().toLocaleString('en-IN')], []]; };
    var need = [['Type', 'Item', 'Checkpoint', 'Facility', 'Block', 'Who acts', 'Decision', 'By', 'Due', 'Facility says']], learn = [['Item / question', 'Checkpoint', 'Facility', 'Block', 'Staff who answer it', 'Decision', 'Date']], all = [['Facility', 'Block'].concat(GP_CATS.map(function (c) { return c[1] + ' (open)'; }))];
    var RT = { A: 'Arrange · Block / District', L: 'Learn · training', R: 'Record · facility', P: 'Practise · facility' };
    codes.forEach(function (code) { var v = gpFac(code); if (!v) return; var f = v.f, cnt = {};
      v.items.forEach(function (x) { if (!x.open || x.cat === 'train') return; cnt[x.cat] = (cnt[x.cat] || 0) + 1; var d = gpDecOf(code, x.gkey);
        if (x.route === 'A' || GP_UP[x.cat]) need.push([gpCat(x.cat)[1], x.t, x.cp.id, f.name || code, f.block || '', RT[x.route] || '', d ? gpDecTxt(d).split(' · ')[0] : '', d ? d.byRole : '', d && d.due || '', d ? (gpLate(d) ? 'Late' : gpStTxt(d)) : '']);
        else if (x.route === 'L' || x.cat === 'know') learn.push([x.t, x.cp.id, f.name || code, f.block || '', (x.owners || []).map(function (m) { var s = (f.staff || {})[m] || {}; return (s.name || s.role || 'Staff') + ' (' + (s.role || '') + ')'; }).join(', '), d ? gpDecTxt(d).split(' · ')[0] : '', d && d.due || '']); });
      all.push([f.name || code, f.block || ''].concat(GP_CATS.map(function (c) { return cnt[c[0]] || 0; }))); });
    var tr = [['Training', 'Checkpoint', 'Who must have it', 'Trained', 'Not yet', 'Not yet: who']]; gpTrainRows(codes).forEach(function (r) { tr.push([r.t, r.cp, r.own || 'ALL', r.done, r.not, r.people.map(function (p) { return p.name + ' (' + p.role + ', ' + (((F[p.code] || {}).name) || p.code) + ')'; }).join('; ')]); });
    var dec = [['Date', 'Type', 'Item', 'Decision', 'Due', 'By', 'Facility', 'Block', 'Status', 'Message']];
    codes.forEach(function (code) { var D = _gp.dec[code] || {}, f = F[code] || {}; Object.keys(D).forEach(function (id) { var d = D[id]; if (!d) return; dec.push([String(d.at).slice(0, 10), gpCat(d.cat)[1], d.t, (GP_KIND[d.kind] || [''])[0], d.due || '', d.by + ' · ' + d.byRole, f.name || code, f.block || '', d.st === 'closed' ? 'Closed' : gpLate(d) ? 'Late' : (gpStTxt(d) || 'Waiting'), d.msg || '']); }); });
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(head('District needs list (Arrange)').concat(need)), 'Needs list');
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(head('Training needs (Learn gaps)').concat(learn)), 'Training needs (gaps)');
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(head('Mandated trainings (C-020 to C-023)').concat(tr)), 'Mandated trainings');
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(head('Open gaps by type').concat(all)), 'Gaps by type');
    X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(head('Decisions').concat(dec)), 'Decisions');
    nfDoneToast(await nfSaveWb(X, wb, 'NQAS-FAST-needs-list-' + today + '.xlsx'));
  } catch (e) { showToast(gpT('Could not prepare the file.', 'फ़ाइल नहीं बन सकी।'), 'err'); }
  if (btn) { btn.disabled = false; btn.innerHTML = old; }
}

// ── open / menu ──
// HealSol Admin: its screens do not keep every facility's answers, so the Gaps view loads the Sub-Centres' own
// 11 Dec 2026: an empty placeholder left by other HealSol screens is loaded too
async function gpLoadAdminData(force) {
  if (typeof appMode === 'undefined' || appMode !== 'sc-admin') return;
  try {
    if (force || !scMasterFacilities || !Object.keys(scMasterFacilities).length) scMasterFacilities = (await fbGet('sc_facilities')) || {};
    scMasterProgress = scMasterProgress || {};
    var codes = Object.keys(scMasterFacilities).filter(function (c) { return gpIsSc(scMasterFacilities[c]); });
    await Promise.all(codes.filter(function (c) { return force || !scMasterProgress[c] || !Object.keys(scMasterProgress[c]).length; }).map(function (c) { return fbGet('sc_progress/' + c).then(function (p) { scMasterProgress[c] = p || {}; }, function () {}); }));
  } catch (e) { console.warn('[GP] admin data', e); }
  _gp.adminLoaded = 1;
}
async function gpOpen(force) {
  if (typeof appMode !== 'undefined' && appMode === 'sc-admin') await gpLoadAdminData(force);
  _gp.cache = force ? {} : _gp.cache; if (force) _gp.reCan = 1; await gpLoadCan(); if (gpFt0() !== 'sc' && typeof gpdLoad === 'function') await gpdLoad(gpCodes(), !!force); await gpLoadDec(gpCodes(), !!force); gpRender();
}
(function () {
  if (typeof nfAdminItems !== 'function') return;
  var oItems = nfAdminItems;
  nfAdminItems = function () { var L = oItems.apply(this, arguments); var i = L.findIndex(function (x) { return x.v === 'reports'; });
    var it = { v: 'gaps', l: 'Gaps & decisions', icon: 'ti-layout-grid', onclick: "nfAdminView('gaps')" }; var see = false; try { see = appMode === 'sc-admin' || scIsDistrict(); } catch (e) {} if (!see) return L; if (i >= 0) L.splice(i, 0, it); else L.push(it); return L; };
  var oApply = nfAdminApply;
  nfAdminApply = function () { document.body.classList.toggle('nfv-gaps', _nfOv.view === 'gaps'); return oApply.apply(this, arguments); };
  var oView = nfAdminView;
  nfAdminView = function (v) { var r = oView.apply(this, arguments); if (v === 'gaps') { gpRender(); gpOpen(); } return r; };
})();

// ── one-facility report: gaps by type and the action plan from the fixes (GD4) ──
function gpRptHTML(code) {
  var v = gpFac(code); if (!v) return '';
  var E = scEsc, T = {}, plan = [], today = scTodayStr(), F = v.f || {}, nm = function (m) { var s = (F.staff || {})[m] || {}; return (s.name || s.role || 'Staff') + (s.role ? ' (' + s.role + ')' : ''); };
  var RT = { A: 'Block / District', L: 'Training', R: 'Facility · record', P: 'Facility · practise' };
  GP_CATS.forEach(function (c) { T[c[0]] = { was: 0, open: 0, dec: 0 }; });
  v.items.forEach(function (x) { if (x.cat === 'train') return; var t = T[x.cat]; if (!t) return; if (x.was) t.was++; if (!x.open) return; t.open++;
    var d = gpDecOf(code, x.gkey); if (d) t.dec++; plan.push({ x: x, d: d }); });
  var h = '<h2 class="pb">Gaps by type<small>based on the NQAS standards · baseline → now</small></h2><table><thead><tr><th>Type</th><th class="c">Baseline</th><th class="c">Now</th><th class="c">Closed</th><th class="c">With a decision</th></tr></thead><tbody>'
    + GP_CATS.map(function (c) { var t = T[c[0]]; return '<tr><td><b style="color:' + c[3] + '">●</b> ' + E(c[1]) + '</td><td class="c">' + t.was + '</td><td class="c"><b>' + t.open + '</b></td><td class="c">' + Math.max(0, t.was - t.open) + '</td><td class="c">' + (t.dec || '—') + '</td></tr>'; }).join('') + '</tbody></table>';
  if (!plan.length) return h + '<div class="sm">No open gaps.</div>';
  var ord = {}; GP_CATS.forEach(function (c, i) { ord[c[0]] = i; });
  plan.sort(function (a, b) { return (ord[a.x.cat] - ord[b.x.cat]) || String(a.x.cp.id).localeCompare(String(b.x.cp.id)); });
  var late = plan.filter(function (p) { return p.d && gpLate(p.d); }).length;
  h += '<h2>Action plan<small>' + plan.length + ' open · ' + late + ' supply late</small></h2><table><thead><tr><th>Type</th><th>Checkpoint · gap</th><th>Who acts</th><th>Staff</th><th>Decision</th><th class="c">Status</th></tr></thead><tbody>'
    + plan.slice(0, 120).map(function (p) { var x = p.x, d = p.d, lt = d && gpLate(d), st = d ? (lt ? ['r', 'Late'] : (gpStTxt(d) ? ['g', gpStTxt(d)] : ['a', 'Waiting'])) : ['n', 'Open'];
      return '<tr><td>' + E(gpCat(x.cat)[1].split(' ')[0]) + '</td><td><b>' + E(x.cp.id) + '</b> ' + E(String(x.t).slice(0, 90)) + '</td><td>' + E(RT[x.route] || '') + '</td><td>' + E((x.owners || []).map(nm).join(', ').slice(0, 60)) + '</td><td>' + (d ? E(gpDecTxt(d).split(' · ')[0]) + '<small> · ' + E(d.byRole || '') + (d.due ? ' · by ' + gpDay(d.due) : '') + '</small>' : '<small>—</small>') + '</td><td class="c"><span class="pill ' + st[0] + '">' + E(st[1]) + '</span></td></tr>'; }).join('') + '</tbody></table>'
    + (plan.length > 120 ? '<div class="sm">… and ' + (plan.length - 120) + ' more in the app (Gaps & decisions → Excel).</div>' : '');
  return h;
}
(function () {
  if (typeof nfFacilityReportHTML === 'function') { var o = nfFacilityReportHTML;
    nfFacilityReportHTML = function (code) { var r = o.apply(this, arguments);
      try { var s = gpRptHTML(code); if (s) { var i = r.indexOf('<h2>Open corrective actions'); if (i < 0) i = r.indexOf('<div class="sig">'); if (i >= 0) r = r.slice(0, i) + s + r.slice(i); } } catch (e) { console.warn('[GP] report', e); }
      return r; }; }
  if (typeof nfRenderOverview === 'function') { var ov = nfRenderOverview;   // decisions ready for the report and the Supervisor before anyone opens them
    nfRenderOverview = function () { var r = ov.apply(this, arguments); try { if (!_gp._pre && typeof scMasterFacilities !== 'undefined' && Object.keys(scMasterFacilities || {}).length) { _gp._pre = 1; gpLoadDec(gpCodes()); } } catch (e) {} return r; }; }
})();
