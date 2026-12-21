// ══════════════════════════════════════════════════════════════
// GAPS & DECISIONS FOR UPHC · PHC · CHC (21 Dec 2026, designs Z1–Z4, approved)
//  • The same gap engine as the Sub-Centre, from the department cards: a checkpoint's lines at the latest baseline day
//    (was) and at the latest day (now) — ndMissed() on sc_dcards / sc_pcards, exactly as the department app scores them.
//  • Officials choose the facility type (Sub-Centres · UPHC · PHC · CHC): each type has its own checklist, so gaps are
//    counted per type. A department (Labour Room, NBSU …) is a second view: chart, tab, filter, the facility's own page.
//  • Names: a list line is named from its item ("Oxytocin out of stock"), a knowledge question from its topic
//    ("Staff couldn't answer: …"); other lines use a name written by HealSol (data/dept/gap-names.js, keyed by the
//    question) and show the question until one is written.
//  • A decision goes to the department team, its in-charge and the MO in-charge (and Pharmacy & Stores for drugs);
//    they see it on Today with Received / Not yet / Done (Z4), with their department's gap counts.
// ══════════════════════════════════════════════════════════════
var _gpd = { d: {}, at: {}, cl: {}, live: {}, ld: {}, sdec: null, sdecAt: 0 };
var GPD_SUF = { stock: [' out of stock', ' — स्टॉक में नहीं'], equip: [' not working', ' — काम नहीं कर रहा'], tests: [' test not available', ' — जाँच उपलब्ध नहीं'], yn: [' not available', ' — उपलब्ध नहीं'] };
function gpdIsDept(f) { try { return !!f && !f.migratedTo && typeof nfIsDeptFac === 'function' && nfIsDeptFac(f); } catch (e) { return false; } }
function gpTypeOf(f) { return gpIsSc(f) ? 'sc' : gpdIsDept(f) ? nfTypeOf(f) : ''; }
function gpFt() { return (_gp && _gp.ft) || 'sc'; }
function gpFtLab(n, T) { T = T || gpFt(); if (T === 'sc') return n === 1 ? 'Sub-Centre' : 'Sub-Centres'; var u = T.toUpperCase(); return n === 1 ? u : u + 's'; }
function gpdDeptName(T, id) { var cl = _gpd.cl[T], d = cl && (cl.depts || []).filter(function (x) { return x.id === id; })[0]; if (d) return d.name; var c = (NF_LEVELS[T] || {}).departments || []; var x = c.filter(function (y) { return y.id === id; })[0]; return x ? x.name : id; }

// ── loading: the checklist and published master of the type, and each facility's cards ──
async function gpdLoad(codes, force) {
  var F = scMasterFacilities || {}, T = {}; codes = (codes || []).filter(function (c) { return gpdIsDept(F[c]); });
  codes.forEach(function (c) { T[nfTypeOf(F[c])] = 1; });
  await Promise.all(Object.keys(T).map(async function (t) { if (_gpd.cl[t] && !force) return; var cfg = NF_LEVELS[t] || {};
    try { _gpd.cl[t] = await nfLoadData(cfg.checklist); } catch (e) { _gpd.cl[t] = null; }
    try { _gpd.live[t] = typeof nfDeptLive === 'function' ? await nfDeptLive(t) : await fbGet('shared/dept_master/' + t + '/live'); } catch (e) { _gpd.live[t] = null; } }));
  if (!_gpd.names && Object.keys(T).length) { try { _gpd.names = await nfLoadData('dept-gap-names'); } catch (e) { _gpd.names = {}; } _gp.cache = {}; }   // HealSol's names for the lines, loaded once
  await Promise.all(codes.map(function (c) { if (!force && _gpd.d[c] && Date.now() - (_gpd.at[c] || 0) < 60000) return null;
    return Promise.all([fbGet('sc_pcards/' + c).catch(function () { return null; }), fbGet('sc_dcards/' + c).catch(function () { return null; })])
      .then(function (r) { _gpd.d[c] = { pc: r[0] || {}, dc: r[1] || {} }; _gpd.at[c] = Date.now(); }); }));
}

