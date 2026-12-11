// ══════════════════════════════════════════════════════════════
// STATE ADMIN (11 Dec 2026, design W1 · W2 · W3, approved)
//  A State Admin is a District-Admin-type login (sc_district_admins/{id}) with scope 'state': every facility of the state,
//  including ones enrolled later (the server adds them, functions/core.js addToAutoDistrictAdmins). HealSol creates it
//  switched off ("until the state joins") and switches it on from Settings → People → District & State Admins.
//  While it is on, sc_state_on/{state} = true: a District's "Send up" then goes to the State (Gaps & decisions), else to HealSol.
//  The State Admin sees what a District Admin sees, one level up: Facilities, Programme, Reports, Gaps & decisions,
//  plus a Districts table on the Overview and the State summary report (one row per district).
// ══════════════════════════════════════════════════════════════
function stSlug(x) { return String(x || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
function stIsState() { try { return scIsDistrict() && _scSup && _scSup.scope === 'state'; } catch (e) { return false; } }

// ── HealSol: the list row of a State Admin (W1) ──
function stRowHTML(id, d, facs) {
  var I = scJs(id), off = !!d.disabled;
  return '<div class="scx-sup-row st-row"' + (off ? ' style="background:#FFFBF3;"' : '') + '><div class="scx-av">' + scEsc(String(d.name || id).charAt(0).toUpperCase()) + '</div>'
    + '<div style="flex:1;min-width:180px;"><div style="font-size:12px;font-weight:800;color:var(--t1);">' + scEsc(d.name || id) + ' <span class="scx-chip pkg">State</span></div>'
    + '<div style="font-size:10px;color:var(--t3);font-weight:700;">ID: ' + scEsc(id) + ' · all facilities in ' + scEsc(d.state || 'the state') + ', including new ones · ' + facs.length + ' now</div></div>'
    + (off ? '<span class="st-off">Off · switch on when the state joins</span>' : '<span class="st-on">On</span>')
    + '<button class="scx-btn sm' + (off ? '' : ' ghost') + '" style="flex:0 0 auto;" onclick="scToggleDistrict(\'' + I + '\')">' + (off ? 'Switch on' : 'Switch off') + '</button>'
    + '<button class="scx-btn sm ghost" style="flex:0 0 auto;" onclick="scEditDistrict(\'' + I + '\')"><i class="ti ti-pencil"></i> Edit</button>'
    + '<button class="scx-btn sm danger" style="flex:0 0 auto;" aria-label="Remove" onclick="scRemoveDistrict(\'' + I + '\')"><i class="ti ti-trash"></i></button></div>';
}
// every facility of a state (enrolled, not moved)
async function stStateCodes(state) {   // read fresh: the HealSol screens do not keep every facility loaded
  var F = {}; try { F = (await fbGet('sc_facilities')) || {}; } catch (e) { F = (typeof scMasterFacilities !== 'undefined' && scMasterFacilities) || {}; }
  return Object.keys(F).filter(function (c) { var f = F[c]; return f && !f.migratedTo && stSlug(f.state) === stSlug(state); });
}
// sc_state_on/{state}: true while any State Admin of that state is switched on
async function stSyncOn(state) {
  if (!state) return; var D = _scDistricts || {}, on = Object.keys(D).some(function (k) { var d = D[k] || {}; return d.scope === 'state' && !d.disabled && stSlug(d.state) === stSlug(state); });
  try { await db.ref('sc_state_on/' + stSlug(state)).set(on ? true : null); } catch (e) { console.warn('[state] on', e); }
}

// ── HealSol: add or edit a State Admin (W1) ──
async function scEditState(id) {
  if (appMode !== 'sc-admin') return; var d = id ? (_scDistricts[id] || {}) : null;
  var v = await scDialog({ title: d ? 'Edit State Admin' : 'Add State Admin', icon: '🗺️', wide: true, okLabel: d ? 'Save' : 'Create State Admin',
    message: d ? null : 'A State Admin sees every facility of the state, district by district, including facilities enrolled later: Facilities, Programme, Reports and Gaps & decisions. They cannot verify or change facility work.',
    fields: [
      d ? { key: '_id', label: 'State Admin ID', type: 'info', value: id } : { key: 'id', label: 'Login ID', required: true, placeholder: 'e.g. up-state' },
      { key: 'name', label: 'Full name and designation', required: true, value: d ? d.name : '', placeholder: 'e.g. State Quality Cell, Uttar Pradesh' },
      { key: 'state', label: 'State', type: 'select', required: true, value: (d && d.state) || 'Uttar Pradesh', options: hsxStates().map(function (s) { return { value: s, label: s }; }) },
      { key: 'off', label: '', type: 'checklist', value: (d ? d.disabled : true) ? ['off'] : [], options: [{ value: 'off', label: 'Keep it switched off until the state joins — the login is ready but cannot be used; "Send up" from the districts stays with HealSol' }] }
    ],
    validate: function (x) {
      if (!d) { var k = scSupKey(x.id); if (!k) return 'Enter a valid ID (letters, numbers, - and _).'; if (_scDistricts[k]) return 'That ID already exists.'; }
      if (!x.state) return 'Choose the state.';
      return null;
    } });
  if (!v) return;
  var key = d ? id : scSupKey(v.id), fmap = {}; (await stStateCodes(v.state)).forEach(function (c) { fmap[c] = true; });
  var was = d ? d.state : '', off = (v.off || []).length > 0;
  var rec = Object.assign({}, d || { createdAt: scNowIso(), createdBy: 'HealSol Admin' }, { name: v.name.trim(), scope: 'state', state: v.state, district: null, auto: true, facilities: fmap, disabled: off, updatedAt: scNowIso() });
  if (!await fbSet('sc_district_admins/' + key, scClean(rec))) { showToast('Could not save — check connection.', 'err'); return; }
  _scDistricts[key] = scClean(rec); await stSyncOn(v.state); if (was && stSlug(was) !== stSlug(v.state)) await stSyncOn(was);
  scRenderDistrictAdmin();
  showToast(d ? 'State Admin updated.' : 'State Admin "' + key + '" created' + (off ? ' — switched off until the state joins.' : '.'), 'ok');
  // the sign-in is made by the server, as for District Admins: a one-time password, shown once (it works only once the login is switched on)
  if (!d) { try { var p = await nfCall('provisionAccount', { kind: 'district', key: key }); nfShowTempPassword(rec.name, p.identifier, p.tempPassword, 'State Admin login created' + (off ? ' · it works once you switch it on' : '')); } catch (e) { showToast('Saved, but the login failed: ' + nfErrText(e), 'err'); } }
}
(function () {
  // "Add District or State Admin": choose the level first; editing goes by the login's own level
  if (typeof scEditDistrict === 'function') { var oe = scEditDistrict;
    scEditDistrict = async function (id) {
      if (appMode !== 'sc-admin') return oe.apply(this, arguments);
      if (id) return (_scDistricts[id] || {}).scope === 'state' ? scEditState(id) : oe.apply(this, arguments);
      var v = await scDialog({ title: 'Add District or State Admin', icon: '🗺️', okLabel: 'Next',
        fields: [{ key: 'lvl', label: 'Level', type: 'select', value: 'district', options: [{ value: 'district', label: 'District Admin — the facilities of one district' }, { value: 'state', label: 'State Admin — every facility of a state, district by district' }] }] });
      if (!v) return; return v.lvl === 'state' ? scEditState(null) : oe.call(this, null);
    }; }
  // switching a State Admin on or off also tells the districts where "Send up" goes
  if (typeof scToggleDistrict === 'function') { var ot = scToggleDistrict;
    scToggleDistrict = async function (id) { var d = (_scDistricts || {})[id]; if (!d || d.scope !== 'state') return ot.apply(this, arguments);
      if (appMode !== 'sc-admin') return; var to = !d.disabled;
      if (!await fbSet('sc_district_admins/' + id + '/disabled', to)) { showToast('Update failed.', 'err'); return; }
      d.disabled = to; await stSyncOn(d.state); scRenderDistrictAdmin();
      showToast(to ? 'State Admin switched off. "Send up" from ' + (d.state || 'the state') + ' goes to HealSol.' : 'State Admin switched on. "Send up" from ' + (d.state || 'the state') + ' now goes to the State.', 'ok'); }; }
  if (typeof scRemoveDistrict === 'function') { var orm = scRemoveDistrict;
    scRemoveDistrict = async function (id) { var d = (_scDistricts || {})[id], st = d && d.scope === 'state' ? d.state : ''; var r = await orm.apply(this, arguments); if (st && !(_scDistricts || {})[id]) await stSyncOn(st); return r; }; }
})();

// ── The State Admin: districts at a glance (W2) and the State summary (one row per district) ──
function stDistrictRows() {
  var rows = (typeof nfAdminRows === 'function' ? nfAdminRows() : []), G = {}, tgt = (typeof gpoTarget === 'function' ? gpoTarget() : 70);
  var up = {};
  // items sent up, per district (one per facility and item)
  try { Object.keys(_gp.dec || {}).forEach(function (code) { var X = _gp.dec[code] || {}, dn = ((scMasterFacilities || {})[code] || {}).district || '—'; Object.keys(X).forEach(function (k) { if (typeof gpUpForMe === 'function' && gpUpForMe(X[k])) up[dn] = (up[dn] || 0) + 1; }); }); } catch (e) {}
  rows.forEach(function (x) { var dn = x.district || '—', g = G[dn] || (G[dn] = { d: dn, n: 0, sc: 0, other: 0, pct: [], base: [], ready: 0, days: [], open: 0, gapsKnown: 0, blocks: {}, admin: '' });
    var f = (scMasterFacilities || {})[x.code] || {}, t = typeof nfTypeOf === 'function' ? nfTypeOf(f) : 'sc'; g.n++; if (t === 'sc') g.sc++; else g.other++; if (f.block) g.blocks[f.block] = 1;
    var a = x.agg || {}; if (a.coverage && a.coverage.assessed) { g.pct.push(a.pct); if (a.baseline && a.baseline.assessed) g.base.push(a.baseline.pct); if (a.pct >= tgt) g.ready++; }
    if (x.day != null) g.days.push(x.day);
    try { var v = typeof gpFac === 'function' ? gpFac(x.code) : null; if (v) { g.gapsKnown++; v.items.forEach(function (it) { if (it.open && it.cat !== 'train') g.open++; }); } } catch (e) {} });
  var D = (typeof _scDistricts !== 'undefined' && _scDistricts) || {};
  return Object.keys(G).map(function (k) { var g = G[k], avg = function (L) { return L.length ? Math.round(L.reduce(function (s, v) { return s + v; }, 0) / L.length) : null; };
    g.avgPct = avg(g.pct); g.avgBase = avg(g.base); g.day = g.days.length ? Math.max.apply(null, g.days) : null; g.up = up[k] || 0; g.nBlocks = Object.keys(g.blocks).length; return g; })
    .sort(function (a, b) { return b.n - a.n || a.d.localeCompare(b.d); });
}
function stDayTxt(d) { return d == null ? 'Not started' : d === 0 ? 'Starts soon' : d <= 7 ? 'Baseline' : 'Day ' + Math.min(d, 60) + ' / 60'; }
function stDistrictsCardHTML() {
  var R = stDistrictRows(), st = (_scSup && _scSup.state) || '', all = R.reduce(function (s, g) { return s + g.n; }, 0), ups = R.reduce(function (s, g) { return s + g.up; }, 0);
  var pct = R.filter(function (g) { return g.avgPct != null; }), aP = pct.length ? Math.round(pct.reduce(function (s, g) { return s + g.avgPct * g.pct.length; }, 0) / Math.max(1, pct.reduce(function (s, g) { return s + g.pct.length; }, 0))) : null;
  var aB = R.filter(function (g) { return g.avgBase != null; }), bP = aB.length ? Math.round(aB.reduce(function (s, g) { return s + g.avgBase * g.base.length; }, 0) / Math.max(1, aB.reduce(function (s, g) { return s + g.base.length; }, 0))) : null;
  var ready = R.reduce(function (s, g) { return s + g.ready; }, 0), tgt = typeof gpoTarget === 'function' ? gpoTarget() : 70;
  return '<section class="st-home" id="st-home" aria-label="Districts">'
    + '<div class="st-hh"><div><h2>' + scEsc(st || 'Your state') + '</h2><small>' + R.length + (R.length === 1 ? ' district' : ' districts') + ' · ' + all + (all === 1 ? ' facility' : ' facilities') + ' · the same screens a District Admin has, one level up</small></div></div>'
    + '<div class="gpo-kpi"><div class="gpo-k"><small>Facilities</small><b>' + all + '</b><span>' + R.reduce(function (s, g) { return s + g.sc; }, 0) + ' Sub-Centres · ' + R.reduce(function (s, g) { return s + g.other; }, 0) + ' others</span></div>'
    + '<div class="gpo-k"><small>Average readiness</small><b>' + (aP != null ? aP + '%' : '—') + '</b><span>' + (aP != null && bP != null ? '<em class="' + (aP >= bP ? 'g' : 'r') + '">' + (aP >= bP ? '+' : '') + (aP - bP) + '</em> since baseline · ' : '') + 'NQAS needs ' + tgt + '%</span></div>'
    + '<div class="gpo-k"><small>At ' + tgt + '% or more</small><b>' + ready + ' <i>of ' + all + '</i></b><span>NQAS-ready on the checklist</span></div>'
    + '<div class="gpo-k"><small>Sent up to the State</small><b class="' + (ups ? 'r' : '') + '">' + ups + '</b><span>' + (ups ? '<button type="button" class="gp-lnk" onclick="_gp.tab=\'up\';nfAdminView(\'gaps\')">open ›</button>' : 'nothing waiting') + '</span></div></div>'
    + '<div class="gpo-card"><div class="gpo-h"><b>Districts</b><span>tap a district → its facilities, as its District Admin sees them</span><span class="sp"></span><button type="button" class="gp-btn o" onclick="stSummaryPDF()">State summary (PDF)</button><button type="button" class="gp-btn o" onclick="stSummaryXlsx(this)">Excel</button></div>'
    + '<div class="gp-tw"><table class="gp-t"><thead><tr><th>District</th><th>Facilities</th><th>Programme</th><th>Readiness</th><th>At ' + tgt + '%+</th><th>Open gaps</th><th>Sent up</th></tr></thead><tbody>'
    + R.map(function (g) { var D = (typeof _scDistricts !== 'undefined' && _scDistricts) || {};
      return '<tr><td><button type="button" class="gpo-fl" onclick="stOpenDistrict(\'' + scJs(g.d) + '\')"><b>' + scEsc(g.d) + '</b></button><small class="gp-sm">' + g.nBlocks + (g.nBlocks === 1 ? ' block' : ' blocks') + '</small></td><td>' + g.n + '</td><td>' + stDayTxt(g.day) + '</td><td>' + (g.avgPct != null ? g.avgPct + '%<span class="gp-bar"><i style="width:' + g.avgPct + '%"></i></span>' : '—') + '</td><td>' + (g.pct.length ? g.ready : '—') + '</td><td>' + (g.gapsKnown ? g.open.toLocaleString('en-IN') : '—') + '</td><td>' + (g.up ? '<span class="gpo-chip r">' + g.up + '</span>' : '—') + '</td></tr>'; }).join('')
    + '</tbody></table></div><span class="gp-sm">Open gaps count the Sub-Centres (other facility types have no gap types yet). Programme shows the furthest facility of the district.</span></div></section>';
}
function stOpenDistrict(d) { try { _nfOv.dist = d; } catch (e) {} if (typeof nfAdminView === 'function') nfAdminView('facilities'); setTimeout(function () { try { var s = document.querySelector('#admin-app input[type="search"]'); if (s) { s.value = d; s.dispatchEvent(new Event('input', { bubbles: true })); } } catch (e) {} }, 300); }
function stPaintHome() {
  if (!stIsState()) return; var ov = document.getElementById('nf-ov'); if (!ov) return;
  var old = document.getElementById('st-home'); if (old) old.remove();
  ov.insertAdjacentHTML('afterbegin', stDistrictsCardHTML());
}
// the State summary: one row per district — facilities, readiness, gaps, items sent up
function stSummaryData() {
  var R = stDistrictRows(), tgt = typeof gpoTarget === 'function' ? gpoTarget() : 70;
  return { tgt: tgt, rows: R, head: ['District', 'Blocks', 'Facilities', 'Sub-Centres', 'Programme', 'Readiness now', 'Readiness at baseline', 'At ' + tgt + '%+', 'Open gaps (Sub-Centres)', 'Items sent up to the State'],
    cells: R.map(function (g) { return [g.d, g.nBlocks, g.n, g.sc, stDayTxt(g.day), g.avgPct != null ? g.avgPct + '%' : '—', g.avgBase != null ? g.avgBase + '%' : '—', g.pct.length ? g.ready : '—', g.gapsKnown ? g.open : '—', g.up]; }) };
}
function stSummaryPDF() {
  var S = stSummaryData(), st = (_scSup && _scSup.state) || (appMode === 'sc-admin' ? 'All states' : '');
  var tot = S.rows.reduce(function (o, g) { o.n += g.n; o.sc += g.sc; o.ready += g.ready; o.open += g.open; o.up += g.up; return o; }, { n: 0, sc: 0, ready: 0, open: 0, up: 0 });
  var body = '<h2>Districts<small>based on the NQAS standards · one row per district</small></h2><table><thead><tr>' + S.head.map(function (h, i) { return '<th' + (i ? ' class="c"' : '') + '>' + scEsc(h) + '</th>'; }).join('') + '</tr></thead><tbody>'
    + S.cells.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td' + (i ? ' class="c"' : '') + '>' + (i ? scEsc(String(v)) : '<b>' + scEsc(String(v)) + '</b>') + '</td>'; }).join('') + '</tr>'; }).join('')
    + '<tr><td><b>Total</b></td><td class="c">—</td><td class="c"><b>' + tot.n + '</b></td><td class="c">' + tot.sc + '</td><td class="c">—</td><td class="c">—</td><td class="c">—</td><td class="c"><b>' + tot.ready + '</b></td><td class="c"><b>' + tot.open + '</b></td><td class="c"><b>' + tot.up + '</b></td></tr></tbody></table>'
    + '<div class="sm">Readiness is the average of the facilities that have done their baseline. Open gaps count the Sub-Centres; other facility types have no gap types yet.</div>';
  nfRptOpen(nfRptDoc({ title: 'State summary', subtitle: st, meta: [['State', st || '—'], ['Districts', String(S.rows.length)], ['Facilities', String(tot.n)]], body: body }));
}
async function stSummaryXlsx(btn) {
  var S = stSummaryData(); if (btn) btn.disabled = true;
  try { var X = await nfLoadXlsx(), wb = X.utils.book_new(), ws = X.utils.aoa_to_sheet([S.head].concat(S.cells)); ws['!cols'] = S.head.map(function (h, i) { return { wch: i ? 14 : 24 }; });
    X.utils.book_append_sheet(wb, ws, 'State summary'); var how = await nfSaveWb(X, wb, 'State summary · ' + (((_scSup && _scSup.state) || 'all') + ' · ' + scTodayStr()) + '.xlsx'); if (typeof nfDoneToast === 'function') nfDoneToast(how); }
  catch (e) { showToast('Could not make the Excel file.', 'err'); }
  if (btn) btn.disabled = false;
}
// the Reports screen: the State summary on top, for the State Admin
function stPaintReports() {
  if (!stIsState()) return; var main = document.querySelector('#admin-app .admin-main'); if (!main) return;
  var el = document.getElementById('st-rep'); if (!el) { el = document.createElement('div'); el.id = 'st-rep'; el.dataset.nfv = 'reports'; main.insertBefore(el, main.firstChild); }
  el.innerHTML = '<div class="gpo-card"><div class="gpo-h"><b>State summary</b><span>one row per district · facilities, readiness, gaps, items sent up</span><span class="sp"></span><button type="button" class="gp-btn" onclick="stSummaryPDF()">PDF</button><button type="button" class="gp-btn o" onclick="stSummaryXlsx(this)">Excel</button></div><span class="gp-sm">The district and facility reports below are the same ones a District Admin downloads, for every district of the state.</span></div>';
}
(function () {
  if (typeof nfRenderOverview === 'function') { var ov = nfRenderOverview;
    nfRenderOverview = function () { var r = ov.apply(this, arguments); try { if (stIsState()) { stPaintHome(); if (typeof gpLoadDec === 'function' && !_gp._stLd) { _gp._stLd = 1; gpLoadDec(gpCodes()).then(stPaintHome); } } } catch (e) { console.warn('[state] home', e); } return r; }; }
  if (typeof nfAdminView === 'function') { var av = nfAdminView;
    nfAdminView = function (v) { var r = av.apply(this, arguments); try { if (v === 'reports') stPaintReports(); } catch (e) {} return r; }; }
})();
