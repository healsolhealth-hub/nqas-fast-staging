// NQAS | FAST service worker — made by app/build.js (do not edit site/sw.js; edit app/pwa/sw.js).
// • The page (index.html): the latest when the network answers within 1.5 s; otherwise the saved copy opens at once and
//   the latest is saved in the background for next time (offline: the app opens and says it cannot reach the server).
// • assets/… (name carries a content hash, never changes): cache first; a new build only downloads changed blocks.
// • Fixed-version libraries from gstatic (Firebase SDK) and cdnjs / jsdelivr / unpkg (jsPDF …): cache first.
// • Nothing else is touched: Firebase database / sign-in / functions, App Check, Razorpay, WhatsApp, the card page.
// Emergency switch: open the app with ?nosw=reset (removes this worker and its caches on that phone), or publish a sw.js
// that only unregisters itself.
const BUILD = "88a2afdfe14b";
const ASSETS = [
 "assets/data-sc-bl-data.6ea4835e81.js",
 "assets/data-sc-days.f202fca2e5.js",
 "assets/data-sc-gap-names.c79f39fc35.js",
 "assets/data-sc-kq-extra.6f7a99fbe2.js",
 "assets/data-sc-line-cards.11d4444c9d.js",
 "assets/dept-admin.ee8d5ffab0.js",
 "assets/dept-cards-sc.21736ca283.css",
 "assets/dept-cards-sc.cafc603ab0.js",
 "assets/dept-content.c8943fb353.js",
 "assets/dept-core.4ed6e40053.css",
 "assets/dept-core.6bd6b40939.js",
 "assets/dept-day-result.a027d65bec.js",
 "assets/dept-grad.1ac7433c09.js",
 "assets/dept-grad.c07401b26c.css",
 "assets/dept-impl-lines.825c6af961.js",
 "assets/dept-lines-cm.115b9066b9.js",
 "assets/dept-lines.9feb9739cb.js",
 "assets/dept-master-ui.e493849b6c.js",
 "assets/dept-master.1ceca8c5a8.css",
 "assets/dept-master.8cc7ea5f67.js",
 "assets/dept-perf.8cb12ed429.js",
 "assets/dept-plan.e35a7f99c9.js",
 "assets/dept-review.a98793a901.js",
 "assets/dept-screens-sc.1783d6a9dc.js",
 "assets/dept-screens-sc.b8248f33de.css",
 "assets/dept-screens.6a89bece8e.js",
 "assets/dept-screens.8f4cf7bb17.css",
 "assets/dept-sessions.c2c5ea0620.js",
 "assets/dept-setup-start.4df98f42e2.js",
 "assets/dept-summary.5fb8e55baf.js",
 "assets/dept-unlock.122201474a.js",
 "assets/sc-baseline-review.0cd3948adf.js",
 "assets/sc-baseline-review.28bef89449.css",
 "assets/sc-baseline7.0ab61d3bd5.js",
 "assets/sc-bl-after.c9a0641194.js",
 "assets/sc-bl-after.d13fc6ac6d.css",
 "assets/sc-bl-items.efffbce821.js",
 "assets/sc-bl-simple.bb93615857.css",
 "assets/sc-bl-simple.f37ba46aef.js",
 "assets/sc-build1.176238c84a.js",
 "assets/sc-build2.118cdbf810.js",
 "assets/sc-build2.fd375df603.css",
 "assets/sc-champion-verify.6be0e5d069.js",
 "assets/sc-champions.9c7a2bf6af.js",
 "assets/sc-champions.e1ab6daa4b.css",
 "assets/sc-checklist.f5e8f6206b.js",
 "assets/sc-checks-lm.b45fb9a469.js",
 "assets/sc-checks-multi.3c202ef05a.js",
 "assets/sc-checks.1cbb9ddd79.js",
 "assets/sc-checks.557cd00822.css",
 "assets/sc-compliance.362c001bac.js",
 "assets/sc-cp-master.c533185d48.js",
 "assets/sc-cp-progress.02e5f35df1.js",
 "assets/sc-cross-cutting.74584f8128.js",
 "assets/sc-day-placement.b8f73a27ff.js",
 "assets/sc-district.63f86601f9.js",
 "assets/sc-endline.3a0c2b5e18.css",
 "assets/sc-endline.d2f4ae3440.js",
 "assets/sc-fadm.386da48b04.css",
 "assets/sc-fadm.d5bb320d78.js",
 "assets/sc-gaps-fac.1edada7ed1.js",
 "assets/sc-gaps.8a4a1631c2.js",
 "assets/sc-graduation.2d4cb1b4d3.js",
 "assets/sc-healsol-view.fdd1503355.js",
 "assets/sc-hierarchy.4d51074fef.js",
 "assets/sc-how-to-fix.7dbba620cc.js",
 "assets/sc-impl-fix.5744d11260.css",
 "assets/sc-impl-fix.8fa85e9060.js",
 "assets/sc-implementation.d8e703e421.js",
 "assets/sc-laptop.3b958233dd.css",
 "assets/sc-laptop.fefcdcaa9c.js",
 "assets/sc-linked-checks.0eddd56dc9.js",
 "assets/sc-links.6dc1f8ad67.js",
 "assets/sc-links.e145d9c6bb.css",
 "assets/sc-login-3tier.2facd72da9.js",
 "assets/sc-looks-met.c2aaaff056.js",
 "assets/sc-perf.1a028d2c56.js",
 "assets/sc-phases.07a2a34a96.css",
 "assets/sc-phases.2021c127c1.js",
 "assets/sc-pkg-team.0b2f8f6d22.js",
 "assets/sc-plan-wa.6779c88a70.js",
 "assets/sc-prep-lists.f656ff32b2.js",
 "assets/sc-readiness.6cf4731cfe.js",
 "assets/sc-review-fix.39ac8e8621.js",
 "assets/sc-review-inbox.82f8798758.js",
 "assets/sc-review.ca7ae5e6eb.js",
 "assets/sc-sc-screens.bbdd13e235.js",
 "assets/sc-setup-start.5b2cf96864.js",
 "assets/sc-staff-app.4f4b2c6a3d.css",
 "assets/sc-staff-app.5d42e9ccc5.js",
 "assets/sc-state-admin.d8bd2d7be4.js",
 "assets/sc-summary.15830c67e5.js",
 "assets/sc-today-impl.1b634cd4f6.css",
 "assets/sc-today-impl.a975b6cbcb.js",
 "assets/sc-v2-core.9d284d4392.js",
 "assets/sc-v2.003473bc68.css",
 "assets/sc-week-plan.0c222ce7f8.js",
 "assets/shared-accountant.a3886b11ca.js",
 "assets/shared-assess.6bb98caf3a.js",
 "assets/shared-assess.a09970a869.css",
 "assets/shared-back-steps.e2d664b3e4.js",
 "assets/shared-bankpay.9b74de7822.css",
 "assets/shared-bankpay.dfa3d0f99e.js",
 "assets/shared-base.5275096455.css",
 "assets/shared-biz-dash.6781dbeb60.js",
 "assets/shared-biz-dash.c8831fea1d.css",
 "assets/shared-biz-report.7d0c383ae8.js",
 "assets/shared-blgate.6fae3d3841.js",
 "assets/shared-brand.44ad137323.js",
 "assets/shared-business-ind.0814bee156.js",
 "assets/shared-business-ind.d97663522b.css",
 "assets/shared-cert-design.0c4a163fe2.js",
 "assets/shared-cert.3b1db0651a.css",
 "assets/shared-cert.8c83cc40b9.js",
 "assets/shared-content-shell.afbafa0c3e.css",
 "assets/shared-content-shell.ba4570feab.js",
 "assets/shared-dashboards.451b659e65.js",
 "assets/shared-dashboards.9030b996af.css",
 "assets/shared-day-score.6043d84372.js",
 "assets/shared-demo.f28f4a1c7f.js",
 "assets/shared-enquiries.74bbb71fbb.js",
 "assets/shared-fac-page.2eaadf43f1.js",
 "assets/shared-fac-page.7d7df7d9b9.css",
 "assets/shared-fac-ready.d54ea4bd70.js",
 "assets/shared-fac-sc.5e2a4ee502.js",
 "assets/shared-freebl.5fc4b02137.js",
 "assets/shared-gaps-dept.89d6b59635.js",
 "assets/shared-gaps-over.401fe5cc46.js",
 "assets/shared-gaps.cad5dbb35b.css",
 "assets/shared-gaps.e6d503080e.js",
 "assets/shared-getapp.8fe42b80ef.js",
 "assets/shared-hide-demo-ui.4b2f5a9239.js",
 "assets/shared-hindi-admin.a43e18db13.js",
 "assets/shared-hindi-dom.55b2b08697.js",
 "assets/shared-hindi-ui.7ecff00c3d.js",
 "assets/shared-hs-home.2c03a3d300.js",
 "assets/shared-hs-home.f2fa190596.css",
 "assets/shared-hs-levels.2117a9af17.js",
 "assets/shared-hs-pages.69e3f4fdd7.js",
 "assets/shared-hs-people.22bce8cd3f.js",
 "assets/shared-hs-people.27b03a54f6.css",
 "assets/shared-hs-roles.d381b3e930.js",
 "assets/shared-hs-settings.f1365f98fb.js",
 "assets/shared-impact.4b45f1ae2f.js",
 "assets/shared-impact.9f685a8c4f.css",
 "assets/shared-implstart.72f9a99a9d.js",
 "assets/shared-invoices.02ba7a9c9b.js",
 "assets/shared-join.13e5c49a16.js",
 "assets/shared-join.dc1f2976b7.css",
 "assets/shared-launch.8c644d0f13.js",
 "assets/shared-learn.c204077d11.js",
 "assets/shared-learn.eebfd50660.css",
 "assets/shared-network.94d6243f4b.js",
 "assets/shared-network.c25d17de81.css",
 "assets/shared-offers.34751fff03.js",
 "assets/shared-one-login.772ed79108.css",
 "assets/shared-one-login.973a9e8d61.js",
 "assets/shared-one-ui.1b4350b497.css",
 "assets/shared-one-ui.c255a0db58.js",
 "assets/shared-otp.dfe8af10c9.js",
 "assets/shared-outreach.3cada6cb6d.js",
 "assets/shared-outreach.e0668554d1.css",
 "assets/shared-paylinks-admin.91e860033b.js",
 "assets/shared-payments.12fb4e5a71.js",
 "assets/shared-paypage.48e914e699.css",
 "assets/shared-paypage.65f124fc1e.js",
 "assets/shared-pdf-reports.1d3126482f.js",
 "assets/shared-pdf.105ae69b9e.js",
 "assets/shared-play-access.51b22d1220.js",
 "assets/shared-play-brand.5ff1546d4a.js",
 "assets/shared-play.cb2e293f2e.js",
 "assets/shared-profile.be420dea99.css",
 "assets/shared-profile.ff699e6130.js",
 "assets/shared-promos.43b6cab7b7.js",
 "assets/shared-push.827fb3f07d.js",
 "assets/shared-qi-start.0c0a500d2c.js",
 "assets/shared-qi-start.2220ec1eff.css",
 "assets/shared-qimove.d9cef5b7f6.js",
 "assets/shared-registration.6833f0a40c.js",
 "assets/shared-registry.0152bb4061.css",
 "assets/shared-registry.72dac0b0a1.js",
 "assets/shared-reports.69da7fca0e.js",
 "assets/shared-review-fixes.28779750cd.js",
 "assets/shared-review-fixes.c5ae88ebba.css",
 "assets/shared-sc-content.4dd2befa79.css",
 "assets/shared-sc-content.9d0c48a318.js",
 "assets/shared-sc-draft.466c562e6a.js",
 "assets/shared-sc-lines.8614761492.css",
 "assets/shared-sc-lines.acc0e5e845.js",
 "assets/shared-secure.8c84b1a149.js",
 "assets/shared-settings-panels.265369271f.js",
 "assets/shared-settings-panels.bdc5b8ccfb.css",
 "assets/shared-share-app.9c035136ef.css",
 "assets/shared-share-app.af6377867d.js",
 "assets/shared-startdate.643905932c.js",
 "assets/shared-tourcodes.07053f7204.js",
 "assets/shared-trainings.6d7b64105f.js",
 "assets/shared-verifylinks.edc7c8a884.js",
 "assets/shared-vocab.22993a26fc.js",
 "assets/shared-whatsapp.a1352a77c3.js",
 "assets/types-settings.7241570a21.js",
 "assets/vendor-poppins-font.0ea9314335.css",
 "assets/vendor-qrcode.fabb956c75.js",
 "icons/apple-touch-icon.png",
 "icons/icon-192.png",
 "icons/icon-512.png",
 "icons/icon-maskable-512.png",
 "icons/play-qr.png",
 "icons/qi-apple-touch-icon.png",
 "icons/qi-icon-192.png",
 "icons/qi-icon-512.png",
 "icons/qi-icon-maskable-512.png",
 "icons/qi-logo.jpg",
 "manifest.webmanifest"
];
const KEEP = [
 "assets/data-chc-checklist.1d22f2ed41.json",
 "assets/data-chc-fix.ad0f694a2c.json",
 "assets/data-chc-hindi.fa7c99a1ef.json",
 "assets/data-chc-lines-draft.840f53d7df.json",
 "assets/data-dept-gap-names.760a2d584e.json",
 "assets/data-phc-checklist.0f179b7980.json",
 "assets/data-phc-fix.4875d574ef.json",
 "assets/data-phc-hindi.32c71d43c3.json",
 "assets/data-phc-lines-draft.67dd147e2a.json",
 "assets/data-sc-checkpoints.faf119347a.js",
 "assets/data-sc-how-to-fix.370427c0e7.js",
 "assets/data-uphc-checklist.09cb37887b.json",
 "assets/data-uphc-fix.a1e44c80ea.json",
 "assets/data-uphc-hindi.29e9e07d2c.json",
 "assets/data-uphc-lines-draft.220acfe67b.json",
 "assets/font-58dba357cb.woff2",
 "assets/font-6b986471df.woff2",
 "assets/font-7d93459d86.woff2",
 "assets/font-9338e65fc0.woff2",
 "assets/font-cd36de204a.woff2",
 "assets/font-de10eb6f1f.woff2",
 "assets/font-f018c9ad67.woff2",
 "assets/font-f4e80d9dfd.woff2",
 "assets/vendor-pdf-fonts.d24cedb333.js",
 "assets/vendor-sign-font.245deebf21.js"
];   // data, fonts and on-demand scripts: not downloaded at install, but not thrown away while still used
const STATIC = 'nqf-static', PAGES = 'nqf-pages', LIBS = 'nqf-libs';
const LIB_RE = /^https:\/\/(www\.gstatic\.com\/firebasejs\/\d+\.\d+\.\d+\/|cdnjs\.cloudflare\.com\/ajax\/libs\/[^/]+\/\d[^/]*\/|cdn\.jsdelivr\.net\/npm\/[^/]+@\d[^/]*\/|unpkg\.com\/[^/]+@\d[^/]*\/)/;
const scopeUrl = p => new URL(p, self.registration.scope).href;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(STATIC), have = new Set((await c.keys()).map(r => r.url));
    // only what this build adds; a failed download is retried on first use
    await Promise.all(ASSETS.map(scopeUrl).filter(u => !have.has(u)).map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keep = new Set(ASSETS.concat(KEEP).map(scopeUrl)), c = await caches.open(STATIC);
    await Promise.all((await c.keys()).filter(r => !keep.has(r.url)).map(r => c.delete(r)));   // blocks of older builds
    const names = await caches.keys();
    await Promise.all(names.filter(n => [STATIC, PAGES, LIBS].indexOf(n) < 0).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function networkFirstPage(req, ev) {
  // The newest page if the network answers within 1.5 s; otherwise the saved copy opens at once and the new page
  // is saved in the background for the next opening (6 Nov 2026 — was: wait up to 6 s on a weak signal).
  const c = await caches.open(PAGES), key = scopeUrl('./');
  const net = fetch(req).then(res => { if (res && res.ok && res.type === 'basic') c.put(key, res.clone()); return res; });
  const hit = await c.match(key);
  if (!hit) return net;                                   // first opening on this phone: wait for the network
  if (ev) ev.waitUntil(net.catch(() => {}));              // keep the background update alive
  try { return await Promise.race([net, new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 1500))]); }
  catch (err) { return hit; }
}
async function cacheFirst(name, req) {
  const c = await caches.open(name), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
  return res;
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url), scope = new URL(self.registration.scope);
  if (url.origin === scope.origin && url.pathname.startsWith(scope.pathname)) {
    const rel = url.pathname.slice(scope.pathname.length);
    if (rel === '' || rel === 'index.html') { if (url.searchParams.has('cert') || url.searchParams.has('impact')) return; e.respondWith(networkFirstPage(req, e)); return; }   // the app page (Verify links: plain network)
    if (rel.startsWith('assets/')) { e.respondWith(cacheFirst(STATIC, req)); return; }
    return;                                             // manifest, icons, app-inline.html …: normal network
  }
  if (LIB_RE.test(req.url)) e.respondWith(cacheFirst(LIBS, req));
});

// ── Push notifications (4 Nov 2026): messages come from the server (functions/push.js) as data {title, body, url, tag} ──
self.addEventListener('push', e => {
  let d = {}; try { const j = e.data ? e.data.json() : {}; d = j.data || j.notification || j || {}; } catch (x) { try { d = { body: e.data.text() }; } catch (y) {} }
  const title = d.title || 'NQAS | FAST';
  e.waitUntil(self.registration.showNotification(title, { body: d.body || '', tag: d.tag || 'nqf', renotify: true, icon: scopeUrl('icons/icon-192.png'), badge: scopeUrl('icons/icon-192.png'), data: { url: d.url || scopeUrl('./') } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = (e.notification.data && e.notification.data.url) || scopeUrl('./');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) return c.focus(); }
    return self.clients.openWindow ? self.clients.openWindow(url) : null; }));
});