// ── the engine: works on the global _nd (the department app's own, or a borrowed one for officials) ──
function gpdCat(it, row) {
  var k = it.k || '', std = String(row[3] || ''), m = (it.m || []).join('/') + '/' + String(row[6] || '');
  if (k === 'mcq' || k === 'know' || k === 'do' || k === 'use') return 'know';
  if (std === 'C4') return 'hr';
  if (k === 'stock') return 'drug'; if (k === 'tests' || (k === 'equip' && gpdIsTestGrp(it))) return 'dx'; if (k === 'equip') return 'equip';
  if (k === 'yn') return /^C1/.test(std) ? 'infra' : 'equip';
  if (k === 'disp' || k === 'obs' || k === 'avail') return 'infra';
  if (k === 'client' || k === 'people') return 'pat';
  if (k === 'rec' || k === 'sample') return 'rec';
  if (!k) { if (std === 'C5') return 'drug'; if (std === 'C6') return 'equip'; if (/^C[123]$/.test(std)) return 'infra'; if (/OB/.test(m)) return 'infra'; if (/PI/.test(m)) return 'pat'; if (/SI/.test(m)) return 'know'; }
  return 'rec';
}
function gpdIsTestGrp(it) { var g = String(it.g || ''); return /\btests?\b/i.test(g) && !/\bworking\b/i.test(g); }
function gpdSuf(it) {   // the words after the item: from the line kind, and for equipment from its question (working · complete · a test)
  var k = it.k || ''; if (k !== 'equip') return GPD_SUF[k];
  var g = String(it.g || ''); if (gpdIsTestGrp(it)) return GPD_SUF.tests; if (/\bworking\b/i.test(g)) return GPD_SUF.equip;
  if (/\bcomplete\b/i.test(g)) return [' not complete', ' — पूरा नहीं']; return GPD_SUF.yn;
}
function gpdName(it) {   // [name, question] — a list item or a question names itself; other lines from HealSol's list
  var hi = gpHi(), q = hi && it.h ? it.h : it.t, k = it.k || '';
  if (GPD_SUF[k]) { var nm = hi && it.h ? it.h : it.t, sf = gpdSuf(it); return [nm + (hi ? sf[1] : sf[0]), hi && it.gh ? it.gh : (it.g || '')]; }
  if (k === 'mcq') { var tp = it.tp || []; return [(hi ? 'स्टाफ़ उत्तर नहीं दे सका: ' : 'Staff couldn\'t answer: ') + ((hi && tp[1]) || tp[0] || q), q]; }
  var g = _gpd.names && _gpd.names[it.t]; if (g) return [hi && g[1] ? g[1] : g[0], q];
  return [q, ''];
}
function gpdLastDay(id, dept, cap) {
  var best = 0, dd = (_nd.cards || {})[dept] || {}, pp = (_nd.pcards || {})[dept] || {};
  Object.keys(dd).forEach(function (k) { var n = +k.slice(4); if (n > cap) return; if ((((dd[k] || {}).f) || {})[id] !== undefined && n > best) best = n; });
  Object.keys(pp).forEach(function (k) { var n = +k.slice(4); if (n > cap || n <= best) return;
    if (Object.keys(pp[k] || {}).some(function (m) { var c = pp[k][m] || {}; return c.done && !c.absent && (c.s || {})[id] !== undefined; })) best = n; });
  return best;
}
function gpdCompute(code, T, rows) {   // uses _nd; returns {items, ready}
  var cfg = _nd.cfg || {}, S = nfDeptShape(cfg), deps = {}, items = [], st = ndStaff(); ndDeptDefs().forEach(function (d) { deps[d.id] = d; });
  rows.forEach(function (row) { var id = row[0], dept = row[1]; if (!deps[dept]) return;
    var b = gpdLastDay(id, dept, S.bN); if (!b) return; var n = gpdLastDay(id, dept, 9999) || b;
    var its = (ndCt(id) || {}).items || []; if (!its.length) return;
    var mb = ndMissed(id, dept, b), mn = n === b ? mb : ndMissed(id, dept, n), set = ndDeptSet(dept);
    its.forEach(function (it, k) { var was = mb.indexOf(k + 1) >= 0, open = mn.indexOf(k + 1) >= 0; if (!was && !open) return;
      var cat = gpdCat(it, row), route = GP_UP[cat] ? 'A' : cat === 'know' ? 'L' : cat === 'pat' ? 'P' : 'R', nm = gpdName(it);
      var owners = Object.keys(st).filter(function (m) { return it.o && (st[m].role || cfg.inCharge) === it.o; }); if (!owners.length && set.lead) owners = [set.lead];
      var rc = {}; Object.keys(set.team || {}).forEach(function (m) { if (st[m]) rc[m] = 1; }); if (set.lead) rc[set.lead] = 1; owners.forEach(function (m) { rc[m] = 1; });
      Object.keys(st).forEach(function (m) { var r = st[m].role || cfg.inCharge; if (r === 'MOIC' || r === cfg.inCharge || (cfg.seeAll || []).indexOf(r) >= 0) rc[m] = 1; });
      if (cat === 'drug') { var ph = ndDeptSet('PH').lead; if (ph) rc[ph] = 1; }
      items.push({ code: code, cp: { id: id, t: row[5] || '', std: row[3] || '' }, ci: 0, di: b, s: { k: it.k || '' }, sid: String(k), j: k, cat: cat, route: route, owners: owners, rcpt: Object.keys(rc),
        dept: dept, deptName: (deps[dept] || {}).name || dept, t: nm[0], item: GPD_SUF[it.k || ''] ? (gpHi() && it.h ? it.h : it.t) : '', q: nm[1] && nm[1] !== nm[0] ? nm[1] : '', named: !!nm[1], was: was, open: open, fixedAt: n > b ? 'day ' + n : '', endline: false,
        gkey: T + ':' + id + '|' + k, tkey: cat === 'know' ? 'tp:' + T + '.' + dept : null }); }); });
  var ready = null;
  try { var pass = (cfg.passMark || {}).overall || 70, dl = Object.keys(deps), R = nfDeptReadiness(rows, ndLatest(), { pass: pass, depts: dl }), B = nfDeptReadiness(rows, ndLatest(S.bN), { pass: pass, depts: dl });
    if (R && R.n && R.overall != null) ready = { pct: Math.round(R.overall), base: B && B.n && B.overall != null ? Math.round(B.overall) : null }; } catch (e) { console.warn('[GPD] readiness', e); }
  return { items: items, ready: ready };
}
function gpdFac(code) {
  var F = scMasterFacilities || {}, f = F[code], T = nfTypeOf(f), D = _gpd.d[code], cl = _gpd.cl[T]; if (!D || !cl) return null;
  var sig = 'd' + (_gpd.at[code] || 0) + ':' + (_gpd.live[T] ? 1 : 0), C = _gp.cache[code]; if (C && C.sig === sig && C.lang === gpHi()) return C.v;
  var keep = typeof _nd !== 'undefined' ? _nd : null, v = null;
  try {
    var cfg = NF_LEVELS[T] || {}, live = _gpd.live[T] || {}, lay = nfDeptLayerRows(cl.items, live);
    _nd = { code: code, fac: f, cfg: cfg, cl: Object.assign({}, cl, { items: lay.rows }), plan: {}, cards: D.dc || {}, pcards: D.pc || {}, actions: {}, sel: {}, view: 'sum', byId: lay.all, live: live, ct: {}, base0: {}, lang: gpHi() ? 'hi' : 'en' };
    cl.items.forEach(function (r) { _nd.base0[r[0]] = r; });
    var r = gpdCompute(code, T, lay.rows); v = { code: code, f: f, items: r.items, ready: r.ready, type: T };
  } catch (e) { console.warn('[GPD]', code, e); v = { code: code, f: f, items: [], ready: null, type: T }; }
  finally { _nd = keep; }
  _gp.cache[code] = { sig: sig, lang: gpHi(), v: v }; return v;
}
// the existing screens call gpFac / gpoReady: a department facility answers from here
(function () {
  if (typeof gpFac === 'function') { var o = gpFac; gpFac = function (code, P0, f0) { var f = f0 || (scMasterFacilities || {})[code]; if (gpdIsDept(f)) return gpdFac(code); return o.apply(this, arguments); }; }
  if (typeof gpoReady === 'function') { var r0 = gpoReady; gpoReady = function (code) { if (gpdIsDept((scMasterFacilities || {})[code])) { var v = gpdFac(code); return v && v.ready; } return r0.apply(this, arguments); }; }
  if (typeof gpDefMsg === 'function') { var om = gpDefMsg; gpDefMsg = function () { var M = om.apply(this, arguments), g = (_gp.dg || {}).g, x = g && g.facs[Object.keys(g.facs)[0]];
    if (x && x.dept) { var T = gpFt().toUpperCase(); if (x.item && (_gp.dg.kind === 'supply' || _gp.dg.kind === 'up' || _gp.dg.kind === 'no')) { M.en = M.en.split(g.t).join(x.item); M.hi = M.hi.split(g.t).join(x.item); } M.en = M.en.replace(/your Sub-Centre/g, 'the ' + x.deptName + ' of your ' + T); M.hi = M.hi.replace(/आपके उप-केंद्र/g, 'आपके ' + T + ' के ' + x.deptName); } return M; }; }
  if (typeof gpDecPaint === 'function') { var op = gpDecPaint; gpDecPaint = function () { op.apply(this, arguments);
    try { var g = (_gp.dg || {}).g, x = g && g.facs[Object.keys(g.facs)[0]]; if (!x || !x.dept) return; var ov = document.getElementById('gp-dec'); if (!ov) return;
      var lb = [].slice.call(ov.querySelectorAll('.gp-lb')).filter(function (e) { return /MESSAGE|संदेश/.test(e.textContent); })[0]; if (!lb || ov.querySelector('.gpd-rc')) return;
      var T = gpFt().toUpperCase(), drug = g.cat === 'drug', el = document.createElement('div'); el.className = 'gpd-rc';
      el.innerHTML = '<div class="gp-lb">' + gpE(gpT('WHO RECEIVES IT AT EACH ' + T, 'हर ' + T + ' पर कौन पाएगा')) + '</div><div class="gp-note">' + gpE(gpT('The ' + x.deptName + ' team and its in-charge' + (drug ? ', the Pharmacy & Stores in-charge' : '') + ' and the MO in-charge. Each sees it on Today under "From the Block and District" and taps Received, Not yet or Done.', x.deptName + ' की टीम और प्रभारी' + (drug ? ', फ़ार्मेसी और स्टोर प्रभारी' : '') + ' और MO प्रभारी। सब इसे Today पर "ब्लॉक और ज़िले से" में देखेंगे।')) + '</div>';
      lb.parentNode.insertBefore(el, lb);
      var ns = ov.querySelectorAll('.gp-dlg > .gp-note'), nt = ns[ns.length - 1]; if (nt && /CHO|Supervisor|सुपरवाइ/.test(nt.textContent)) nt.remove();   // the Sub-Centre note (CHO · Supervisor) does not apply
    } catch (e) { console.warn('[GPD]', e); } }; }
})();

