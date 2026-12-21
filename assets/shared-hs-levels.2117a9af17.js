// ══════════════════════════════════════════════════════════════
// HEALSOL SEES EACH LEVEL (11 Dec 2026, designs Y0 · Y1, approved)
//  • Gaps & decisions for HealSol: "See as" State → District → Block — every tab shows what that official sees.
//  • Overview: "Where the gaps are" by state (then district, then block), and on every common gap whose it is.
//  • Officials tab: every State, District and Block login — what waits with them and when they last decided.
//  • "Remind them": a reminder from HealSol on the official's own Gaps & decisions (sc_hs_nudge/{login}/{id}).
// ══════════════════════════════════════════════════════════════
var _hl = { see: { st: '', di: '', bl: '' }, admins: null, stOn: null, ld: 0, nudge: null };
function hlHS() { return typeof appMode !== 'undefined' && appMode === 'sc-admin'; }
function hlWide() { return hlHS(); }
function hlAllSc() { var F = scMasterFacilities || {}; return Object.keys(F).filter(function (c) { return gpIsSc(F[c]); }); }
function hlIn(c, S) { var f = (scMasterFacilities || {})[c] || {}; S = S || _hl.see; return (!S.st || f.state === S.st) && (!S.di || f.district === S.di) && (!S.bl || f.block === S.bl); }
function hlAdminN() { return _hl.admins ? Object.keys(_hl.admins).filter(function (k) { var d = _hl.admins[k]; return d && !d.disabled; }).length : 0; }
function hlUniq(L) { var o = {}; L.forEach(function (x) { if (x) o[x] = 1; }); return Object.keys(o).sort(); }
function hlStr(x) { return typeof x === 'string' ? x : ''; }

// HealSol: the facilities in view follow "See as"
(function () {
  if (typeof gpCodes !== 'function') return; var o = gpCodes;
  gpCodes = function () { var L = o.apply(this, arguments); return hlHS() ? L.filter(function (c) { return hlIn(c); }) : L; };
  if (typeof gpBlocks === 'function') { var ob = gpBlocks; gpBlocks = function () { return hlHS() ? [] : ob.apply(this, arguments); }; }   // the picker replaces the block chips
  if (typeof gpOpen === 'function') { var og = gpOpen;
    gpOpen = async function (force) { await og.apply(this, arguments);
      try { if (hlHS()) { await hlLoad(force); gpRender(); } else if (trOfficialSafe()) { await hlNudgeLoad(force); gpRender(); } } catch (e) { console.warn('[HL]', e); } }; }
})();
function trOfficialSafe() { try { return scIsDistrict() && !!_scSup && !!_scSup.id; } catch (e) { return false; } }
async function hlLoad(force) {
  if (_hl.admins && !force && Date.now() - _hl.ld < 60000) return; _hl.ld = Date.now();
  var jobs = [fbGet('sc_district_admins').then(function (v) { _hl.admins = v || {}; }, function () { _hl.admins = {}; }), fbGet('sc_state_on').then(function (v) { _hl.stOn = v || {}; }, function () { _hl.stOn = {}; }), gpLoadDec(hlAllSc(), !!force)];
  if (typeof trLoad === 'function') jobs.push(trLoad(force));
  await Promise.all(jobs);
}
function hlSee(k, v) { if (k === 'st') _hl.see = { st: v, di: '', bl: '' }; else if (k === 'di') _hl.see = { st: _hl.see.st, di: v, bl: '' }; else _hl.see.bl = v; _gp.fFac = ''; _gp.pg = 1; if (window._gpo) { _gpo.fac = ''; _gpo.comN = 0; } gpLoadDec(gpCodes()).then(gpRender); gpRender(); }
function hlSeeArea(st, di, bl) { _hl.see = { st: st || '', di: di || '', bl: bl || '' }; _gp.tab = 'over'; if (window._gpo) _gpo.fac = ''; gpRender(); try { window.scrollTo(0, 0); } catch (e) {} }
// the official who sees exactly this area
function hlWhoSees(S) {
  var A = _hl.admins || {}, k = Object.keys(A).filter(function (id) { var d = A[id]; if (!d || d.disabled) return false;
    if (S.bl) return d.scope === 'block' && hlStr(d.block) === S.bl;
    if (S.di) return d.scope !== 'block' && d.scope !== 'state' && Object.keys(d.facilities || {}).some(function (c) { return ((scMasterFacilities || {})[c] || {}).district === S.di; });
    if (S.st) return d.scope === 'state' && hlStr(d.state) === S.st; return false; })[0];
  return k ? Object.assign({ id: k }, A[k]) : null;
}
function hlTopHTML() {
  if (!hlHS()) return hlNudgeHTML();
  var F = scMasterFacilities || {}, all = hlAllSc(), S = _hl.see;
  var sts = hlUniq(all.map(function (c) { return (F[c] || {}).state; })), dis = S.st ? hlUniq(all.filter(function (c) { return (F[c] || {}).state === S.st; }).map(function (c) { return (F[c] || {}).district; })) : [];
  var bls = S.di ? hlUniq(all.filter(function (c) { return (F[c] || {}).state === S.st && (F[c] || {}).district === S.di; }).map(function (c) { return (F[c] || {}).block; })) : [];
  var sel = function (k, lab, all0, L, v, dis0) { return '<label>' + gpE(lab) + ' <select' + (dis0 ? ' disabled' : '') + ' onchange="hlSee(\'' + k + '\',this.value)"><option value="">' + gpE(all0) + '</option>' + L.map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + gpE(x) + '</option>'; }).join('') + '</select></label>'; };
  var who = S.st ? hlWhoSees(S) : null, n = gpCodes().length;
  var txt = !S.st ? 'All states: ' + n + ' ' + hlFtLab(n) + '. Choose a State, District or Block to see exactly what that official sees.'
    : who ? 'You see exactly what ' + (who.name || 'the official') + ' (' + (who.scope === 'block' ? 'MOIC' : who.scope === 'state' ? 'State Admin' : 'District Admin') + ') sees: ' + n + ' ' + hlFtLab(n) + '.'
    : 'No ' + (S.bl ? 'Block' : S.di ? 'District' : 'State') + ' login for ' + (S.bl || S.di || S.st) + ' yet — this is what it would see: ' + n + ' ' + hlFtLab(n) + '.';
  return '<div class="hl-see"><span class="hl-k">See as</span>' + sel('st', 'State', 'All states', sts, S.st) + sel('di', 'District', 'All districts', dis, S.di, !S.st) + sel('bl', 'Block', 'All blocks', bls, S.bl, !S.di) + '<span class="hl-t">' + gpE(txt) + '</span></div>';
}

