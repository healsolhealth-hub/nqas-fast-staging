// ══════════════════════════════════════════════════════════════
// CONTENT MANAGER — LINES AND QUESTIONS DRAFTS (approved 1 Dec 2026, canvas G4). HealSol Admin only.
//   shared/dept_master/{type}/lines/{id} = {items: JSON text (dept/lines.js item shape), st: draft|back|ok, at, by, note, src}
//   Review each checkpoint's drafted lines and knowledge questions: Approve (copies the lines into the Content Manager draft as
//   the checkpoint's items), Edit (wording, Hindi, type, who answers, evidence, options and the right answer), Send back (note).
//   Approved lines go live with the next Publish; publishing stamps linesFrom = the day they apply from, so only facilities
//   whose Day 1 is on or after it get them (dept/lines.js) — a running programme keeps its questions to the end-line.
// ══════════════════════════════════════════════════════════════
var _nlc = { data: {}, sel: null, dept: '', st: 'draft', edit: null };
var NLC_KINDS = [['rec', 'Records show it'], ['obs', 'I can see it'], ['disp', 'Displayed'], ['avail', 'Available & working'], ['know', 'Knows it'], ['do', 'Can do it'], ['use', 'Uses it'], ['client', 'Client confirmed'], ['people', 'Confirmed'], ['sample', 'Sample of 5 records'], ['stock', 'List · in stock'], ['equip', 'List · working'], ['tests', 'List · available'], ['yn', 'List · yes / no'], ['mcq', 'Knowledge question']];
function nlcE(s) { return nmE(s); }
function nlcPath(T) { return 'shared/dept_master/' + T + '/lines'; }
async function nlcLoad(T, force) { if (_nlc.data[T] && !force) return _nlc.data[T]; var d = null; try { d = await fbGet(nlcPath(T)); } catch (e) { d = null; } _nlc.data[T] = d || {}; return _nlc.data[T]; }
function nlcItems(r) { try { return typeof r.items === 'string' ? JSON.parse(r.items) : (r.items || []); } catch (e) { return []; } }
function nlcStats(T) { var D = _nlc.data[T] || {}, s = { lines: 0, q: 0, ok: 0, draft: 0, back: 0, n: 0 };
  Object.keys(D).forEach(function (id) { var r = D[id] || {}, its = nlcItems(r); s.n++; s[r.st || 'draft'] = (s[r.st || 'draft'] || 0) + 1; if (r.st === 'ok' && r.bulk) s.later = (s.later || 0) + 1;
    its.forEach(function (it, k) { if (it.k === 'mcq') s.q++; else if (!NDL_ITEM[it.k] || k === 0 || its[k - 1].g !== it.g) s.lines++; }); }); return s; }
function nlcOpen() { _nm.ui.screen = 'lines'; _nlc.sel = null; _nlc.edit = null; nmBox() && (nmBox().innerHTML = '<div class="nm-empty">Loading drafts…</div>'); var T = _nm.ui.type; Promise.all([nlcLoad(T, true), nlcBunLoad(T)]).then(function () { nmRender(); }); try { window.scrollTo(0, 0); } catch (e) {} }
// HealSol Academy's drafted lines that ship with the app (data/<type>/lines-draft.json = {cp: [item…]}), loaded into review once
var NLC_BUN = { uphc: 'uphc-lines-draft', phc: 'phc-lines-draft', chc: 'chc-lines-draft' }; _nlc.bun = {};
function nlcBunLoad(T) { if (!NLC_BUN[T] || _nlc.bun[T]) return Promise.resolve(_nlc.bun[T] || null); return nfLoadData(NLC_BUN[T]).then(function (d) { _nlc.bun[T] = d || {}; return d; }).catch(function () { _nlc.bun[T] = {}; return null; }); }
function nlcBunNew(T) { var B = _nlc.bun[T] || {}, D = _nlc.data[T] || {}; return Object.keys(B).filter(function (id) { return !D[id] && nmGet(T, id); }); }
function nlcBunHTML(T) { var n = nlcBunNew(T).length; if (!n) return '';
  return '<div class="nlc-bun"><span><b>' + n + ' drafted checkpoint' + (n === 1 ? '' : 's') + ' ready to load</b><small>Drafted by HealSol Academy for clinical review. Loading puts them here as drafts — nothing reaches staff until you approve and publish.</small></span><button type="button" class="nm-btn p" onclick="nlcBunImport()">Load for review ›</button></div>'; }