// ── officials: the facility type ──
function gpdTypes() { var F = scMasterFacilities || {}, n = {}; var L = []; try { L = scVisibleFacilityCodes(); } catch (e) {} L.forEach(function (c) { var t = gpTypeOf(F[c]); if (t) n[t] = (n[t] || 0) + 1; }); return n; }
function gpdTypeChipsHTML() {
  var n = gpdTypes(), ks = ['sc', 'uphc', 'phc', 'chc'].filter(function (t) { return n[t]; }); if (ks.length < 2 && (!ks.length || ks[0] === gpFt())) return '';
  return '<div class="gpd-ft" role="group" aria-label="Facility type"><span class="gpd-k">' + gpE(gpT('Facility type', 'केंद्र प्रकार')) + '</span>' + ks.map(function (t) { return '<button type="button" class="' + (gpFt() === t ? 'on' : '') + '" onclick="gpdSetType(\'' + t + '\')">' + gpE(gpFtLab(2, t) + ' · ' + n[t]) + '</button>'; }).join('')
    + '<span class="gp-sm">' + gpE(gpT('Each type has its own checklist, so their gaps are counted separately.', 'हर प्रकार की अपनी चेकलिस्ट है, इसलिए कमियाँ अलग गिनी जाती हैं।')) + '</span></div>';
}
async function gpdSetType(t) {
  _gp.ft = t; _gp.dpt = ''; _gp.cat = ''; _gp.pg = 1; _gp.blk = ''; if (window._gpo) { _gpo.fac = ''; _gpo.comN = 10; _gpo.fdpt = ''; } if (_gp.tab === 'up' || _gp.tab === 'off') _gp.tab = 'over';
  var codes = gpCodes(); if (t !== 'sc') { _gp.ldt = 1; gpRender(); await gpdLoad(codes); } await gpLoadDec(codes); _gp.ldt = 0; gpRender();
}
// a department filter for the whole view (chart, tab, common gaps)
function gpdSetDept(d) { _gp.dpt = d || ''; _gp.pg = 1; if (window._gpo) _gpo.comN = 10; gpRender(); }
function gpdDeptTotals(D) {
  var o = {}; D.codes.forEach(function (c) { var v = gpFac(c); if (!v) return; v.items.forEach(function (x) { if (!x.dept || x.cat === 'train') return; var r = o[x.dept] || (o[x.dept] = { id: x.dept, name: x.deptName, open: 0, was: 0, need: 0, facs: {} }); if (x.was) r.was++; if (x.open) { r.open++; r.facs[c] = (r.facs[c] || 0) + 1; } }); });
  (D.groups || []).forEach(function (g) { var x = g.facs[Object.keys(g.facs)[0]]; if (x && o[x.dept] && g.needs) o[x.dept].need++; });
  return Object.keys(o).map(function (k) { return o[k]; }).sort(function (a, b) { return b.open - a.open; });
}
function gpdDeptBarsHTML(D) {
  var L = gpdDeptTotals(D), mx = Math.max.apply(null, [1].concat(L.map(function (r) { return r.open; })));
  return '<div class="gpo-card"><div class="gpo-h"><b>' + gpE(gpT('By department', 'विभाग अनुसार')) + '</b><span>' + gpE(gpT('open gaps now · tap one → its items and facilities', 'अभी खुली कमियाँ · दबाएँ → चीज़ें और केंद्र')) + '</span></div>'
    + (L.length ? L.slice(0, 8).map(function (r) { return '<button type="button" class="gpd-bar" onclick="gpdSetDept(\'' + gpJ(r.id) + '\');_gp.tab=\'types\';gpRender()"><span>' + gpE(r.name) + '</span><span class="tr"><i style="width:' + Math.round(r.open * 100 / mx) + '%"></i></span><b>' + gpoNum(r.open) + '</b></button>'; }).join('') + (L.length > 8 ? '<button type="button" class="gp-lnk" onclick="_gp.tab=\'dept\';gpRender()">' + gpE(gpT('+ ' + (L.length - 8) + ' more departments', '+ ' + (L.length - 8) + ' और विभाग')) + ' ›</button>' : '')
      : '<div class="nfo-empty sm">' + gpE(gpT('No gaps yet — they come from the baseline.', 'अभी कोई कमी नहीं — बेसलाइन से आएँगी।')) + '</div>') + '</div>';
}
function gpdDeptTabHTML() {
  var D = gpData(), L = gpdDeptTotals(D), T = gpFt();
  return '<div class="gp-info">' + gpE(gpT('Every department of the ' + gpFtLab(2) + ' in view. Tap one → its gaps by type, for all these facilities.', 'हर विभाग। दबाएँ → उसकी कमियाँ।')) + '</div>'
    + (L.length ? '<div class="gp-tw"><table class="gp-t"><thead><tr><th>' + gpE(gpT('Department', 'विभाग')) + '</th><th>' + gpE(gpT('Open gaps', 'खुली कमियाँ')) + '</th><th>' + gpE(gpT('At baseline', 'बेसलाइन')) + '</th><th>' + gpE(gpT('Need a decision', 'निर्णय बाकी')) + '</th><th>' + gpE(gpFtLab(2)) + '</th><th></th></tr></thead><tbody>'
      + L.map(function (r) { return '<tr><td><b>' + gpE(r.name) + '</b></td><td><b>' + gpoNum(r.open) + '</b></td><td>' + gpoNum(r.was) + '</td><td>' + (r.need ? '<b class="hl-r">' + r.need + '</b>' : '0') + '</td><td>' + Object.keys(r.facs).length + '</td><td class="gp-r"><button type="button" class="gp-btn o" onclick="gpdSetDept(\'' + gpJ(r.id) + '\');_gp.tab=\'types\';gpRender()">' + gpE(gpT('See its gaps', 'कमियाँ देखें')) + '</button></td></tr>'; }).join('') + '</tbody></table></div>'
      : '<div class="nfo-empty sm">' + gpE(gpT('No gaps yet — they come from the baseline.', 'अभी कोई कमी नहीं — बेसलाइन से आएँगी।')) + '</div>');
}
function gpdDeptFilterHTML() {
  if (gpFt() === 'sc') return ''; var D0 = _gp.dpt; if (!D0) return '';
  return '<div class="gp-chips gpd-df"><span class="gp-sm">' + gpE(gpT('Department: ', 'विभाग: ')) + '</span><button type="button" class="on" onclick="gpdSetDept(\'\')">' + gpE(gpdDeptName(gpFt(), D0)) + ' ×</button></div>';
}
function gpdDeptSelectHTML() {
  if (gpFt() === 'sc') return ''; var D = gpData(), L = gpdDeptTotals(Object.assign({}, D, { groups: [] }));
  return '<select class="gpd-sel" aria-label="Department" onchange="gpdSetDept(this.value)"><option value="">' + gpE(gpT('All departments', 'सभी विभाग')) + '</option>' + L.map(function (r) { return '<option value="' + gpE(r.id) + '"' + (_gp.dpt === r.id ? ' selected' : '') + '>' + gpE(r.name + ' · ' + r.open) + '</option>'; }).join('') + '</select>';
}
// Z1 · where the gaps are: facility × department
function gpdHeatHTML(codes) {
  var per = {}, tot = {}; codes.forEach(function (c) { var v = gpFac(c), o = {}; (v ? v.items : []).forEach(function (x) { if (x.open && x.dept) { o[x.dept] = (o[x.dept] || 0) + 1; tot[x.dept] = (tot[x.dept] || 0) + 1; } }); per[c] = o; });
  var ds = Object.keys(tot).sort(function (a, b) { return tot[b] - tot[a]; }), top = ds.slice(0, 7), rest = ds.slice(7), mx = {};
  top.forEach(function (d) { mx[d] = 1; codes.forEach(function (c) { mx[d] = Math.max(mx[d], per[c][d] || 0); }); });
  var rmx = 1; codes.forEach(function (c) { rmx = Math.max(rmx, rest.reduce(function (n, d) { return n + (per[c][d] || 0); }, 0)); });
  var rows = codes.map(function (c) { var r = gpoReady(c), t = Object.keys(per[c]).reduce(function (n, d) { return n + per[c][d]; }, 0), ro = rest.reduce(function (n, d) { return n + (per[c][d] || 0); }, 0);
    return { t: t, h: '<tr class="gpo-fr"><th scope="row" class="l"><button type="button" class="gpo-fl" onclick="gpoOpenFac(\'' + gpJ(c) + '\')">' + gpE(gpoFname(c)) + '</button></th>' + top.map(function (d) { var v = per[c][d] || 0, col = gpoHeat(v, mx[d]); return '<td style="background:' + col[0] + ';color:' + col[1] + '">' + v + '</td>'; }).join('') + (rest.length ? '<td>' + ro + '</td>' : '') + '<td class="rd">' + (r ? r.pct + '%' : '—') + '</td></tr>' }; }).sort(function (a, b) { return b.t - a.t; });
  return '<div class="gpo-card"><div class="gpo-h"><b>' + gpE(gpT('Where the gaps are', 'कमियाँ कहाँ हैं')) + '</b><span>' + gpE(gpT('open gaps per ' + gpFtLab(1) + ', by department · darker = more', 'हर केंद्र में खुली कमियाँ, विभाग अनुसार · गहरा = ज़्यादा')) + '</span></div>'
    + (ds.length ? '<div class="gpo-hw"><table class="gpo-hm"><thead><tr><th scope="col" class="l">' + gpE(gpFtLab(1)) + '</th>' + top.map(function (d) { return '<th scope="col" title="' + gpE(gpdDeptName(gpFt(), d)) + '">' + gpE(d) + '</th>'; }).join('') + (rest.length ? '<th scope="col">+' + rest.length + '</th>' : '') + '<th scope="col">' + gpE(gpT('Readiness', 'तैयारी')) + '</th></tr></thead><tbody>' + rows.map(function (r) { return r.h; }).join('') + '</tbody></table></div>' : '<div class="nfo-empty sm">' + gpE(gpT('No gaps yet.', 'अभी कोई कमी नहीं।')) + '</div>')
    + '<span class="gp-sm">' + gpE(gpT('Tap a ' + gpFtLab(1) + ' → its own gap page, by department.', 'केंद्र दबाएँ → उसका पेज, विभाग अनुसार।')) + '</span></div>';
}
// Z2 · one UPHC / PHC / CHC, by department
function gpdFacHTML(code) {
  var v = gpFac(code), F = scMasterFacilities || {}, f = F[code] || {}, can = gpCanDecide(), T = gpFt(); if (!v) { _gpo.fac = ''; return gpOverHTML(); }
  var r = v.ready, L = v.items.filter(function (x) { return x.open && x.cat !== 'train'; }), was = v.items.filter(function (x) { return x.was; }).length, today = scTodayStr();
  var needL = L.filter(function (x) { return (GP_UP[x.cat] || x.route === 'A' || x.route === 'L') && !gpDecOf(code, x.gkey); }), fixing = L.filter(function (x) { return x.route === 'R' || x.route === 'P'; }).length;
  var sup = 0, late = 0; L.forEach(function (x) { var d = gpDecOf(code, x.gkey); if (d && d.kind === 'supply' && d.st !== 'received') { sup++; if (gpLate(d)) late++; } });
  var day = null; try { if (f.startDate) day = Math.floor((new Date(today + 'T00:00:00Z') - new Date(f.startDate + 'T00:00:00Z')) / 864e5) + 1; } catch (e) {}
  var byD = {}; L.forEach(function (x) { var o = byD[x.dept] || (byD[x.dept] = { id: x.dept, name: x.deptName, L: [] }); o.L.push(x); });
  var DL = Object.keys(byD).map(function (k) { return byD[k]; }).sort(function (a, b) { return b.L.length - a.L.length; }), sel = _gpo.fdpt && byD[_gpo.fdpt] ? _gpo.fdpt : '';
  var h = '<nav class="gpo-crumb" aria-label="Level"><button type="button" class="gpo-cl" onclick="gpoBack()">‹ ' + gpE((f.district || gpT('All', 'सभी')) + ' · ' + gpFtLab(2)) + '</button> <span aria-hidden="true">›</span> <b>' + gpE(f.name || code) + '</b></nav>';
  h += '<div class="gpo-fh"><div><h2>' + gpE(f.name || code) + '</h2><span class="gp-sm">' + gpE([f.block ? f.block + gpT(' block', ' ब्लॉक') : '', day ? gpT('Day ', 'दिन ') + day : '', r ? gpT('readiness ', 'तैयारी ') + r.pct + '%' + (r.base != null ? gpT(' (baseline ', ' (बेसलाइन ') + r.base + '%)' : '') : ''].filter(Boolean).join(' · ')) + '</span></div><span class="sp"></span><button type="button" class="gp-btn o" onclick="_gp.fFac=\'' + gpJ(code) + '\';gpXlsx(this)">' + gpE(gpT('Excel', 'एक्सेल')) + '</button></div>';
  h += '<div class="gpo-kpi">'
    + '<div class="gpo-k"><small>' + gpE(gpT('Open gaps', 'खुली कमियाँ')) + '</small><b>' + gpoNum(L.length) + '</b><span>' + gpE(gpT('was ', 'था ') + gpoNum(was) + gpT(' at baseline', ' बेसलाइन')) + '</span></div>'
    + '<div class="gpo-k"><small>' + gpE(gpT('Need a decision', 'निर्णय बाकी')) + '</small><b class="' + (needL.length ? 'r' : '') + '">' + needL.length + '</b><span>' + gpE(gpT('for the Block / District', 'ब्लॉक / ज़िले के लिए')) + '</span></div>'
    + '<div class="gpo-k"><small>' + gpE(gpT('Fixing at the ' + T.toUpperCase(), T.toUpperCase() + ' पर सुधार')) + '</small><b>' + fixing + '</b><span>' + gpE(gpT('on the department teams\' lists', 'विभाग टीमों की सूची में')) + '</span></div>'
    + '<div class="gpo-k"><small>' + gpE(gpT('Waiting for supply', 'आपूर्ति की प्रतीक्षा')) + '</small><b>' + sup + '</b><span>' + (late ? '<em class="r">' + late + gpE(gpT(' late', ' देर से')) + '</em>' : gpE(gpT('none late', 'कोई देर नहीं'))) + '</span></div></div>';
  h += '<div class="gp-chips gpd-dc"><button type="button" class="' + (!sel ? 'on' : '') + '" onclick="_gpo.fdpt=\'\';_gpo.fpg=1;gpRender()">' + gpE(gpT('All departments · ', 'सभी विभाग · ') + L.length) + '</button>' + DL.map(function (d) { return '<button type="button" class="' + (sel === d.id ? 'on' : '') + '" onclick="_gpo.fdpt=\'' + gpJ(d.id) + '\';_gpo.fpg=1;gpRender()">' + gpE(d.name + ' · ' + d.L.length) + '</button>'; }).join('') + '</div>';
  var RT = { A: gpT('Block / District', 'ब्लॉक / ज़िला'), L: gpT('Training', 'प्रशिक्षण'), R: gpT('The ' + T.toUpperCase(), T.toUpperCase()), P: gpT('The ' + T.toUpperCase(), T.toUpperCase()) };
  var st = f.staff || {}, nm = function (m) { var s = st[m] || {}; return String(s.name || s.role || '').split(' ')[0] + (s.role ? ' (' + s.role + ')' : ''); };
  var shown = sel ? DL.filter(function (d) { return d.id === sel; }) : DL, lim = 8 * (_gpo.fpg || 1);
  h += shown.length ? shown.map(function (d) { var set = (f.depts || {})[d.id] || {}, team = Object.keys(set.team || {}).length, list = d.L.slice().sort(function (a, b) { var na = (GP_UP[a.cat] || a.route === 'A') && !gpDecOf(code, a.gkey), nb = (GP_UP[b.cat] || b.route === 'A') && !gpDecOf(code, b.gkey); return nb - na; }), n = Math.min(list.length, sel ? lim * 2 : lim);
      return '<div class="gpo-card"><div class="gpo-h"><b>' + gpE(d.name + gpT(' · ', ' · ') + d.L.length + gpT(' open', ' खुली')) + '</b><span>' + gpE((set.lead ? gpT('in-charge: ', 'प्रभारी: ') + nm(set.lead) : '') + (team ? gpT(' · team of ', ' · टीम ') + team : '')) + '</span></div>'
        + '<div class="gp-tw"><table class="gp-t"><thead><tr><th>' + gpE(gpT('Gap', 'कमी')) + '</th><th>' + gpE(gpT('Type', 'प्रकार')) + '</th><th>' + gpE(gpT('Who fixes', 'कौन सुधारेगा')) + '</th><th>' + gpE(gpT('Decision', 'निर्णय')) + '</th><th></th></tr></thead><tbody>'
        + list.slice(0, n).map(function (x) { var c = gpCat(x.cat), dd = gpDecOf(code, x.gkey), up = GP_UP[x.cat] || x.route === 'A' || x.route === 'L';
          var stx = dd ? '<span class="gpo-chip ' + (gpLate(dd) ? 'r' : 'g') + '">' + gpE(dd.kind === 'self' ? gpSelfTxt(dd) : gpDecTxt(dd).split(' · ')[0]) + (gpStTxt(dd) ? ' · ' + gpE(gpStTxt(dd)) : '') + '</span>' : up ? '<span class="gpo-chip r">' + gpE(gpT('No decision yet', 'अभी निर्णय नहीं')) + '</span>' : '<span class="gp-sm">' + gpE(gpT('On the team\'s list', 'टीम की सूची में')) + '</span>';
            var who = x.route === 'R' || x.route === 'P' ? RT.R + ((x.owners || []).length ? ' · ' + nm(x.owners[0]) : '') : RT[x.route];
            return '<tr><td><b>' + gpE(x.t) + '</b><small class="gp-sm">' + gpE(x.cp.id + (x.q ? ' · ' + x.q.slice(0, 90) : '')) + '</small></td><td><span class="gpo-chip" style="background:' + c[4] + ';color:' + c[3] + '">' + gpE(gpT(c[1], c[2]).split(' ')[0]) + '</span></td><td>' + gpE(who) + '</td><td>' + stx + '</td><td class="gp-r">' + (can && up && !dd ? '<button type="button" class="gp-btn' + (x.route === 'L' ? ' o' : '') + '" onclick="gpDecide(\'' + gpJ(x.gkey) + '\',\'' + gpJ(code) + '\')">' + gpE(x.route === 'L' ? gpT('Plan training', 'प्रशिक्षण तय करें') : gpT('Decide', 'निर्णय लें')) + '</button>' : '') + '</td></tr>'; }).join('')
        + '</tbody></table></div>' + (n < list.length ? '<button type="button" class="gp-lnk" onclick="_gpo.fdpt=\'' + gpJ(d.id) + '\';_gpo.fpg=(_gpo.fpg||1)+' + (sel ? 1 : 0) + ';gpRender()">' + gpE(gpT('Show ' + (list.length - n) + ' more in ' + d.name, d.name + ' में ' + (list.length - n) + ' और')) + ' ›</button>' : '') + '</div>'; }).join('')
    : '<div class="nfo-empty sm">' + gpE(gpT('Nothing open.', 'कुछ खुला नहीं।')) + '</div>';
  h += '<div class="gp-info">' + gpE(gpT('Same rules as the Sub-Centre: drugs, equipment, HR and building gaps need the Block or District; records, display and practice gaps are fixed by the ' + T.toUpperCase() + '\'s department teams; knowledge gaps go to training.', 'उप-केंद्र जैसे नियम: दवा, उपकरण, HR और भवन की कमियाँ ब्लॉक या ज़िले से; रिकॉर्ड और अभ्यास विभाग टीमें सुधारेंगी; ज्ञान की कमियाँ प्रशिक्षण से।')) + '</div>';
  return h;
}
// trainings for UPHC / PHC / CHC: what is planned, and knowledge gaps by department (until their training lists come)
function gpdTrainHTML(codes, can) {
  var T = gpFt(), hs = appMode === 'sc-admin', ofl = typeof trOfficial === 'function' && trOfficial();
  var R = typeof trDemand === 'function' ? trDemand(codes).filter(function (r) { return r.kind === 'tp'; }).sort(function (a, b) { return b.n - a.n; }) : [];
  var h = (typeof trPlannedHTML === 'function' ? trPlannedHTML(codes) : '') + '<div class="tr-card"><div class="tr-ch"><b>' + gpE(gpT('Knowledge gaps by department', 'विभाग अनुसार ज्ञान की कमियाँ')) + '</b><span class="gp-sm">' + gpE(gpT('the ' + T.toUpperCase() + ' training list comes later; until then a session is asked for by department', T.toUpperCase() + ' प्रशिक्षण सूची बाद में; तब तक सत्र विभाग अनुसार')) + '</span></div>';
  if (!R.length) return h + '<div class="nfo-empty sm">' + gpE(gpT('No knowledge gaps yet.', 'अभी ज्ञान की कोई कमी नहीं।')) + '</div></div>';
  return h + '<div class="gp-tw"><table class="gp-t"><thead><tr><th>' + gpE(gpT('Department', 'विभाग')) + '</th><th>' + gpE(gpT('Staff', 'स्टाफ़')) + '</th><th>' + gpE(gpT('Open gaps', 'खुली कमियाँ')) + '</th><th>' + gpE(gpT('With HealSol', 'HealSol के पास')) + '</th><th></th></tr></thead><tbody>'
    + R.map(function (r) { var S = trStatus(r.tkey, codes), k = gpJ(r.tkey);
      var b = hs ? '<button type="button" class="gp-btn' + (S.k === 'planned' ? ' o' : '') + '" onclick="trPlan(\'' + k + '\')">' + gpE(S.k === 'planned' ? gpT('Plan another', 'एक और') : gpT('Plan a session', 'सत्र तय करें')) + '</button>' : ofl ? (S.k ? '<button type="button" class="gp-btn o" onclick="trAskOpen(\'' + k + '\')">' + gpE(S.k === 'asked' ? gpT('See request', 'अनुरोध देखें') : gpT('Ask again', 'फिर माँगें')) + '</button>' : '<button type="button" class="gp-btn" onclick="trAskOpen(\'' + k + '\')">' + gpE(gpT('Ask for a session', 'सत्र माँगें')) + '</button>') : '';
      return '<tr><td><b>' + gpE(r.t) + '</b><small class="gp-sm">' + gpE(Object.keys(r.roles).join(', ')) + '</small></td><td><b>' + r.n + '</b><small class="gp-sm">' + gpE(r.nfac + gpFs(r.nfac)) + '</small></td><td>' + r.gaps + '</td><td>' + trStatusHTML(S) + '</td><td class="gp-r">' + b + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
}

// ══ Z4 · the department team's Today: from the Block and District, and our gaps ══
function gpdMyDepts() { var me = ndMob(); if (ndSeesAll(me) || ndIsInCharge(me) || ndRole(me) === 'MOIC') return { all: true, ids: ndDeptDefs().map(function (d) { return d.id; }) }; return { all: false, ids: ndDeptDefs().filter(function (d) { return ndIsMember(d.id, me); }).map(function (d) { return d.id; }) }; }
function gpdStaffDecs() {
  var X = _gpd.sdec || {}, me = ndMob(), my = gpdMyDepts(), wk = gpAddDays(scTodayStr(), -14);
  return Object.keys(X).map(function (id) { return Object.assign({ id: id }, X[id]); }).filter(function (d) { if (!d || d.kind === 'self' || d.st === 'closed') return false;
    var dep = String(d.gkey || '').split(':')[1] || ''; dep = dep.split('-')[0];
    var mine = (d.mobs || {})[me] || (dep && my.ids.indexOf(dep) >= 0); if (!mine) return false;
    var fin = d.st === 'received' || d.st === 'done' || d.st === 'noted'; return !fin || String((d.rx || {}).at || d.at).slice(0, 10) >= wk; }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
}
function gpdStaffHTML() {
  if (!_nd || _nd.view || typeof gpdCompute !== 'function') return '';
  var my = gpdMyDepts(); if (!my.ids.length) return ''; var T = (_nd.cfg || {}).id || nfTypeOf(_nd.fac), hi = ndLang && ndLang() === 'hi', tt = function (en, h0) { return hi && h0 ? h0 : en; };
  var L = gpdStaffDecs(), items = [];
  try { var lay = nfDeptLayerRows(_nd.cl.items, _nd.live || {}); items = gpdCompute(_nd.code, T, lay.rows).items; } catch (e) { console.warn('[GPD] staff', e); }
  var dn = my.all ? tt('All departments', 'सभी विभाग') : my.ids.map(function (d) { return ndDeptDef(d).name; }).join(', ');
  var open = items.filter(function (x) { return x.open && (my.all || my.ids.indexOf(x.dept) >= 0); }), we = 0, blk = 0, tr = 0, sup = 0, decs = {};
  Object.keys(_gpd.sdec || {}).forEach(function (id) { var d = _gpd.sdec[id]; if (d && d.st !== 'closed' && d.kind !== 'self') { var o = decs[d.gkey]; if (!o || String(d.at) > String(o.at)) decs[d.gkey] = d; } });
  open.forEach(function (x) { var d = decs[x.gkey]; if (x.route === 'L') tr++; else if (d && d.kind === 'supply' && d.st !== 'received') sup++; else if (GP_UP[x.cat] || x.route === 'A') blk++; else we++; });
  var h = '<div class="gpd-my" id="gpd-my">';
  if (L.length) h += '<div class="gpd-c"><span class="gpd-k">' + ndEsc(tt('From the Block and District · ', 'ब्लॉक और ज़िले से · ') + dn) + '</span>' + L.slice(0, 5).map(function (d) { var c = gpCat(d.cat), done = d.st === 'received' || d.st === 'done' || d.st === 'noted';
      var acts = done ? '<span class="gpd-ok">✓ ' + ndEsc(gpStTxt(d)) + '</span>' : d.kind === 'supply' ? '<button type="button" onclick="gpdAck(\'' + gpJ(d.id) + '\',\'received\',this)">' + ndEsc(tt('Received', 'मिल गया')) + '</button><button type="button" class="o" onclick="gpdAck(\'' + gpJ(d.id) + '\',\'notyet\',this)">' + ndEsc(tt('Not yet', 'अभी नहीं')) + '</button>' : d.kind === 'fac' ? '<button type="button" onclick="gpdAck(\'' + gpJ(d.id) + '\',\'done\',this)">' + ndEsc(tt('Done', 'हो गया')) + '</button>' : d.kind === 'train' ? '<button type="button" onclick="gpdAck(\'' + gpJ(d.id) + '\',\'noted\',this)">' + ndEsc(tt('Noted', 'नोट किया')) + '</button>' : '';
      return '<div class="gpd-m"><div><span class="gpd-chip" style="background:' + c[4] + ';color:' + c[3] + '">' + ndEsc(String(gpT(c[1], c[2])).split(' ')[0].toUpperCase()) + '</span><small>' + ndEsc((d.byRole || '') + ' · ' + gpDay(String(d.at).slice(0, 10))) + '</small></div><b>' + ndEsc(d.t || '') + '</b><span>' + ndEsc(hi && d.msgHi ? d.msgHi : String(d.msg || '').replace(/ — [^—]+$/, '')) + '</span>' + (acts ? '<div class="gpd-a">' + acts + '</div>' : '') + '</div>'; }).join('') + '</div>';
  if (open.length) h += '<div class="gpd-c"><div class="gpd-hd"><span class="gpd-k">' + ndEsc(tt('Our gaps · ', 'हमारी कमियाँ · ') + dn) + '</span><small>' + open.length + ndEsc(tt(' open', ' खुली')) + '</small></div><div class="gpd-g">'
    + [[we, tt('we fix', 'हम सुधारेंगे')], [blk, tt('with the Block / District', 'ब्लॉक / ज़िले के पास')], [tr, tt('training', 'प्रशिक्षण')], [sup, tt('waiting for supply', 'आपूर्ति की प्रतीक्षा')]].map(function (x) { return '<div><b>' + x[0] + '</b><small>' + ndEsc(x[1]) + '</small></div>'; }).join('') + '</div></div>';
  return h === '<div class="gpd-my" id="gpd-my">' ? '' : h + '</div>';
}
async function gpdStaffLoad(force) {
  if (!_nd || !_nd.code) return; if (!force && _gpd.sdec && Date.now() - _gpd.sdecAt < 60000) return;
  try { _gpd.sdec = (await fbGet('sc_gd/' + _nd.code)) || {}; } catch (e) { _gpd.sdec = _gpd.sdec || {}; } _gpd.sdecAt = Date.now();
}
async function gpdAck(id, st, btn) {
  var d = (_gpd.sdec || {})[id]; if (!d || !_nd) return; if (btn) btn.disabled = true;
  var me = ndMob(), rx = { at: rqNowSafe(), by: ndName(me), mob: me, role: ndRole(me) };
  try { await db.ref('sc_gd/' + _nd.code + '/' + id).update({ st: st, rx: rx }); d.st = st; d.rx = rx; } catch (e) { if (btn) btn.disabled = false; ndToast(ndLang && ndLang() === 'hi' ? 'सेव नहीं हुआ — फिर कोशिश करें।' : 'Could not save — try again.', 'err'); return; }
  ndToast(st === 'notyet' ? (ndLang() === 'hi' ? 'नोट किया — ज़िले को दिखेगा।' : 'Noted — the District sees it has not arrived.') : (ndLang() === 'hi' ? 'धन्यवाद — दर्ज हुआ।' : 'Thank you — recorded. The line is checked again on your team\'s list.'), 'ok');
  gpdStaffPaint();
}
function rqNowSafe() { try { return rqNow(); } catch (e) { return new Date().toISOString(); } }
function gpdStaffPaint() {
  try { var app = document.getElementById('nf-dept-app'); if (!app || !_nd || _nd.view || _nd.card || _nd.screen || (_nd.tab && _nd.tab !== 'today')) return;
    var old = document.getElementById('gpd-my'); var h = gpdStaffHTML(); if (old) { if (h) old.outerHTML = h; else old.remove(); return; } if (!h) return;
    var top = app.querySelector('.nst-hero') || app.querySelector('.nst-top') || app.querySelector('.nx-top'), el = document.createElement('div'); el.innerHTML = h; el = el.firstChild;   // after the day's cards, as on the Sub-Centre
    if (top && top.parentNode) top.parentNode.insertBefore(el, top.nextSibling); else { var x = app.querySelector('.nx') || app; x.insertBefore(el, x.firstChild); } } catch (e) { console.warn('[GPD] paint', e); }
}
(function () {
  var hook = function () { if (typeof ndRender !== 'function' || ndRender._gpd) return; var o = ndRender;
    ndRender = function () { var r = o.apply(this, arguments);
      try { if (_nd && !_nd.view && (!_nd.tab || _nd.tab === 'today') && !_nd.card && !_nd.screen) { gpdStaffPaint(); if (!_gpd.sld && (!_gpd.sdec || Date.now() - _gpd.sdecAt > 60000)) { _gpd.sld = 1; gpdStaffLoad().then(function () { _gpd.sld = 0; gpdStaffPaint(); }, function () { _gpd.sld = 0; }); } } } catch (e) {}
      return r; }; ndRender._gpd = 1; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else setTimeout(hook, 0);
})();