// ── Y0 · where the gaps are, one level down ──
function hlAreaHTML(D) {
  var F = scMasterFacilities || {}, S = _hl.see, key = !S.st ? 'state' : !S.di ? 'district' : !S.bl ? 'block' : ''; if (!key) return '';
  var wait = hlWaitByCode(D), R = {};
  D.codes.forEach(function (c) { var f = F[c] || {}, k = f[key] || '—', r = R[k] || (R[k] = { k: k, codes: [], open: 0, was: 0, wait: 0, up: 0, upTo: {}, subs: {}, subW: {} }); r.codes.push(c);
    var t = gpoFacTypes(c); Object.keys(t.open).forEach(function (x) { r.open += t.open[x]; r.was += t.was[x]; }); r.wait += wait[c] || 0;
    var sub = key === 'state' ? f.district : key === 'district' ? f.block : ''; if (sub) { r.subs[sub] = 1; r.subW[sub] = (r.subW[sub] || 0) + (wait[c] || 0); }
    var X = _gp.dec[c] || {}; Object.keys(X).forEach(function (id) { var d = X[id]; if (d && d.kind === 'up' && d.st !== 'closed') { r.up++; r.upTo[d.to || 'healsol'] = 1; } }); });
  var L = Object.keys(R).map(function (k) { return R[k]; }).sort(function (a, b) { return b.open - a.open; });
  var lab = key === 'state' ? 'State' : key === 'district' ? 'District' : 'Block', subL = key === 'state' ? 'districts' : key === 'district' ? 'blocks' : '';
  return '<div class="gpo-card"><div class="gpo-h"><b>Where the gaps are · by ' + lab.toLowerCase() + '</b><span>HealSol only · tap a row to see it as that official sees it</span></div><div class="gp-tw"><table class="gp-t"><thead><tr><th>' + lab + '</th><th>' + hlFtLab(2) + '</th><th>Open gaps</th><th>Closed since baseline</th><th>Waiting for a decision</th><th>Sent up, waiting</th>' + (key === 'state' ? '<th>State login</th>' : '<th>Official</th>') + '</tr></thead><tbody>'
    + L.map(function (r) { var cl = r.was ? Math.max(0, Math.round((r.was - r.open) * 100 / r.was)) : 0, top = Object.keys(r.subW).sort(function (a, b) { return r.subW[b] - r.subW[a]; })[0];
      var nx = key === 'state' ? "hlSeeArea('" + gpJ(r.k) + "')" : key === 'district' ? "hlSeeArea('" + gpJ(S.st) + "','" + gpJ(r.k) + "')" : "hlSeeArea('" + gpJ(S.st) + "','" + gpJ(S.di) + "','" + gpJ(r.k) + "')";
      var who = key === 'state' ? null : hlWhoSees(key === 'district' ? { st: S.st, di: r.k, bl: '' } : { st: S.st, di: S.di, bl: r.k });
      var last = key === 'state' ? (_hl.stOn && _hl.stOn[gpSlug(r.k)] ? '<span class="gp-st g">On</span>' : hlStateLogin(r.k) ? '<span class="gp-st n">Off</span>' : '<span class="gp-st n">Not yet</span>') : (who ? gpE(who.name || '') + '<small class="gp-sm">' + gpE(hlCanTxt(who)) + '</small>' : '<small class="gp-sm">No login yet</small>');
      return '<tr class="hl-row" tabindex="0" onclick="' + nx + '" onkeydown="if(event.key===\'Enter\'){' + nx + '}"><td><b>' + gpE(r.k) + '</b>' + (subL ? '<small class="gp-sm">' + Object.keys(r.subs).length + ' ' + subL + '</small>' : '') + '</td><td>' + r.codes.length + '</td><td><b>' + gpoNum(r.open) + '</b></td><td>' + cl + '%<span class="gp-bar"><i style="width:' + cl + '%;background:#1E6B5E"></i></span></td><td><b class="' + (r.wait ? 'hl-r' : '') + '">' + gpoNum(r.wait) + '</b>' + (top && r.subW[top] ? '<small class="gp-sm">most in ' + gpE(top) + '</small>' : '') + '</td><td>' + (r.up ? r.up + '<small class="gp-sm">with the ' + gpE(Object.keys(r.upTo).map(function (t) { return t === 'healsol' ? 'HealSol' : t === 'state' ? 'State' : 'District'; }).join(', ')) + '</small>' : '<small class="gp-sm">—</small>') + '</td><td>' + last + '</td></tr>'; }).join('')
    + '</tbody></table></div></div>';
}
function hlStateLogin(st) { var A = _hl.admins || {}; return Object.keys(A).some(function (id) { return A[id] && A[id].scope === 'state' && hlStr(A[id].state) === st; }); }
function hlCanTxt(d) { return gpCanBy(d, _gp.roles) ? 'can decide' : 'view only'; }
// per facility: items that need the Block / District and have no decision yet
function hlWaitByCode(D) { var o = {}; (D.groups || []).forEach(function (g) { if (!g.needs) return; Object.keys(g.facs).forEach(function (c) { if (!g.dec[c]) o[c] = (o[c] || 0) + 1; }); }); return o; }

