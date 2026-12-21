// ══════════════════════════════════════════════════════════════
// GAPS · OVERVIEW WITH CHARTS AND DRILL-DOWN (9 Dec 2026, design V1 · V2 · V3)
//  HealSol, District Admin and Block MOIC — the first tab of "Gaps & decisions":
//  top numbers · gaps by type (baseline → now) · how fast gaps close (week by week, from the fix dates)
//  most common gaps (decide once for all) · where the gaps are (heat grid: districts / blocks → Sub-Centres)
//  tap a Sub-Centre → its own page: by type against the block, who has the open lines, the gap list
// ══════════════════════════════════════════════════════════════
_gp.tab = 'over';
var _gpo = { com: 'all', open: {}, fac: '', fseg: 'need', fpg: 1, rd: {} };

function gpoReady(code) {   // readiness as the facility itself sees it (same function as the CHO's Today)
  var v = gpFac(code); if (!v) return null; var C = _gp.cache[code] || {};
  if (C.rd && C.rdSig === C.sig) return C.rd;
  var P = ((typeof scMasterProgress !== 'undefined' && scMasterProgress) || {})[code] || {}, A = null;
  try { A = scFacilityReadiness(v.f.progId || 'nqas_12A', P, v.f.staff || {}); } catch (e) {}
  var r = A && A.max ? { pct: A.pct, base: A.baseline && A.baseline.assessed ? A.baseline.pct : null } : null;
  C.rd = r; C.rdSig = C.sig; return r;
}
function gpoTarget() { return (typeof _scCrit !== 'undefined' && _scCrit && _scCrit.overall) || (typeof SC_NQAS_OVERALL !== 'undefined' ? SC_NQAS_OVERALL : 70); }
function gpoFname(c) { var f = (scMasterFacilities || {})[c] || {}; return f.name || c; }
function gpoNum(n) { try { return Number(n).toLocaleString('en-IN'); } catch (e) { return String(n); } }
// the level of the rows: districts (HealSol across districts) → blocks → Sub-Centres
function gpoLevel(codes) {
  var F = scMasterFacilities || {}, ds = {}, bs = {};
  codes.forEach(function (c) { var f = F[c] || {}; ds[f.district || '—'] = 1; bs[(f.district || '') + '|' + (f.block || '—')] = 1; });
  if (Object.keys(ds).length > 1) return { key: 'district', lab: gpT('District', 'ज़िला') };
  if (Object.keys(bs).length > 1) return { key: 'block', lab: gpT('Block', 'ब्लॉक') };
  return { key: '', lab: '' };
}
// week by week: open gaps at the end of each programme week, from the baseline and the dates of the fixes
function gpoWeeks(codes) {
  var W = {}, today = scTodayStr(), maxW = 1, F = scMasterFacilities || {};
  var wk = function (start, d) { if (!start || !d) return null; var a = new Date(start + 'T00:00:00Z'), b = new Date(String(d).slice(0, 10) + 'T00:00:00Z'); var n = Math.floor((b - a) / 864e5 / 7) + 1; return n < 1 ? 1 : n > 9 ? 9 : n; };
  var base = 0;
  codes.forEach(function (c) { var v = gpFac(c); if (!v) return; var st = (F[c] || {}).startDate || v.f.startDate; var now = wk(st, today) || 1; if (now > maxW) maxW = now;
    v.items.forEach(function (x) { if (x.cat === 'train' || !x.was) return; base++; if (x.open) return;
      var w = x.fixedAt ? wk(st, x.fixedAt) : x.endline ? 8 : now; w = Math.max(2, Math.min(w || now, now)); W[w] = (W[w] || 0) + 1; }); });
  var pts = [{ l: gpT('Baseline', 'बेसलाइन'), v: base }], left = base;
  for (var w = 2; w <= Math.max(2, maxW); w++) { left -= (W[w] || 0); pts.push({ l: 'W' + w, v: left }); }
  return pts;
}
function gpoLineSVG(pts) {
  var Wd = 440, Hd = 210, x0 = 48, x1 = 428, y0 = 20, y1 = 170, mx = Math.max.apply(null, pts.map(function (p) { return p.v; }).concat([1]));
  var step = Math.pow(10, Math.floor(Math.log10(mx))), top = Math.ceil(mx / step) * step; if (top / step > 5 && step > 1) { } var ys = [0, top / 3, top * 2 / 3, top].map(function (v) { return Math.round(v); });
  var X = function (i) { return pts.length > 1 ? x0 + (x1 - x0) * i / (pts.length - 1) : (x0 + x1) / 2; }, Y = function (v) { return y1 - (y1 - y0) * v / top; };
  var last = pts[pts.length - 1];
  return '<svg viewBox="0 0 ' + Wd + ' ' + Hd + '" role="img" aria-label="' + gpE(gpT('Open gaps fell from ', 'खुली कमियाँ ') + gpoNum(pts[0].v) + gpT(' at baseline to ', ' से घटकर ') + gpoNum(last.v) + gpT(' now', ' अब')) + '" class="gpo-svg">'
    + ys.map(function (v) { return '<line x1="' + x0 + '" y1="' + Y(v) + '" x2="' + x1 + '" y2="' + Y(v) + '" stroke="#EEF2F0"></line><text x="' + (x0 - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="10" fill="#55665F">' + gpoNum(v) + '</text>'; }).join('')
    + pts.map(function (p, i) { return '<text x="' + X(i) + '" y="192" text-anchor="middle" font-size="10" fill="#55665F">' + gpE(p.l) + '</text>'; }).join('')
    + '<polyline fill="none" stroke="#1E6B5E" stroke-width="3" stroke-linejoin="round" points="' + pts.map(function (p, i) { return X(i) + ',' + Y(p.v); }).join(' ') + '"></polyline>'
    + pts.map(function (p, i) { return '<circle cx="' + X(i) + '" cy="' + Y(p.v) + '" r="' + (i === 0 || i === pts.length - 1 ? 4 : 2.5) + '" fill="#1E6B5E"><title>' + gpE(p.l + ': ' + gpoNum(p.v)) + '</title></circle>'; }).join('')
    + '<text x="' + X(pts.length - 1) + '" y="' + (Y(last.v) - 10) + '" text-anchor="end" font-size="11" font-weight="600" fill="#10302B">' + gpE(gpoNum(last.v) + gpT(' now', ' अब')) + '</text></svg>';
}
function gpoHeat(v, mx) { if (!v) return ['#F4F7F6', '#55665F']; var r = mx ? v / mx : 0; return r > .75 ? ['#134E48', '#fff'] : r > .45 ? ['#4E9A89', '#fff'] : r > .2 ? ['#A9D3C9', '#10302B'] : ['#E6F2EF', '#10302B']; }
function gpoTypeBars(T, mx, note) {
  return GP_CATS.map(function (c) { var t = T[c[0]] || { open: 0, was: 0 };
    return '<button type="button" class="gpo-cb" onclick="_gp.tab=\'types\';_gp.cat=\'' + c[0] + '\';_gp.pg=1;gpRender()"><span class="n">' + gpE(gpT(c[1], c[2])) + '</span><span class="tr"><i style="width:' + Math.round(t.was * 100 / mx) + '%;background:' + c[4] + '"></i><i style="width:' + Math.round(t.open * 100 / mx) + '%;background:' + c[3] + '"></i></span><span class="v"><b>' + gpoNum(t.open) + '</b> · ' + gpE(gpT('was ', 'था ') + gpoNum(t.was)) + '</span></button>'; }).join('') + (note ? '<span class="gp-sm">' + gpE(note) + '</span>' : '');
}

function gpOverHTML() {
  var dpt = gpFt0() !== 'sc';   // 21 Dec 2026: UPHC / PHC / CHC — by department (Z1, Z2)
  if (_gpo.fac) return dpt && typeof gpdFacHTML === 'function' ? gpdFacHTML(_gpo.fac) : gpoFacHTML(_gpo.fac);
  var D = gpData(), codes = D.codes, T = D.T, can = gpCanDecide(), tgt = gpoTarget();
  if (!codes.length) return '<div class="nfo-empty sm">' + gpE(dpt ? gpT('No ' + gpFtLab(2) + ' yet.', 'अभी कोई ' + gpFtLab(2) + ' नहीं।') : gpT('No Sub-Centres yet.', 'अभी कोई उप-केंद्र नहीं।')) + '</div>';
  var open = 0, was = 0; Object.keys(T).forEach(function (k) { open += T[k].open; was += T[k].was; });
  var ready = codes.filter(function (c) { var r = gpoReady(c); return r && r.pct >= tgt; }).length;
  var need = D.groups.filter(function (g) { return g.needs; }).length, late = 0;
  codes.forEach(function (c) { var X = _gp.dec[c] || {}; Object.keys(X).forEach(function (k) { if (X[k] && X[k].st !== 'closed' && gpLate(X[k])) late++; }); });
  var closed = was ? Math.max(0, Math.round((was - open) * 100 / was)) : 0, F = scMasterFacilities || {}, f0 = F[codes[0]] || {};
  var crumb = [f0.state || '', _gp.blk ? (f0.district || '') : (gpoLevel(codes).key === 'district' ? gpT('All districts', 'सभी ज़िले') : (f0.district || ''))];
  if (gpoLevel(codes).key !== 'district') crumb.push(_gp.blk || (gpBlocks(codes).length > 1 ? gpT('All blocks', 'सभी ब्लॉक') : (f0.block || '')));
  var h = '<nav class="gpo-crumb" aria-label="Level">' + crumb.filter(Boolean).map(function (x, i, a) { return i === a.length - 1 ? '<b>' + gpE(x) + '</b>' : gpE(x) + ' <span aria-hidden="true">›</span> '; }).join('') + '</nav>';
  h += '<div class="gpo-kpi">'
    + '<div class="gpo-k"><small>' + gpE(gpT('Open gaps', 'खुली कमियाँ')) + '</small><b>' + gpoNum(open) + '</b><span>' + gpE(gpT('was ', 'बेसलाइन ') + gpoNum(was) + gpT(' at baseline · ', ' · ')) + '<em class="g">' + closed + gpE(gpT('% closed', '% बंद')) + '</em></span></div>'
    + '<div class="gpo-k"><small>' + gpE(gpT('At ' + tgt + '% or more', tgt + '% या अधिक')) + '</small><b>' + ready + ' <i>' + gpE(gpT('of ', '/ ') + codes.length) + '</i></b><span>' + gpE(gpT('NQAS-ready on the checklist', 'चेकलिस्ट पर NQAS-तैयार')) + '</span></div>'
    + '<div class="gpo-k"><small>' + gpE(gpT('Need a decision', 'निर्णय बाकी')) + '</small><b class="' + (need ? 'r' : '') + '">' + need + '</b><span>' + gpE(gpT('items for the Block / District', 'ब्लॉक / ज़िले के लिए')) + '</span></div>'
    + '<div class="gpo-k"><small>' + gpE(gpT('Supply late', 'आपूर्ति देर से')) + '</small><b class="' + (late ? 'r' : '') + '">' + late + '</b><span>' + gpE(gpT('past the date given', 'दी गई तारीख़ निकल गई')) + '</span></div></div>';
  var mx = 1; GP_CATS.forEach(function (c) { var t = T[c[0]] || {}; mx = Math.max(mx, t.was || 0, t.open || 0); });
  h += '<div class="gpo-two"><div class="gpo-card"><div class="gpo-h"><b>' + gpE(gpT('Gaps by type', 'प्रकार अनुसार कमियाँ')) + '</b><span>' + gpE(gpT('baseline (light) → now (dark)', 'बेसलाइन (हल्का) → अब (गहरा)')) + '</span></div>'
    + gpoTypeBars(T, mx, gpT('Tap a type → its items and facilities.', 'प्रकार दबाएँ → उसकी चीज़ें और केंद्र।')) + '</div>'
    + '<div class="gpo-card"><div class="gpo-h"><b>' + gpE(gpT('How fast gaps close', 'कमियाँ कितनी जल्दी बंद हो रही हैं')) + '</b><span>' + gpE(gpT('open gaps, week by week', 'खुली कमियाँ, सप्ताह अनुसार')) + '</span></div>'
    + gpoLineSVG(gpoWeeks(codes)) + '<span class="gp-sm">' + gpE(gpT('Built from the dates of the fixes. A flat week shows where the teams stalled.', 'सुधार की तारीख़ों से। सपाट सप्ताह = जहाँ टीम रुकी।')) + '</span></div></div>';
  if (dpt && typeof gpdDeptBarsHTML === 'function') h += gpdDeptBarsHTML(D);
  if (appMode === 'sc-admin' && typeof hlAreaHTML === 'function') h += hlAreaHTML(D);   // 11 Dec 2026: HealSol · where the gaps are, by state / district / block
  // most common gaps
  var CO = {}; GP_CATS.forEach(function (c, i) { CO[c[0]] = i; });
  var G = D.groups.filter(function (g) { return (!dpt || !_gp.dpt || g.dept === _gp.dpt) && (_gpo.com === 'all' || (_gpo.com === 'A' ? (GP_UP[g.cat] || g.route === 'A') && g.cat !== 'know' : (g.cat === 'know' || g.route === 'L'))); })
    .sort(function (a, b) { return (Object.keys(b.facs).length - Object.keys(a.facs).length) || (CO[a.cat] - CO[b.cat]) || (b.needs - a.needs) || String(a.t).localeCompare(String(b.t)); });
  var nShow = _gpo.comN || 10;
  h += '<div class="gpo-card"><div class="gpo-h"><b>' + gpE(gpT('Most common gaps', 'सबसे आम कमियाँ')) + '</b><span>' + gpE(dpt ? gpT('share of ' + gpFtLab(2) + ' where it is still open · decide once for all of them', 'कितने केंद्रों में अभी खुली · सबके लिए एक बार निर्णय') : gpT('share of Sub-Centres where the line is still open · decide once for all of them', 'कितने उप-केंद्रों में अभी खुली · सबके लिए एक बार निर्णय')) + '</span><span class="sp"></span>' + (dpt && typeof gpdDeptSelectHTML === 'function' ? gpdDeptSelectHTML() : '')
    + [['all', gpT('All types', 'सभी प्रकार')], ['A', gpT('Need the Block / District', 'ब्लॉक / ज़िले से')], ['L', gpT('Training', 'प्रशिक्षण')]].map(function (s) { return '<button type="button" class="gpo-seg' + (_gpo.com === s[0] ? ' on' : '') + '" onclick="_gpo.com=\'' + s[0] + '\';_gpo.comN=10;gpRender()">' + gpE(s[1]) + '</button>'; }).join('') + '</div>';
  h += G.length ? '<div class="gpo-com' + (dpt ? ' gpd' : '') + '"><div class="gpo-cr hd"><span class="gp-sm">' + gpE(gpT('Item', 'चीज़')) + '</span>' + (dpt ? '<span class="gp-sm">' + gpE(gpT('Department', 'विभाग')) + '</span>' : '') + '<span class="gp-sm">' + gpE(gpT('Type', 'प्रकार')) + '</span><span class="gp-sm">' + gpE(dpt ? gpFtLab(2) : gpT('Sub-Centres', 'उप-केंद्र')) + '</span><span></span></div>'
    + G.slice(0, nShow).map(function (g) { var c = gpCat(g.cat), n = Object.keys(g.facs).length, p = Math.round(n * 100 / codes.length), dd = Object.keys(g.dec).map(function (k) { return g.dec[k]; }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); })[0];
      var act = can && g.needs ? '<button type="button" class="gp-btn' + (g.cat === 'know' || g.route === 'L' ? ' o' : '') + '" onclick="gpDecide(\'' + gpJ(g.gkey) + '\')">' + gpE(g.cat === 'know' || g.route === 'L' ? gpT('Plan training', 'प्रशिक्षण तय करें') : gpT('Decide for ', 'निर्णय: ') + (g.nodec || n)) + '</button>'
        : dd ? '<span class="gpo-chip ' + (gpLate(dd) ? 'r' : 'g') + '">' + gpE(gpDecTxt(dd).split(' · ')[0]) + '</span>' : g.needs ? '<span class="gpo-chip r">' + gpE(gpT('No decision yet', 'अभी निर्णय नहीं')) + '</span>' : '<span class="gp-sm">' + gpE(gpT('Facility fixes', 'केंद्र सुधारेगा')) + '</span>';
      return '<div class="gpo-cr"><span class="it"><b>' + gpE(g.t) + '</b><span class="gp-sm"> · ' + gpE(g.cp.id + (g.q && (g.j < 0 || g.dept) ? ' · ' + g.q.slice(0, 80) : '')) + '</span></span>' + (dpt ? '<span class="gpd-dn">' + gpE(g.deptName || g.dept || '') + '</span>' : '') + '<span><span class="gpo-chip" style="background:' + c[4] + ';color:' + c[3] + '">' + gpE(gpT(c[1], c[2]).split(' ')[0]) + '</span></span><span class="sh">' + gpE(n + gpT(' of ', ' / ') + codes.length + ' · ' + p + '%') + '<span class="gp-bar"><i style="width:' + p + '%;background:' + c[3] + '"></i></span></span><span class="gpo-r">' + (appMode === 'sc-admin' && typeof hlWithHTML === 'function' ? hlWithHTML(g, act) : act) + '</span></div>'; }).join('') + '</div>'
      + (G.length > nShow ? '<button type="button" class="gp-lnk" onclick="_gpo.comN=' + (nShow + 10) + ';gpRender()">' + gpE(gpT('Show 10 more', '10 और')) + ' ›</button>' : '')
    : '<div class="nfo-empty sm">' + gpE(gpT('Nothing open.', 'कुछ खुला नहीं।')) + '</div>';
  h += '</div>';
  // where the gaps are
  h += dpt && typeof gpdHeatHTML === 'function' ? gpdHeatHTML(codes) : gpoHeatHTML(codes);
  return h;
}
function gpoFacTypes(code) { var v = gpFac(code), o = {}, w = {}; GP_CATS.forEach(function (c) { o[c[0]] = 0; w[c[0]] = 0; }); if (v) v.items.forEach(function (x) { if (x.cat === 'train' || !(x.cat in o)) return; if (x.open) o[x.cat]++; if (x.was) w[x.cat]++; }); return { open: o, was: w }; }
function gpoHeatHTML(codes) {
  var F = scMasterFacilities || {}, lv = gpoLevel(codes), rows = [], per = {};
var wasP = {}; codes.forEach(function (c) { var t = gpoFacTypes(c); per[c] = t.open; wasP[c] = t.was; });
  var mx = {}; GP_CATS.forEach(function (k) { mx[k[0]] = 1; codes.forEach(function (c) { mx[k[0]] = Math.max(mx[k[0]], per[c][k[0]], wasP[c][k[0]]); }); });   // darker = more of that type still open, against the most anyone had
  var facRow = function (c, ind) { var r = gpoReady(c), tot = GP_CATS.reduce(function (n, k) { return n + per[c][k[0]]; }, 0);
    return { k: c, tot: tot, html: '<tr class="gpo-fr"><th scope="row" class="l"' + (ind ? ' style="padding-left:20px"' : '') + '><button type="button" class="gpo-fl" onclick="gpoOpenFac(\'' + gpJ(c) + '\')">' + gpE(gpoFname(c)) + '</button></th>'
      + GP_CATS.map(function (k) { var v = per[c][k[0]], col = gpoHeat(v, mx[k[0]]); return '<td style="background:' + col[0] + ';color:' + col[1] + '">' + v + '</td>'; }).join('') + '<td class="rd">' + (r ? r.pct + '%' : '—') + '</td></tr>'
      + '<tr class="gpo-strip"><td colspan="10"><button type="button" onclick="gpoOpenFac(\'' + gpJ(c) + '\')"><span><b>' + gpE(gpoFname(c)) + '</b><em>' + (r ? r.pct + '%' : '') + '</em></span><span class="st" aria-hidden="true">' + GP_CATS.map(function (k) { return '<i style="background:' + gpoHeat(per[c][k[0]], mx[k[0]])[0] + '"></i>'; }).join('') + '</span></button></td></tr>' }; };
  var body = '';
  if (!lv.key) body = codes.map(function (c) { return facRow(c, false); }).sort(function (a, b) { return b.tot - a.tot; }).map(function (r) { return r.html; }).join('');
  else {
    var grp = {}; codes.forEach(function (c) { var k = (F[c] || {})[lv.key] || '—'; (grp[k] = grp[k] || []).push(c); });
    var gm = {}; GP_CATS.forEach(function (k) { gm[k[0]] = 0.1; });
    var gAvg = Object.keys(grp).map(function (g) { var L = grp[g], a = {}, tot = 0, rs = L.map(gpoReady).filter(Boolean);
      GP_CATS.forEach(function (k) { a[k[0]] = L.reduce(function (n, c) { return n + per[c][k[0]]; }, 0) / L.length; tot += a[k[0]]; gm[k[0]] = Math.max(gm[k[0]], a[k[0]], L.reduce(function (n, c) { return n + wasP[c][k[0]]; }, 0) / L.length); });
      return { g: g, L: L, a: a, tot: tot, rd: rs.length ? Math.round(rs.reduce(function (n, r) { return n + r.pct; }, 0) / rs.length) : null }; }).sort(function (x, y) { return y.tot - x.tot; });
    body = gAvg.map(function (G) { var op = !!_gpo.open[G.g], fmt = function (v) { return v >= 10 ? String(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1); };
      return '<tr class="gpo-gr"><th scope="row" class="l"><button type="button" class="gpo-fl" aria-expanded="' + op + '" onclick="_gpo.open[\'' + gpJ(G.g) + '\']=!_gpo.open[\'' + gpJ(G.g) + '\'];gpRender()"><b>' + (op ? '▾ ' : '▸ ') + gpE(G.g) + '</b> <span class="gp-sm">' + G.L.length + gpE(G.L.length === 1 ? gpT(' Sub-Centre', ' उप-केंद्र') : gpT(' Sub-Centres', ' उप-केंद्र')) + '</span></button></th>'
        + GP_CATS.map(function (k) { var v = G.a[k[0]], col = gpoHeat(v, gm[k[0]]); return '<td style="background:' + col[0] + ';color:' + col[1] + '">' + fmt(v) + '</td>'; }).join('') + '<td class="rd">' + (G.rd != null ? G.rd + '%' : '—') + '</td></tr>'
        + (op ? G.L.map(function (c) { return facRow(c, true); }).sort(function (a, b) { return b.tot - a.tot; }).map(function (r) { return r.html; }).join('') : ''); }).join('');
  }
  return '<div class="gpo-card"><div class="gpo-h"><b>' + gpE(gpT('Where the gaps are', 'कमियाँ कहाँ हैं')) + '</b><span>' + gpE(gpT('open gaps per Sub-Centre, by type · darker = more · worst first', 'हर उप-केंद्र में खुली कमियाँ · गहरा = ज़्यादा · सबसे ख़राब पहले')) + '</span><span class="sp"></span><span class="gpo-leg" aria-hidden="true">' + gpE(gpT('fewer', 'कम')) + ' <i style="background:#E6F2EF"></i><i style="background:#A9D3C9"></i><i style="background:#4E9A89"></i><i style="background:#134E48"></i> ' + gpE(gpT('more', 'ज़्यादा')) + '</span></div>'
    + '<div class="gpo-hw"><table class="gpo-hm"><thead><tr><th scope="col" class="l">' + gpE(lv.key ? lv.lab + ' · ' + gpT('Sub-Centre', 'उप-केंद्र') : gpT('Sub-Centre', 'उप-केंद्र')) + '</th>' + GP_CATS.map(function (c) { return '<th scope="col">' + gpE(gpT(c[1], c[2]).split(' ')[0].replace(/^Infrastructure$/, 'Infra.').replace(/^Diagnostics$/, 'Diagn.').replace(/^Equipment$/, 'Equip.').replace(/^Knowledge$/, 'Knowl.')) + '</th>'; }).join('') + '<th scope="col">' + gpE(gpT('Readiness', 'तैयारी')) + '</th></tr></thead><tbody>' + body + '</tbody></table></div>'
    + '<span class="gp-sm">' + gpE(lv.key ? gpT(lv.lab + ' rows show the average per Sub-Centre. Tap a ' + lv.lab.toLowerCase() + ' → its Sub-Centres; tap a Sub-Centre → its own gap page.', 'पंक्तियाँ प्रति उप-केंद्र औसत दिखाती हैं। दबाएँ → उप-केंद्र; उप-केंद्र दबाएँ → उसका पेज।') : gpT('Tap a Sub-Centre → its own gap page.', 'उप-केंद्र दबाएँ → उसका कमियों का पेज।')) + '</span></div>';
}
function gpoOpenFac(code) { _gpo.fac = code; _gpo.fseg = 'need'; _gpo.fpg = 1; _gp.tab = 'over'; gpRender(); try { var b = document.getElementById('gp-view'); if (b) b.scrollIntoView({ block: 'start' }); } catch (e) {} }
function gpoBack() { _gpo.fac = ''; gpRender(); }

// ── one Sub-Centre (V2) ──
function gpoFacHTML(code) {
  var v = gpFac(code), F = scMasterFacilities || {}, f = F[code] || {}, can = gpCanDecide(); if (!v) { _gpo.fac = ''; return gpOverHTML(); }
  var r = gpoReady(code), tgt = gpoTarget(), ty = gpoFacTypes(code), staff = f.staff || {}, today = scTodayStr();
  var open = 0, was = 0; GP_CATS.forEach(function (c) { open += ty.open[c[0]]; was += ty.was[c[0]]; });
  var day = null; try { if (f.startDate) day = Math.floor((new Date(today + 'T00:00:00Z') - new Date(f.startDate + 'T00:00:00Z')) / 864e5) + 1; } catch (e) {}
  var nStaff = Object.keys(staff).filter(function (m) { return !(staff[m] || {}).disabled; }).length;
  var X = _gp.dec[code] || {}, wk = gpAddDays(today, -7), self7 = Object.keys(X).filter(function (k) { return X[k] && X[k].kind === 'self' && String(X[k].at).slice(0, 10) >= wk; }).length;
  var needL = v.items.filter(function (x) { if (!x.open || x.cat === 'train') return false; var d = gpDecOf(code, x.gkey); return (GP_UP[x.cat] || x.route === 'A' || x.route === 'L') && !d; });
  var nm = function (m) { var s = staff[m] || {}; return String(s.name || s.role || gpT('Staff', 'स्टाफ़')).split(' ')[0] + (s.role ? ' (' + s.role + ')' : ''); };
  var h = '<nav class="gpo-crumb" aria-label="Level"><button type="button" class="gpo-cl" onclick="gpoBack()">‹ ' + gpE(f.district || gpT('All', 'सभी')) + '</button>' + (f.block ? ' <span aria-hidden="true">›</span> <button type="button" class="gpo-cl" onclick="_gp.blk=\'' + gpJ(f.block) + '\';gpoBack()">' + gpE(f.block) + '</button>' : '') + ' <span aria-hidden="true">›</span> <b>' + gpE(f.name || code) + '</b></nav>';
  h += '<div class="gpo-fh"><div><h2>' + gpE(f.name || code) + '</h2><span class="gp-sm">' + gpE([f.block ? f.block + gpT(' block', ' ब्लॉक') : '', day ? gpT('Day ', 'दिन ') + Math.min(day, 60) + gpT(' of 60', ' / 60') : '', f.choName ? 'CHO ' + f.choName : '', nStaff + gpT(' staff', ' स्टाफ़')].filter(Boolean).join(' · ')) + '</span></div><span class="sp"></span>'
    + '<button type="button" class="gp-btn o" onclick="gpoReport(\'' + gpJ(code) + '\')">' + gpE(gpT('Facility report (PDF)', 'केंद्र रिपोर्ट (PDF)')) + '</button><button type="button" class="gp-btn o" onclick="_gp.fFac=\'' + gpJ(code) + '\';gpXlsx(this)">' + gpE(gpT('Excel', 'एक्सेल')) + '</button></div>';
  h += '<div class="gpo-kpi">'
    + '<div class="gpo-k"><small>' + gpE(gpT('Readiness', 'तैयारी')) + '</small><b>' + (r ? r.pct + '%' : '—') + '</b><span>' + (r && r.base != null ? '<em class="' + (r.pct >= r.base ? 'g' : 'r') + '">' + (r.pct >= r.base ? '+' : '') + (r.pct - r.base) + '</em>' + gpE(gpT(' since baseline · ', ' बेसलाइन से · ')) : '') + gpE(gpT('NQAS needs ' + tgt + '%', 'NQAS को ' + tgt + '% चाहिए')) + '</span></div>'
    + '<div class="gpo-k"><small>' + gpE(gpT('Open gaps', 'खुली कमियाँ')) + '</small><b>' + gpoNum(open) + '</b><span>' + gpE(gpT('was ', 'था ') + gpoNum(was) + ' · ') + '<em class="g">' + gpE(Math.max(0, was - open) + gpT(' closed', ' बंद')) + '</em></span></div>'
    + '<div class="gpo-k"><small>' + gpE(gpT('Need you', 'आपकी ज़रूरत')) + '</small><b class="' + (needL.length ? 'r' : '') + '">' + needL.length + '</b><span>' + gpE(gpT('Block / District items, no decision yet', 'ब्लॉक / ज़िला चीज़ें, अभी निर्णय नहीं')) + '</span></div>'
    + '<div class="gpo-k"><small>' + gpE(gpT('Fixed by the facility', 'केंद्र ने ख़ुद सुधारा')) + '</small><b>' + self7 + '</b><span>' + gpE(gpT('arranged, learned or attended · last 7 days', 'व्यवस्था, सीखा या प्रशिक्षण · पिछले 7 दिन')) + '</span></div></div>';
  // by type against the block average
  var peers = gpCodes().filter(function (c) { return (F[c] || {}).block === f.block; }), avg = {}, mx = 1;
  GP_CATS.forEach(function (k) { var s = 0; peers.forEach(function (c) { s += gpoFacTypes(c).open[k[0]]; }); avg[k[0]] = peers.length ? s / peers.length : 0; mx = Math.max(mx, ty.open[k[0]], avg[k[0]]); });
  h += '<div class="gpo-two eq"><div class="gpo-card"><div class="gpo-h"><b>' + gpE(gpT('By type, compared with the block', 'प्रकार अनुसार, ब्लॉक से तुलना')) + '</b><span>' + gpE(gpT('bar = this Sub-Centre now · black mark = ', 'पट्टी = यह उप-केंद्र · काला निशान = ') + (f.block || gpT('block', 'ब्लॉक')) + gpT(' average', ' औसत')) + '</span></div>'
    + '<div class="gpo-cmp hd"><span></span><span></span><span class="gp-sm">' + gpE(gpT('Now', 'अब')) + '</span><span class="gp-sm">' + gpE(gpT('Baseline', 'बेसलाइन')) + '</span></div>'
    + GP_CATS.map(function (c) { var o = ty.open[c[0]]; return '<div class="gpo-cmp"><span>' + gpE(gpT(c[1], c[2])) + '</span><span class="tr"><i style="width:' + Math.round(o * 100 / mx) + '%;background:' + c[3] + '"></i><b class="tk" style="left:' + Math.min(99, Math.round(avg[c[0]] * 100 / mx)) + '%" title="' + gpE(gpT('Block average ', 'ब्लॉक औसत ') + Math.round(avg[c[0]])) + '"></b></span><span><b>' + o + '</b></span><span>' + ty.was[c[0]] + '</span></div>'; }).join('') + '</div>';
  // who has the open lines
  var per = {}, done = {}; v.items.forEach(function (x) { if (x.cat === 'train') return; (x.owners || []).forEach(function (m) { if (x.open) per[m] = (per[m] || 0) + 1; else if (x.was) done[m] = (done[m] || 0) + 1; }); });
  var tr = {}; try { gpTrainRows([code]).forEach(function (row) { (row.all || []).forEach(function (p) { var t = tr[p.mob] || (tr[p.mob] = { y: 0, n: 0 }); if (p.st === 'y') t.y++; else if (p.st === 'n') t.n++; }); }); } catch (e) {}
  var ms = Object.keys(staff).filter(function (m) { return !(staff[m] || {}).disabled && (per[m] || done[m] || tr[m]); }).sort(function (a, b) { return (per[b] || 0) - (per[a] || 0); });
  h += '<div class="gpo-card"><div class="gpo-h"><b>' + gpE(gpT('Who has the open gaps', 'खुली कमियाँ किसके पास')) + '</b></div><div class="gp-tw"><table class="gp-t"><thead><tr><th scope="col">' + gpE(gpT('Staff', 'स्टाफ़')) + '</th><th scope="col">' + gpE(gpT('Open lines', 'खुली पंक्तियाँ')) + '</th><th scope="col">' + gpE(gpT('Trainings', 'प्रशिक्षण')) + '</th></tr></thead><tbody>'
    + ms.map(function (m) { var s = staff[m] || {}, t = tr[m]; return '<tr><td><b>' + gpE(s.name || s.role || gpT('Staff', 'स्टाफ़')) + '</b><small class="gp-sm">' + gpE(s.role || '') + '</small></td><td><b>' + (per[m] || 0) + '</b><small class="gp-sm">' + gpE((done[m] || 0) + gpT(' closed', ' बंद')) + '</small></td><td>' + (t && t.y + t.n ? t.y + gpT(' of ', ' / ') + (t.y + t.n) : '—') + '</td></tr>'; }).join('')
    + '</tbody></table></div><span class="gp-sm">' + gpE(gpT('Names only · no phone numbers on this screen.', 'केवल नाम · इस स्क्रीन पर फ़ोन नंबर नहीं।')) + '</span></div></div>';
  // the gap list
  var seg = _gpo.fseg, L = v.items.filter(function (x) { return x.open && x.cat !== 'train'; });
  var cnt = {}; L.forEach(function (x) { cnt[x.cat] = (cnt[x.cat] || 0) + 1; });
  var list = seg === 'need' ? needL : seg === 'all' ? L : L.filter(function (x) { return x.cat === seg; });
  var RT = { A: gpT('Block / District', 'ब्लॉक / ज़िला'), L: gpT('Training', 'प्रशिक्षण'), R: gpT('Facility · record', 'केंद्र · रिकॉर्ड'), P: gpT('Facility · practise', 'केंद्र · अभ्यास') };
  var n = Math.min(list.length, 15 * _gpo.fpg);
  h += '<div class="gpo-card"><div class="gpo-h"><b>' + gpE(gpT('Open gaps at this Sub-Centre · ', 'इस उप-केंद्र की खुली कमियाँ · ') + L.length) + '</b><span class="sp"></span>'
    + '<button type="button" class="gpo-seg' + (seg === 'need' ? ' on' : '') + '" onclick="_gpo.fseg=\'need\';_gpo.fpg=1;gpRender()">' + gpE(gpT('Need you · ', 'आपकी ज़रूरत · ') + needL.length) + '</button>'
    + '<button type="button" class="gpo-seg' + (seg === 'all' ? ' on' : '') + '" onclick="_gpo.fseg=\'all\';_gpo.fpg=1;gpRender()">' + gpE(gpT('All types', 'सभी प्रकार')) + '</button>'
    + GP_CATS.filter(function (c) { return cnt[c[0]]; }).map(function (c) { return '<button type="button" class="gpo-seg' + (seg === c[0] ? ' on' : '') + '" onclick="_gpo.fseg=\'' + c[0] + '\';_gpo.fpg=1;gpRender()">' + gpE(gpT(c[1], c[2]).split(' ')[0] + ' ' + cnt[c[0]]) + '</button>'; }).join('') + '</div>';
  h += list.length ? '<div class="gp-tw"><table class="gp-t"><thead><tr><th scope="col">' + gpE(gpT('Gap', 'कमी')) + '</th><th scope="col">' + gpE(gpT('Type', 'प्रकार')) + '</th><th scope="col">' + gpE(gpT('Who answers it', 'कौन उत्तर देता है')) + '</th><th scope="col">' + gpE(gpT('Who acts', 'कौन करेगा')) + '</th><th scope="col">' + gpE(gpT('Status', 'स्थिति')) + '</th><th scope="col"><span class="gpo-vh">' + gpE(gpT('Action', 'कार्य')) + '</span></th></tr></thead><tbody>'
      + list.slice(0, n).map(function (x) { var c = gpCat(x.cat), d = gpDecOf(code, x.gkey), up = GP_UP[x.cat] || x.route === 'A' || x.route === 'L';
        var st = d ? '<span class="gpo-chip ' + (gpLate(d) ? 'r' : 'g') + '">' + gpE(d.kind === 'self' ? gpSelfTxt(d) : gpDecTxt(d).split(' · ')[0]) + (gpStTxt(d) ? ' · ' + gpE(gpStTxt(d)) : '') + '</span>' : up ? '<span class="gpo-chip r">' + gpE(gpT('No decision yet', 'अभी निर्णय नहीं')) + '</span>' : '<span class="gp-sm">' + gpE(gpT('Facility fixes it', 'केंद्र सुधारेगा')) + '</span>';
        return '<tr><td><b>' + gpE(x.t) + '</b><small class="gp-sm">' + gpE(x.cp.id + (x.why ? ' · ' + x.why : x.j < 0 && x.q ? ' · ' + x.q.slice(0, 80) : '')) + '</small></td><td><span class="gpo-chip" style="background:' + c[4] + ';color:' + c[3] + '">' + gpE(gpT(c[1], c[2]).split(' ')[0]) + '</span></td><td>' + gpE((x.owners || []).map(nm).join(', ') || '—') + '</td><td>' + gpE(RT[x.route] || '') + '</td><td>' + st + '</td><td class="gp-r">' + (can && up && !d ? '<button type="button" class="gp-btn" onclick="gpDecide(\'' + gpJ(x.gkey) + '\',\'' + gpJ(code) + '\')">' + gpE(x.cat === 'know' || x.route === 'L' ? gpT('Plan training', 'प्रशिक्षण तय करें') : gpT('Decide', 'निर्णय लें')) + '</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
      + '<div class="gp-more"><small class="gp-sm">' + gpE(gpT('Showing ', 'दिख रहे ') + n + gpT(' of ', ' / ') + list.length) + '</small>' + (n < list.length ? '<button type="button" class="gp-btn o" onclick="_gpo.fpg++;gpRender()">' + gpE(gpT('Show 15 more', '15 और दिखाएँ')) + '</button>' : '') + '</div>'
    : '<div class="nfo-empty sm">' + gpE(seg === 'need' ? gpT('Nothing waits for the Block / District here.', 'यहाँ ब्लॉक / ज़िले के लिए कुछ बाकी नहीं।') : gpT('Nothing open.', 'कुछ खुला नहीं।')) + '</div>';
  h += '<span class="gp-sm">' + gpE(gpT('"Need you" = what the Block / District has to arrange, with no decision yet. Facility fixes are followed by their Supervisor and Champion.', '"आपकी ज़रूरत" = जो ब्लॉक / ज़िले को करना है और निर्णय अभी नहीं हुआ।')) + '</span></div>';
  return h;
}
function gpAddDays(d, n) { try { var x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); } catch (e) { return d; } }
function gpoReport(code) { try { nfRptOpen(nfFacilityReportHTML(code, false)); } catch (e) { showToast(gpT('Could not open the report.', 'रिपोर्ट नहीं खुली।'), 'err'); } }
