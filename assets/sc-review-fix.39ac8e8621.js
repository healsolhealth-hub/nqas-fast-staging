// ══════════════════════════════════════════════════════════════
// REVIEW SCREENS — one count for "to check" (30 Nov 2026, HealSol: bug list A approved)
//  Sub-Centres in the implementation run as fixes, not day cards. The Quality Champion and the Supervisor now count
//  the CHO's fixes waiting for a check everywhere they used to count only old "CHO & MO cards":
//   • Champion: Overview tile, facility rows, the facility pop-up tiles, and "Review cards" (opens the full fixes list).
//   • Supervisor: facility rows ("To verify"), the Review inbox tile and its Verification card (the fixes it checks
//     itself where the facility has no Quality Champion; the others are listed as waiting for the Champion).
// ══════════════════════════════════════════════════════════════
function rfFixMode(f) { return !!(f && /^nqas_12[AB]$/.test(f.progId || '') && f.blDoneOn); }
function rfCtx(code, f, P) { return { code: code, progId: f.progId, P: P || {}, staff: f.staff || {}, me: '', role: '', flags: f.clFlags || {}, present: typeof scRolesFromRoster === 'function' ? scRolesFromRoster(f.staff || {}) : {}, mine: false, loaded: true }; }
function rfWaiting(code, f, P) {
  if (!rfFixMode(f) || typeof imfToCheck !== 'function') return [];
  try { return imfToCheck(rfCtx(code, f, P), function (mob, role) { return role === 'CHO' || role === 'MO'; }).map(function (x) { x.fac = f.name || code; return x; }); } catch (e) { return []; }
}
function rfCheckedBy(P, byName, role) {   // fixes this person has checked ("Looks right" or "Doubtful")
  var n = 0; Object.keys(P || {}).forEach(function (m) { Object.keys(P[m] || {}).forEach(function (k) { var v = (P[m][k] || {}).fxv; if (!v) return; Object.keys(v).forEach(function (c) { var x = v[c]; if (x && x.byRole === role && (!byName || x.by === byName)) n++; }); }); });
  return n;
}
function rfHasQc(code) { try { return typeof scHasChampion === 'function' && scHasChampion(code); } catch (e) { return false; } }
function rfRelabel(root, map) {
  if (!root) return; var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, L = [];
  while ((n = w.nextNode())) L.push(n);
  L.forEach(function (t) { var v = t.nodeValue, k = v.trim(); if (map[k] != null) t.nodeValue = v.replace(k, map[k]); });
}