// ── Y0 · on every common gap: whose it is · Remind them · Plan a session ──
function hlWithHTML(g, act) {
  var F = scMasterFacilities || {}, noD = Object.keys(g.facs).filter(function (c) { return !g.dec[c]; }), dd = Object.keys(g.dec).map(function (k) { return g.dec[k]; }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); })[0];
  if (g.cat === 'know' || g.route === 'L') { var tk = typeof trForGap === 'function' ? trForGap(g.cp.id, g) : ''; return tk ? '<button type="button" class="gp-btn o" onclick="trPlan(\'' + gpJ(tk) + '\')">Plan a session</button>' : act; }
  if (!g.needs) return act;
  var ds = hlUniq(noD.map(function (c) { return (F[c] || {}).district; })), oldest = '';
  var with0 = noD.length ? '<span class="gpo-chip r hl-with">With ' + gpE(ds.length === 1 ? (/district$/i.test(ds[0]) ? ds[0] : ds[0] + ' District') : ds.length + ' districts') + ' · no decision</span>' : dd ? '<span class="gpo-chip g">' + gpE(gpDecTxt(dd).split(' · ')[0]) + '</span>' : '';
  return '<span class="hl-acts">' + with0 + (noD.length ? '<button type="button" class="gp-btn o" onclick="hlRemind(\'' + gpJ(g.gkey) + '\',this)">Remind them</button>' : '') + act + '</span>';
}
async function hlRemind(gkey, btn) {
  var D = gpData(), g = D.groups.filter(function (x) { return x.gkey === gkey; })[0]; if (!g) return;
  var noD = Object.keys(g.facs).filter(function (c) { return !g.dec[c]; }), A = _hl.admins || {}, who = {};
  ['district', 'block', 'state'].some(function (sc) { Object.keys(A).forEach(function (id) { var d = A[id]; if (!d || d.disabled) return; var s0 = d.scope === 'block' ? 'block' : d.scope === 'state' ? 'state' : 'district'; if (s0 !== sc) return;
    var mine = noD.filter(function (c) { return (d.facilities || {})[c]; }); if (mine.length) who[id] = mine.length; }); return Object.keys(who).length > 0; });
  var ids = Object.keys(who); if (!ids.length) { showToast('No State, District or Block login covers these facilities yet.', 'err'); return; }
  var up = {}, at = rqNow(); ids.forEach(function (id) { var k = db.ref('x').push().key; up['sc_hs_nudge/' + id + '/' + k] = { t: String(g.t).slice(0, 200), gkey: gkey, cp: g.cp.id, n: who[id], at: at, by: 'HealSol Academy' }; });
  if (btn) btn.disabled = true;
  try { await db.ref().update(up); } catch (e) { if (btn) btn.disabled = false; showToast('Could not send the reminder.', 'err'); return; }
  showToast('Reminder sent to ' + ids.map(function (id) { return (A[id] || {}).name || id; }).join(', ') + '.', 'ok'); if (btn) btn.textContent = 'Reminded';
}
// officials: reminders from HealSol on their own Gaps & decisions
async function hlNudgeLoad(force) { if (_hl.nudge && !force) return; try { _hl.nudge = (await fbGet('sc_hs_nudge/' + _scSup.id)) || {}; } catch (e) { _hl.nudge = {}; } }
function hlNudgeHTML() {
  var N = _hl.nudge || {}, L = Object.keys(N).map(function (id) { return Object.assign({ id: id }, N[id]); }).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); }); if (!L.length) return '';
  return '<div class="hl-nudge" role="status"><b>' + gpE(gpT('HealSol reminded you · ', 'HealSol ने याद दिलाया · ') + L.length) + '</b>' + L.slice(0, 5).map(function (x) { return '<div><span>' + gpE(x.t + ' · ' + x.n + gpFs(x.n) + gpT(' without a decision', ' बिना निर्णय') + ' · ' + gpDay(String(x.at).slice(0, 10))) + '</span><button type="button" class="gp-lnk" onclick="gpDecide(\'' + gpJ(x.gkey) + '\')">' + gpE(gpT('Decide', 'निर्णय लें')) + '</button><button type="button" class="gp-lnk" onclick="hlNudgeDone(\'' + gpJ(x.id) + '\')">' + gpE(gpT('Dismiss', 'हटाएँ')) + '</button></div>'; }).join('') + '</div>';
}
async function hlNudgeDone(id) { try { await db.ref('sc_hs_nudge/' + _scSup.id + '/' + id).remove(); } catch (e) {} delete (_hl.nudge || {})[id]; gpRender(); }