async function nlcBunImport() {
  var T = _nm.ui.type, ids = nlcBunNew(T), B = _nlc.bun[T] || {}, by = nmBy(), at = scNowIso(), up = {}; if (!ids.length) return;
  ids.forEach(function (id) { up[id] = { items: JSON.stringify(B[id]), st: 'draft', at: at, by: by, src: 'healsol-draft' }; });
  try { await db.ref(nlcPath(T)).update(up); ids.forEach(function (id) { _nlc.data[T][id] = up[id]; }); showToast(ids.length + ' checkpoints loaded for review', 'ok'); nmRender(); }
  catch (e) { showToast('Could not load: ' + e.message, 'err'); }
}
function nlcHTML() {
  var T = _nm.ui.type, D = _nlc.data[T] || {}, S = nlcStats(T), cfg = nmCfg(T), deps = (_nm.base[T] || {}).depts || [];
  if (_nlc.sel) return nlcCpHTML(T, _nlc.sel);
  var ids = Object.keys(D).filter(function (id) { var r = D[id] || {}, c = nmGet(T, id) || {}; return (!_nlc.dept || c.dept === _nlc.dept) && (_nlc.st === 'all' || (_nlc.st === 'later' ? r.st === 'ok' && r.bulk : (r.st || 'draft') === _nlc.st)); }).sort();
  var byDept = {}; Object.keys(D).forEach(function (id) { var c = nmGet(T, id) || {}; byDept[c.dept] = (byDept[c.dept] || 0) + 1; });
  var h = '<div class="nm-top"><div><h1>Lines and questions — ' + nlcE(cfg.short || T.toUpperCase()) + '</h1><small>Drafts to review before staff see them</small></div><button type="button" class="nm-btn" onclick="nmGo(\'list\')">‹ Checkpoints</button></div>'
    + '<div class="nlc-stats"><span><b>' + S.lines + '</b><small>lines drafted</small></span><span><b>' + S.q + '</b><small>questions drafted</small></span><span class="g"><b>' + (S.ok || 0) + '</b><small>checkpoints approved</small></span><span class="a"><b>' + (S.back || 0) + '</b><small>sent back</small></span></div>'
    + '<div class="nlc-chips">' + [['draft', 'To review · ' + (S.draft || 0)], ['later', 'Not reviewed yet · ' + (S.later || 0)], ['back', 'Sent back · ' + (S.back || 0)], ['ok', 'Approved · ' + (S.ok || 0)], ['all', 'All · ' + S.n]].filter(function (p) { return p[0] !== 'later' || S.later; }).map(function (p) { return '<button type="button" class="' + (_nlc.st === p[0] ? 'on' : '') + '" onclick="_nlc.st=\'' + p[0] + '\';nmRender()">' + p[1] + '</button>'; }).join('') + '</div>'
    + '<div class="nlc-chips">' + '<button type="button" class="' + (!_nlc.dept ? 'on' : '') + '" onclick="_nlc.dept=\'\';nmRender()">All departments</button>' + deps.filter(function (d) { return byDept[d.id]; }).map(function (d) { return '<button type="button" class="' + (_nlc.dept === d.id ? 'on' : '') + '" onclick="_nlc.dept=\'' + d.id + '\';nmRender()">' + nlcE(d.name) + ' · ' + byDept[d.id] + '</button>'; }).join('') + '</div>';
  h += nlcBunHTML(T);
  if (S.draft && !nlcBunNew(T).length) h += '<div class="nlc-bun"><span><b>Approve all ' + S.draft + ' drafts now, review later</b><small>They go into the Content Manager draft marked “Not reviewed yet”. Open each one later and approve it again to mark it reviewed. Staff see nothing until Review &amp; publish.</small></span><button type="button" class="nm-btn p" onclick="nlcApproveAll()">Approve all ›</button></div>';
  if (!S.n) return h + '<div class="nm-empty">No drafts yet for ' + nlcE(cfg.short || T) + '. HealSol Academy loads them here department by department.</div>';
  if (!ids.length) return h + '<div class="nm-empty">Nothing here.</div>';
  h += '<div class="nlc-list">' + ids.slice(0, 300).map(function (id) { var r = D[id], c = nmGet(T, id) || {}, its = nlcItems(r), q = its.filter(function (x) { return x.k === 'mcq'; }).length;
    return '<button type="button" class="nlc-row" onclick="_nlc.sel=\'' + nmJ(id) + '\';nmRender();window.scrollTo(0,0)"><span><small>' + nlcE(id + ' · ' + (c.me || '')) + '</small><b>' + nlcE(c.t || '') + '</b><small>' + (its.length - q) + ' line items · ' + q + ' question' + (q === 1 ? '' : 's') + '</small></span>' + nlcSt(r.st, r.bulk) + '</button>'; }).join('') + '</div>';
  return h + (ids.length > 300 ? '<div class="nm-empty">Showing 300 of ' + ids.length + ' — pick a department.</div>' : '');
}
function nlcSt(st, bulk) { st = st || 'draft'; return '<span class="nlc-st ' + (st === 'ok' && bulk ? 'back' : st) + '">' + (st === 'ok' ? (bulk ? 'Approved · not reviewed yet' : 'Approved') : st === 'back' ? 'Sent back' : 'Draft') + '</span>'; }
function nlcRole(T, r) { var R = (nmCfg(T).roles || []).find(function (x) { return x.id === r; }); return R ? R.label : (r || '—'); }
function nlcCpHTML(T, id) {
  var r = (_nlc.data[T] || {})[id] || {}, c = nmGet(T, id) || {}, its = _nlc.edit || nlcItems(r), ed = !!_nlc.edit, ln = 0, qn = 0;
  var h = '<div class="nm-top"><div><h1>' + nlcE(id) + '</h1><small>' + nlcE((c.me || '') + ' · ' + nmDeptName(T, c.dept)) + '</small></div><button type="button" class="nm-btn" onclick="_nlc.sel=null;_nlc.edit=null;nmRender()">‹ All drafts</button></div>'
    + '<div class="nlc-card"><div class="nlc-ch"><b>' + nlcE(c.t || '') + '</b>' + nlcSt(r.st, r.bulk) + '</div><small class="nlc-dim">Checklist: ' + nlcE(c.what || '') + '</small>'
    + (r.note ? '<div class="nlc-note">Sent back: “' + nlcE(r.note) + '”</div>' : '') + '</div>';
  its.forEach(function (it, k) {
    var isQ = it.k === 'mcq', grp = NDL_ITEM[it.k] && k > 0 && its[k - 1].g === it.g && its[k - 1].k === it.k;
    if (isQ) qn++; else if (!grp) ln++;
    var lab = isQ ? 'KNOWLEDGE QUESTION ' + qn : grp ? '' : 'LINE ' + ln + ' · ' + ((NLC_KINDS.find(function (x) { return x[0] === it.k; }) || [0, it.k])[1]).toUpperCase();
    var inp = function (f, v, ph, wide) { return ed ? '<input class="nlc-in' + (wide ? ' w' : '') + '" value="' + nlcE(v || '') + '" placeholder="' + nlcE(ph) + '" onchange="nlcSet(' + k + ',\'' + f + '\',this.value)">' : '<span class="nlc-v">' + (v ? nlcE(v) : '<i>—</i>') + '</span>'; };
    h += '<div class="nlc-card' + (grp ? ' sub' : '') + '">' + (lab ? '<span class="nlc-k">' + lab + '</span>' : '');
    if (NDL_ITEM[it.k] && !grp) h += '<div class="nlc-f"><span>LIST QUESTION · ENGLISH</span>' + inp('g', it.g, 'Are these … ?', 1) + '</div><div class="nlc-f"><span>LIST QUESTION · HINDI</span>' + inp('gh', it.gh, 'हिंदी', 1) + '</div>';
    h += '<div class="nlc-f"><span>' + (NDL_ITEM[it.k] ? 'ITEM' : 'QUESTION') + ' · ENGLISH</span>' + inp('t', it.t, 'English', 1) + '</div><div class="nlc-f"><span>' + (NDL_ITEM[it.k] ? 'ITEM' : 'QUESTION') + ' · HINDI</span>' + inp('h', it.h, 'हिंदी', 1) + '</div>';
    if (!grp) {
      h += '<div class="nlc-2"><div class="nlc-f"><span>ANSWER TYPE</span>' + (ed ? '<select class="nlc-in" onchange="nlcSet(' + k + ',\'k\',this.value)">' + NLC_KINDS.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === it.k ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' : '<span class="nlc-v">' + nlcE((NLC_KINDS.find(function (x) { return x[0] === it.k; }) || [0, it.k])[1]) + '</span>') + '</div>'
        + '<div class="nlc-f"><span>WHO ANSWERS</span>' + (ed ? '<select class="nlc-in" onchange="nlcSet(' + k + ',\'o\',this.value)"><option value="">Anyone on the card</option>' + (nmCfg(T).roles || []).map(function (x) { return '<option value="' + x.id + '"' + (x.id === it.o ? ' selected' : '') + '>' + nlcE(x.label) + '</option>'; }).join('') + '</select>' : '<span class="nlc-v">' + nlcE(it.o ? nlcRole(T, it.o) : 'Anyone on the card') + '</span>') + '</div></div>';
      if (!isQ) h += '<div class="nlc-f"><span>THE CHECKER ASKS TO SEE</span>' + inp('ev', it.ev, 'e.g. Photo of 2 ANC records with Hb values', 1) + '</div>';
      if (!isQ) { var fx = it.fx || {}; h += '<span class="nlc-k">HOW TO FIX THIS LINE — ONE STEP PER LINE</span>' + nlcTa(ed, k, 'fx.f', fx.f, 'Step 1\nStep 2\nStep 3') + nlcTa(ed, k, 'fx.fh', fx.fh, 'हिंदी में चरण')
        + '<div class="nlc-f"><span>TIME IT USUALLY TAKES</span>' + inp('fx.tm', fx.tm, 'e.g. 1 week') + '</div>'; }
    }
    if (isQ) {
      h += '<div class="nlc-2"><div class="nlc-f"><span>TOPIC · ENGLISH</span>' + inp('tp0', (it.tp || [])[0], 'Topic') + '</div><div class="nlc-f"><span>TOPIC · HINDI</span>' + inp('tp1', (it.tp || [])[1], 'विषय') + '</div></div><span class="nlc-k">OPTIONS — THE RIGHT ANSWER IS MARKED ✓</span>'
        + (it.opts || []).map(function (o, j) { var ok = j === +it.a; return '<div class="nlc-opt' + (ok ? ' ok' : '') + '">' + (ed ? '<button type="button" class="nlc-ra' + (ok ? ' on' : '') + '" onclick="nlcSet(' + k + ',\'a\',' + j + ')" aria-label="Right answer">' + (ok ? '✓' : '') + '</button><input class="nlc-in" value="' + nlcE(o[0]) + '" onchange="nlcOpt(' + k + ',' + j + ',0,this.value)"><input class="nlc-in" value="' + nlcE(o[1] || '') + '" placeholder="हिंदी" onchange="nlcOpt(' + k + ',' + j + ',1,this.value)">' : '<span class="nlc-ra' + (ok ? ' on' : '') + '">' + (ok ? '✓' : '') + '</span><span>' + nlcE(o[0]) + (o[1] ? ' <small>· ' + nlcE(o[1]) + '</small>' : '') + '</span>') + '</div>'; }).join('');
      var y = it.y || [], A = it.alt || {};
      h += '<span class="nlc-k">WHY — SHOWN IN THE LEARNING FIX AFTER A WRONG ANSWER</span>' + nlcTa(ed, k, 'y0', y[0], 'Why this is the right answer (English)') + nlcTa(ed, k, 'y1', y[1], 'हिंदी')
        + '<span class="nlc-k">A SECOND QUESTION ON THE SAME TOPIC — ASKED ON THE RE-CHECK</span><div class="nlc-f"><span>QUESTION · ENGLISH</span>' + inp('alt.t', A.t, 'Optional', 1) + '</div><div class="nlc-f"><span>QUESTION · HINDI</span>' + inp('alt.h', A.h, 'हिंदी', 1) + '</div>'
        + (ed ? [0, 1, 2, 3].map(function (j) { var o = (A.opts || [])[j] || ['', ''], ok = A.opts && j === +A.a; return '<div class="nlc-opt' + (ok ? ' ok' : '') + '"><button type="button" class="nlc-ra' + (ok ? ' on' : '') + '" onclick="nlcAlt(' + k + ',\'a\',' + j + ')" aria-label="Right answer">' + (ok ? '✓' : '') + '</button><input class="nlc-in" value="' + nlcE(o[0]) + '" placeholder="Option ' + (j + 1) + '" onchange="nlcAltOpt(' + k + ',' + j + ',0,this.value)"><input class="nlc-in" value="' + nlcE(o[1] || '') + '" placeholder="हिंदी" onchange="nlcAltOpt(' + k + ',' + j + ',1,this.value)"></div>'; }).join('')
          : (A.opts || []).map(function (o, j) { var ok = j === +A.a; return '<div class="nlc-opt' + (ok ? ' ok' : '') + '"><span class="nlc-ra' + (ok ? ' on' : '') + '">' + (ok ? '✓' : '') + '</span><span>' + nlcE(o[0]) + (o[1] ? ' <small>· ' + nlcE(o[1]) + '</small>' : '') + '</span></div>'; }).join(''));
    }
    h += '</div>';
  });
  if (ed) return h + '<div class="nlc-act"><button type="button" class="nm-btn" onclick="_nlc.edit=null;nmRender()">Cancel</button><button type="button" class="nm-btn p" onclick="nlcSaveEdit(\'' + nmJ(id) + '\')">Save the changes</button></div>';
  return h + '<div class="nlc-act"><button type="button" class="nm-btn" onclick="nlcBack(\'' + nmJ(id) + '\')">Send back</button><button type="button" class="nm-btn" onclick="_nlc.edit=nlcItems((_nlc.data[_nm.ui.type]||{})[\'' + nmJ(id) + '\']||{});nmRender()">Edit</button><button type="button" class="nm-btn p" onclick="nlcApprove(\'' + nmJ(id) + '\')">' + (r.st === 'ok' ? (r.bulk ? 'Reviewed — approve ✓' : 'Approved ✓ — approve again') : 'Approve ›') + '</button></div>'
    + '<div class="nlc-note">Approved lines go to staff with the next Publish, for facilities whose Day 1 is on or after that day. A programme already running keeps its questions to the end-line, so its baseline and end-line stay comparable.</div>';
}
function nlcTa(ed, k, f, v, ph) { return '<div class="nlc-f">' + (ed ? '<textarea class="nlc-in w" rows="3" placeholder="' + nlcE(ph) + '" onchange="nlcSet(' + k + ',\'' + f + '\',this.value)">' + nlcE(v || '') + '</textarea>' : '<span class="nlc-v" style="white-space:pre-line">' + (v ? nlcE(v) : '<i>—</i>') + '</span>') + '</div>'; }
function nlcAlt(k, f, v) { var it = _nlc.edit[k]; if (!it) return; it.alt = it.alt || { t: '', h: '', opts: [], a: 0 }; it.alt[f] = v; if (f === 'a') nmRender(); }
function nlcAltOpt(k, j, i, v) { var it = _nlc.edit[k]; if (!it) return; it.alt = it.alt || { t: '', h: '', opts: [], a: 0 }; while (it.alt.opts.length <= j) it.alt.opts.push(['', '']); it.alt.opts[j][i] = v; }
function nlcSet(k, f, v) { var it = _nlc.edit[k]; if (!it) return;
  if (/^fx\./.test(f)) { it.fx = it.fx || {}; it.fx[f.slice(3)] = v; return; } if (f === 'y0' || f === 'y1') { it.y = it.y || ['', '']; it.y[f === 'y0' ? 0 : 1] = v; return; } if (/^alt\./.test(f)) { nlcAlt(k, f.slice(4), v); return; }
  if (f === 'tp0' || f === 'tp1') { it.tp = it.tp || ['', '']; it.tp[f === 'tp0' ? 0 : 1] = v; } else if (f === 'a') { it.a = v; nmRender(); } else if (f === 'k') { it.k = v; nmRender(); } else it[f] = v;
  if (f === 'g' || f === 'gh') { for (var j = k + 1; j < _nlc.edit.length && _nlc.edit[j].k === it.k && NDL_ITEM[it.k]; j++) _nlc.edit[j][f] = v; } }
function nlcOpt(k, j, i, v) { var it = _nlc.edit[k]; if (it && it.opts && it.opts[j]) it.opts[j][i] = v; }
async function nlcWrite(T, id, rec) { var by = nmBy(); rec.at = scNowIso(); rec.by = by; try { await db.ref(nlcPath(T) + '/' + id).update(rec); Object.assign(_nlc.data[T][id], rec); return true; } catch (e) { showToast('Could not save: ' + e.message, 'err'); return false; } }
async function nlcSaveEdit(id) { var T = _nm.ui.type; if (await nlcWrite(T, id, { items: JSON.stringify(_nlc.edit), st: 'draft' })) { _nlc.edit = null; showToast('Saved — still a draft until approved', 'ok'); nmRender(); } }
async function nlcBack(id) {
  var note = typeof scPrompt === 'function' ? await scPrompt('What should change?', '') : window.prompt('What should change?', ''); if (note === null || note === undefined) return;
  var T = _nm.ui.type; if (await nlcWrite(T, id, { st: 'back', note: String(note).slice(0, 300) })) { showToast('Sent back', 'ok'); _nlc.sel = null; nmRender(); }
}
// a draft made ready for the Content Manager: its items without fx, and fix[k] from each line's How to fix (null when a line has no wording / a question no right answer)
function nlcPrep(its) {
  if (!its.length || its.find(function (it) { return !it.t || (it.k === 'mcq' && (!(it.opts || []).length || it.a == null || !(it.opts[+it.a]))); })) return null;
  // How to fix per line goes into the checkpoint's How to fix (fix[k], k = the line's first item, 1-based); a second question needs a right answer and 2+ options
  var fix = {}, clean = its.map(function (it, k) { var c = JSON.parse(JSON.stringify(it)); if (c.fx && (c.fx.f || c.fx.fh)) fix[String(k + 1)] = { w: 'S', f: c.fx.f || '', fh: c.fx.fh || '', e: c.ev || '', eh: '', tm: c.fx.tm || '' }; delete c.fx;
    if (c.alt) { c.alt.opts = (c.alt.opts || []).filter(function (o) { return o && o[0]; }); if (!c.alt.t || c.alt.opts.length < 2 || !c.alt.opts[+c.alt.a]) delete c.alt; }
    if (c.y && !c.y[0] && !c.y[1]) delete c.y; return c; });
  return { items: clean, fix: fix };
}
async function nlcApprove(id) {
  var T = _nm.ui.type, r = (_nlc.data[T] || {})[id] || {}, P = nlcPrep(nlcItems(r));
  if (!P) { showToast('A line has no wording, or a question has no right answer — edit it first', 'err'); return; }
  var ok = await nmSave(T, id, P, 'Lines and questions approved'); if (ok === false) return;
  if (await nlcWrite(T, id, { st: 'ok', note: null, bulk: null })) { showToast(r.bulk ? 'Reviewed ✓' : 'Approved — goes live with the next Publish', 'ok'); _nlc.sel = null; nmRender(); }
}
// approve every draft in one go (1 Dec 2026): they go into the Content Manager draft now and stay marked "Not reviewed yet"
// until someone opens each one and approves it again; nothing reaches staff before Review & publish
async function nlcApproveAll() {
  var T = _nm.ui.type, D = _nlc.data[T] || {}, ids = Object.keys(D).filter(function (id) { var r = D[id] || {}, c = nmGet(T, id) || {}; return (r.st || 'draft') === 'draft' && (!_nlc.dept || c.dept === _nlc.dept); }).sort();
  if (!ids.length) return; var recs = {}, skip = [];
  ids.forEach(function (id) { var P = nlcPrep(nlcItems(D[id])); if (P) recs[id] = P; else skip.push(id); });
  var n = Object.keys(recs).length; if (!n) { showToast('Nothing to approve — each draft needs editing first', 'err'); return; }
  var msg = 'Approve ' + n + ' drafted checkpoint' + (n === 1 ? '' : 's') + ' now and review them later?\n\nThey go into the Content Manager draft, marked "Not reviewed yet". Staff see them only after Review & publish, and only facilities whose Day 1 is after that day.' + (skip.length ? '\n\n' + skip.length + ' need editing first and stay as drafts: ' + skip.slice(0, 5).join(', ') + (skip.length > 5 ? '…' : '') : '');
  var yes = typeof showConfirm === 'function' ? await showConfirm(msg, '✅', 'Approve all', 'Approve ' + n) : window.confirm(msg); if (!yes) return;
  var ok = await nmSaveMany(T, recs, 'Lines and questions approved (' + n + ', to review later)'); if (ok === false) return;
  var up = {}, at = scNowIso(), by = nmBy(); Object.keys(recs).forEach(function (id) { up[id + '/st'] = 'ok'; up[id + '/bulk'] = true; up[id + '/note'] = null; up[id + '/at'] = at; up[id + '/by'] = by; });
  try { await db.ref(nlcPath(T)).update(up); Object.keys(recs).forEach(function (id) { Object.assign(D[id], { st: 'ok', bulk: true, note: null, at: at, by: by }); }); showToast(n + ' approved — marked "Not reviewed yet"', 'ok'); _nlc.st = 'later'; nmRender(); }
  catch (e) { showToast('Could not save: ' + e.message, 'err'); }
}

function nlcAfterTop(h, add) {   // put a block right after the page's top bar (<div class="nm-top">…</div>)
  var i = h.indexOf('<div class="nm-top"'); if (i < 0) return add + h; var re = /<\/?div\b/g, d = 0, m; re.lastIndex = i;
  while ((m = re.exec(h))) { d += m[0] === '<div' ? 1 : -1; if (d === 0) { var e = h.indexOf('>', m.index) + 1; return h.slice(0, e) + add + h.slice(e); } }
  return add + h;
}
// ── wiring ──
(function () {
  if (typeof NM_FIELDS !== 'undefined' && NM_FIELDS.indexOf('linesFrom') < 0) NM_FIELDS.push('linesFrom');
  if (typeof nmRender === 'function') { var oR = nmRender; nmRender = function () { if (_nm.ui.screen === 'lines') { var box = nmBox(); if (box && _nm.base[_nm.ui.type]) { box.innerHTML = nlcHTML(); return; } } return oR.apply(this, arguments); }; }
  if (typeof nmListHTML === 'function') { var oL = nmListHTML; nmListHTML = function () {
    var h = oL.apply(this, arguments), T = _nm.ui.type;
    if (!_nlc.data[T] || (NLC_BUN[T] && !_nlc.bun[T])) { Promise.all([nlcLoad(T), nlcBunLoad(T)]).then(function () { if (_nm.ui.screen === 'list' && (Object.keys(_nlc.data[T] || {}).length || nlcBunNew(T).length)) nmRender(); }); return h; }
    var S = nlcStats(T), nb = nlcBunNew(T).length; if (!S.n && !nb) return h;   // also when HealSol Academy's drafts are waiting to be loaded
    var b = '<button type="button" class="nlc-ban" onclick="nlcOpen()"><span><b>Lines and questions</b><small>' + (S.n ? (S.draft || 0) + ' checkpoints to review · ' + (S.ok || 0) + ' approved · ' + S.lines + ' lines · ' + S.q + ' questions' : '') + (nb ? (S.n ? ' · ' : '') + nb + ' drafted checkpoints ready to load' : '') + '</small></span><span>' + (S.n ? 'Review ›' : 'Open ›') + '</span></button>';
    return nlcAfterTop(h, b); }; }
  // publishing stamps the day the lines apply from (facilities whose Day 1 is on or after it get them)
  if (typeof nmPublish === 'function') { var oP = nmPublish; nmPublish = async function (T, note) {
    try { var recs = {}, from = nmTomorrow(); nmAll(T).forEach(function (c) { if (ndlIsLines(c.items) && !c.linesFrom) recs[c.id] = { linesFrom: from }; });
      if (Object.keys(recs).length) await nmSaveMany(T, recs, 'Lines apply from ' + from); } catch (e) { console.warn('[NLC] stamp', e); }
    return oP.apply(this, arguments); }; }
})();