(function () {
  // ── Quality Champion ──
  if (typeof nfChampRows === 'function') { var cr = nfChampRows; nfChampRows = function () { var R = cr.apply(this, arguments);
    try { R.forEach(function (r) { var f = (_scq.facs || {})[r.code]; var w = rfWaiting(r.code, f, (_scq.prog || {})[r.code]).length; r.fixWait = w; r.toVerify = (r.toVerify || 0) + w; }); } catch (e) {} return R; }; }
  if (typeof nfRenderChampOverview === 'function') { var co = nfRenderChampOverview; nfRenderChampOverview = function () { var r = co.apply(this, arguments);
    try { rfRelabel(document.getElementById('nf-cov'), { 'Cards to verify': 'To check', 'CHO & MO cards': 'the CHO\'s fixes' }); rfNav(); } catch (e) {} return r; }; }
  if (typeof nfChampKpis === 'function') { var ck = nfChampKpis; nfChampKpis = function (code) { var h = ck.apply(this, arguments);
    try { var f = (_scq.facs || {})[code]; if (!rfFixMode(f)) return h; var P = (_scq.prog || {})[code] || {}, me = _scq.me || {};
      var w = rfWaiting(code, f, P).length, mine = rfCheckedBy(P, me.name || me.id || '', 'Quality Champion');
      h = h.replace(/(<div class="scx-tile-v" style="color:)[^;]*(;">)\d+(<\/div><div class="scx-tile-l">)Cards waiting for my verification/, '$1' + (w ? 'var(--amber-dk)' : 'var(--t3)') + '$2' + w + '$3Fixes waiting for my check')
        .replace(/(<div class="scx-tile-v" style="color:[^;]*;">)\d+(<\/div><div class="scx-tile-l">)Checkpoints I've verified/, '$1' + mine + '$2Fixes I\'ve checked');
    } catch (e) {} return h; }; }
  // "Review cards" → the fixes list when there is nothing in the old card queue
  if (typeof scqOpenReview === 'function') { var orv = scqOpenReview; scqOpenReview = function () {
    try { if (appMode === 'sc-champion') { var codes = Object.keys(_scq.facs || {}).filter(function (c) { return (typeof scqChampionCan !== 'function' || scqChampionCan(c)) && rfFixMode(_scq.facs[c]); });
        var old = 0; Object.keys(_scq.facs || {}).forEach(function (c) { try { var ctx = scVCtx(c); if (ctx) old += scVPending(ctx).length; } catch (e) {} });
        if (codes.length && !old) { if (typeof nfChampView === 'function') nfChampView('overview'); _imf.champAll = true; imfChampHTML(); var b = document.getElementById('imf-champ'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; } } } catch (e) { console.warn('[RF] review', e); }
    return orv.apply(this, arguments); }; }
  // ── Supervisor ──
  if (typeof nfAdminRows === 'function') { var ar = nfAdminRows; nfAdminRows = function () { var R = ar.apply(this, arguments);
    try { R.forEach(function (r) { var f = (scMasterFacilities || {})[r.code]; if (!rfFixMode(f)) return; var w = rfWaiting(r.code, f, (scMasterProgress || {})[r.code]); r.fixWait = w.length; r.fixQc = rfHasQc(r.code); r.toVerify = (r.toVerify || 0) + w.length; }); } catch (e) {} return R; }; }
  if (typeof nfInboxData === 'function') { var id = nfInboxData; nfInboxData = function () { var D = id.apply(this, arguments);
    try { D.fx = []; D.fxQc = []; D.rows.forEach(function (r) { if (!r.fixWait) return; var f = (scMasterFacilities || {})[r.code]; if (r.fixQc) D.fxQc.push({ code: r.code, name: r.name, n: r.fixWait }); else D.fx = D.fx.concat(rfWaiting(r.code, f, (scMasterProgress || {})[r.code])); });
      D.tot.ver += D.fx.length; } catch (e) {} return D; }; }
  if (typeof nfRenderInbox === 'function') { var ri = nfRenderInbox; nfRenderInbox = function () { var r = ri.apply(this, arguments);
    try { var box = document.getElementById('nf-inbox'); if (!box) return r; var D = nfInboxData();
      rfRelabel(box, { 'Cards to verify': 'To check' });
      var card = [].slice.call(box.querySelectorAll('.nfo-card')).filter(function (c) { return /Verification/.test((c.querySelector('.nfo-ch b') || {}).textContent || ''); })[0];
      if (card && (D.fx.length || D.fxQc.length)) {
        var sub = card.querySelector('.nfo-ch span'); if (sub) sub.textContent = 'The CHO\'s fixes and cards · you check them where a facility has no Quality Champion';
        var emp = card.querySelector('.nfo-empty'); if (emp && !D.ver.length) emp.remove();
        var h = D.fx.length ? '<div class="rf-fx">' + D.fx.slice(0, 20).map(function (x, i) { return imfCheckCardHTML(x, i); }).join('') + (D.fx.length > 20 ? '<p class="imf-dim">+ ' + (D.fx.length - 20) + ' more</p>' : '') + '</div>' : '';
        h += D.fxQc.map(function (q) { return '<div class="rf-qc"><i class="ti ti-user-check"></i><span><b>' + scEsc(q.name) + '</b> · ' + q.n + ' fix' + (q.n === 1 ? '' : 'es') + ' waiting for the Quality Champion</span></div>'; }).join('');
        card.insertAdjacentHTML('beforeend', h);
      } } catch (e) { console.warn('[RF] inbox', e); } return r; }; }
})();
function rfNav() {   // Champion menu: "Review cards" now opens the fixes to check
  document.querySelectorAll('[onclick^="scqOpenReview"]').forEach(function (b) { if (b.closest('#nf-cov')) return; rfRelabel(b, { 'Review cards': 'Fixes to check' }); });
}
// one "Open gaps" number: checkpoints below Met, as on the Supervisor's facility page (not the MoV-item gap register)
(function () {
  if (typeof scInsReadinessHTML !== 'function') return; var o = scInsReadinessHTML;
  scInsReadinessHTML = function (st, openCnt, overdueCnt) {
    try { var f = (st && st.fac) || {}; if (/^nqas_12[AB]$/.test(f.progId || st.progId || '')) { var A = scFacilityReadiness(f.progId || st.progId, st.progress || {}, st.staff || f.staff || {});
        openCnt = Object.keys(A.cps || {}).filter(function (id) { var c = A.cps[id]; return c && c.score !== null && c.score < 2; }).length; } } catch (e) {}
    return o.call(this, st, openCnt, overdueCnt); };
})();