// ── Y1 · Officials ──
function hlOfficialsHTML() {
  var A = _hl.admins; if (!A) return '<div class="nfo-empty sm">Loading the officials…</div>';
  var F = scMasterFacilities || {}, all = hlAllSc(), D = hlDataFor(all), wait = hlWaitByKey(D), today = scTodayStr();
  var rows = Object.keys(A).map(function (id) { var d = A[id]; if (!d) return null;
    var codes = Object.keys(d.facilities || {}).filter(function (c) { return gpIsSc(F[c]) && hlIn(c); }); if (_hl.see.st && !codes.length) return null;
    var sc = d.scope === 'block' ? 'block' : d.scope === 'state' ? 'state' : 'district', W = {}, up = 0, upOld = '', late = 0, last = '';
    codes.forEach(function (c) { (wait[c] || []).forEach(function (k) { W[k] = 1; }); var X = _gp.dec[c] || {};
      Object.keys(X).forEach(function (k) { var x = X[k]; if (!x) return; if (x.kind === 'up' && x.st !== 'closed' && x.to === sc) { up++; if (!upOld || x.at < upOld) upOld = x.at; } if (x.st !== 'closed' && gpLate(x)) late++; if (x.byId === id && x.kind !== 'self' && (!last || x.at > last)) last = x.at; }); });
    var Q = ((typeof _tr !== 'undefined' && _tr.req) || {})[id] || {}, qa = 0, qp = 0; Object.keys(Q).forEach(function (k) { if ((Q[k] || {}).st === 'asked') qa++; else if ((Q[k] || {}).st === 'planned') qp++; });
    var f0 = F[codes[0]] || {}, area = sc === 'block' ? hlStr(d.block) || f0.block : sc === 'state' ? hlStr(d.state) || f0.state : f0.district;
    return { id: id, d: d, sc: sc, codes: codes, area: area || '—', st: sc === 'state' ? (hlStr(d.state) || f0.state) : f0.state, di: sc === 'state' ? '' : f0.district, bl: sc === 'block' ? (hlStr(d.block) || f0.block) : '', can: gpCanBy(d, _gp.roles), wait: Object.keys(W).length, up: up, upOld: upOld, late: late, qa: qa, qp: qp, last: last };
  }).filter(Boolean).sort(function (a, b) { return (!!a.d.disabled - !!b.d.disabled) || ['state', 'district', 'block'].indexOf(a.sc) - ['state', 'district', 'block'].indexOf(b.sc) || String(a.area).localeCompare(String(b.area)); });
  if (!rows.length) return '<div class="nfo-empty sm">No State, District or Block logins' + (_hl.see.st ? ' for this area' : '') + ' yet. Add them in Settings → People.</div>';
  var ago = function (iso) { if (!iso) return 'Never'; var n = Math.floor((Date.now() - Date.parse(iso)) / 864e5); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n + ' days ago'; };
  return '<div class="gp-info">Every State, District and Block login: what waits with them, and when they last decided. Tap a row to see their area as they see it.</div><div class="gp-tw"><table class="gp-t"><thead><tr><th>Official</th><th>Area</th><th>Can decide</th><th>Waiting for their decision</th><th>Sent up to them</th><th>Supply late</th><th>Training requests</th><th>Last decision</th></tr></thead><tbody>'
    + rows.map(function (r) { var stuck = !r.d.disabled && r.wait > 0 && (!r.last || Date.now() - Date.parse(r.last) > 14 * 864e5) && r.can, nx = "hlSeeArea('" + gpJ(r.st || '') + "','" + gpJ(r.di || '') + "','" + gpJ(r.bl || '') + "')";
      return '<tr class="hl-row' + (stuck ? ' hl-stuck' : '') + '"' + (r.d.disabled ? ' style="opacity:.55"' : '') + ' tabindex="0" onclick="' + nx + '" onkeydown="if(event.key===\'Enter\'){' + nx + '}"><td><b>' + gpE(r.d.name || r.id) + '</b><small class="gp-sm">' + gpE(r.sc === 'block' ? 'MOIC · ' + r.area + ' block' : r.sc === 'state' ? 'State Admin' : 'District Admin') + (r.d.disabled ? ' · switched off' : '') + '</small></td><td>' + gpE(r.area) + '<small class="gp-sm">' + r.codes.length + gpFs(r.codes.length) + '</small></td><td>' + (r.can ? '<span class="gp-st g">Yes</span>' : '<span class="gp-st n">View only</span>') + '</td><td><b class="' + (stuck ? 'hl-r' : '') + '">' + r.wait + '</b>' + (!r.can && r.wait ? '<small class="gp-sm">cannot decide yet</small>' : '') + '</td><td>' + (r.up ? '<b>' + r.up + '</b><small class="gp-sm">oldest ' + Math.max(0, Math.floor((Date.now() - Date.parse(r.upOld)) / 864e5)) + ' days</small>' : '<small class="gp-sm">—</small>') + '</td><td>' + (r.late ? '<b class="hl-r">' + r.late + '</b>' : '0') + '</td><td>' + (r.qa || r.qp ? gpE([r.qa ? r.qa + ' asked' : '', r.qp ? r.qp + ' planned' : ''].filter(Boolean).join(' · ')) : '<small class="gp-sm">—</small>') + '</td><td>' + (stuck ? '<span class="hl-r">' + gpE(ago(r.last)) + '</span>' : gpE(ago(r.last))) + '</td></tr>'; }).join('')
    + '</tbody></table></div><span class="gp-sm">Waiting = items that need the Block or District with no decision yet, in their facilities. Highlighted: they can decide, items wait, and no decision in 14 days.</span>';
}
function hlDataFor(codes) { var keep = _hl.see; _hl.see = { st: '', di: '', bl: '' }; try { var D = gpData(); D.groups = D.groups.filter(function () { return true; }); return D; } finally { _hl.see = keep; } }
function hlWaitByKey(D) { var o = {}; (D.groups || []).forEach(function (g) { if (!g.needs) return; Object.keys(g.facs).forEach(function (c) { if (!g.dec[c]) (o[c] = o[c] || []).push(g.gkey); }); }); return o; }
function hlFtLab(n) { return typeof gpFtLab === 'function' ? gpFtLab(n) : (n === 1 ? 'Sub-Centre' : 'Sub-Centres'); }   // 21 Dec 2026: the facility type in view
