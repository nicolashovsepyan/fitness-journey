/* ============================================================
   UPDATES YOU CAN SEE.
   One module for every page (index.html and dashboard.html), so an
   update reads the same everywhere:

     a new version arrived  → an "Update ready" bar with a Refresh button,
                              and a "What changed" tap-down. Nothing reloads
                              under you, and the button is always in reach.
     you refreshed          → "Updated" with one short line, once.

   What changed comes from whatsnew.json at the site root. Every release
   bumps its `version` and puts the newest line first. Self-contained
   (its own styles) because the two pages share no stylesheet.

   THE BAR STAYS SMALL ON PURPOSE. The changelog is written long; a note
   can run a full paragraph. Poured into a fixed bar that grows with its
   text, a long note pushed the Refresh button off the screen with no way
   to scroll to it. So the bar now shows ONE short line per change, folded
   away behind a tap, in a panel that scrolls on its own. The Refresh
   button sits in a header row that never moves.
   ============================================================ */
import { t, isFr } from './i18n.js';
const SEEN = 'fj.seenVersion';

/* the change notes in the reader's language (whatsnew.json may carry notes_fr) */
const notesOf = w => (isFr() && w?.notes_fr?.length ? w.notes_fr : w?.notes) || [];
/* ONE SHORT LINE from a note: its first sentence, capped. The changelog is
   written long for the record; the banner shows a line you can scan. */
const oneLine = s => {
  const txt = String(s || '').replace(/\s+/g, ' ').trim();
  const stop = txt.search(/\.(\s|$)/);                 // end of the first sentence
  let line = stop > 0 ? txt.slice(0, stop) : txt;
  if (line.length > 90) line = line.slice(0, 88).trimEnd() + '…';
  return line;
};
const headline = w => oneLine(notesOf(w)[0]);          // the single line for a collapsed bar
const bullets = (w, max = 15) => notesOf(w).slice(0, max).map(oneLine).filter(Boolean);

/* the version this page is RUNNING (through the offline cache), and the
   one on the site RIGHT NOW (?live skips the cache, see build-sw.mjs) */
async function whatsNew(live = false) {
  try { const r = await fetch(live ? `whatsnew.json?live=${Date.now()}` : 'whatsnew.json', { cache: 'no-store' }); if (r.ok) return await r.json(); } catch (e) {}
  return null;
}
export async function runningVersion() { return (await whatsNew())?.version || ''; }

/* IS THERE A NEWER VERSION ON THE SITE? Asked on every open and every
   return to the app, not only when the background updater happens to
   announce one (a home-screen app can miss that and sit on an old build).
   canShow() lets a page hold the bar back, e.g. during a workout. */
let lastCheck = 0;
/* THE VERSION THIS PAGE IS ACTUALLY RUNNING, which is not always what
   the cache says. The check compared "cached" against "live", and that
   only means something on a page a service worker controls. The coach
   console registers none, so both fetches hit the same server, the two
   versions were always equal, and the bar could never fire there - you
   had to reload and hope. Remembering what the page loaded with answers
   it on any page: if the site is now serving something else, there is
   something else to take. */
let loaded = null;
export async function checkForUpdate({ manual = false, canShow = () => true } = {}) {
  if (!manual && Date.now() - lastCheck < 60000) return false;
  lastCheck = Date.now();
  const [now, live] = await Promise.all([whatsNew(), whatsNew(true)]);
  if (loaded == null) loaded = now?.version || live?.version || null;
  const newer = !!(live?.version && (
    (now?.version && live.version !== now.version) ||      /* a cache is holding an old build */
    (loaded && live.version !== loaded)));                  /* or the site moved under us */
  if (newer) { try { (await navigator.serviceWorker?.getRegistration())?.update(); } catch (e) {} }
  if (newer && canShow()) updateReady(live);
  else if (manual) toast(newer ? t('An update is ready. Finish your workout, then refresh.') : t("You're on the latest version ({v}).", { v: now?.version || t('this one') }));
  return newer;
}
/* after a check, the same check every time the app comes back to the front */
export function watchForUpdates(canShow) {
  checkForUpdate({ canShow });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkForUpdate({ canShow }); });
  /* AND WHILE YOU ARE SITTING ON THE PAGE. It asked on open and on coming
     back to the front, which means a release that lands while the page is
     in front of you goes unannounced until you leave and return. Every
     minute, only while visible; checkForUpdate throttles itself to the
     same minute, so a tab switch and a tick never both pay for it. */
  setInterval(() => { if (!document.hidden) checkForUpdate({ canShow }); }, 60000);
}
function toast(text) {
  style();
  document.getElementById('fjUpdToast')?.remove();
  const el = document.createElement('div'); el.id = 'fjUpdToast'; el.className = 'fj-upd done';
  el.innerHTML = `<div class="row"><span class="tx"><b>${esc(text)}</b></span></div>`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 3500);
}
/* Refresh = take the new version for real: ask the service worker to fetch
   it, wait (briefly) until it is in charge, then reload onto it. */
async function refreshNow(btn) {
  if (btn) { btn.disabled = true; btn.textContent = t('Updating…'); }
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.update();
      if (reg.installing || reg.waiting) {
        await new Promise(r => { const t = setTimeout(r, 6000); navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(t); r(); }, { once: true }); });
      }
    }
  } catch (e) {}
  location.reload();
}
function style() {
  if (document.getElementById('fj-upd-style')) return;
  const st = document.createElement('style'); st.id = 'fj-upd-style';
  st.textContent = `
  .fj-upd { position: fixed; left: 12px; right: 12px; top: calc(10px + env(safe-area-inset-top)); z-index: 200; max-width: 520px; margin: 0 auto;
    display: flex; flex-direction: column; padding: 10px 10px 10px 14px; border-radius: 18px;
    background: #1E232A; color: #ECEFF3; border: 1.5px solid rgba(255,95,162,.6); box-shadow: 0 0 26px rgba(255,95,162,.28), 0 10px 30px rgba(0,0,0,.5);
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif; animation: fjUpdIn .25s ease-out;
    max-height: calc(100vh - 24px - env(safe-area-inset-top) - env(safe-area-inset-bottom)); }
  .fj-upd .row { display: flex; align-items: center; gap: 12px; }
  .fj-upd .tx { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .fj-upd b { font-size: 15px; } .fj-upd small { color: #A9B2BC; font-size: 12.5px; margin-top: 2px; line-height: 1.3; display: block; }
  .fj-upd button.go { flex: none; background: #3ECBA8; color: #0C1512; border: none; border-radius: 12px; padding: 11px 16px; font-size: 15px; font-weight: 700; cursor: pointer; }
  .fj-upd button.x { flex: none; background: none; border: none; color: #858E99; font-size: 16px; padding: 6px; cursor: pointer; }
  .fj-upd button.toggle { align-self: flex-start; background: none; border: none; color: #A9B2BC; font-size: 13px; font-weight: 600; padding: 9px 2px 3px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
  .fj-upd button.toggle .caret { transition: transform .2s ease; font-size: 11px; }
  .fj-upd button.toggle[aria-expanded="true"] .caret { transform: rotate(180deg); }
  .fj-upd ul.notes { list-style: none; margin: 6px 0 2px; padding: 0 2px 0 0; max-height: min(46vh, 320px); overflow-y: auto; -webkit-overflow-scrolling: touch; }
  .fj-upd ul.notes li { color: #C7CED6; font-size: 13px; line-height: 1.45; padding: 6px 0 6px 15px; position: relative; border-top: 1px solid rgba(255,255,255,.06); }
  .fj-upd ul.notes li:first-child { border-top: none; }
  .fj-upd ul.notes li::before { content: "•"; position: absolute; left: 2px; color: #FF5FA2; }
  .fj-upd.done { border-color: rgba(62,203,168,.6); box-shadow: 0 0 26px rgba(62,203,168,.25), 0 10px 30px rgba(0,0,0,.5); }
  @keyframes fjUpdIn { from { opacity: 0; transform: translateY(-12px); } to { opacity: 1; transform: none; } }`;
  document.head.appendChild(st);
}

/* a new version is on the phone: say so, and let them take it. The bar is
   just the title and the Refresh button; the changes fold away behind a tap
   and scroll on their own, so the button is never pushed out of reach. */
export async function updateReady(known) {
  if (document.getElementById('fjUpd')) return;
  const w = known || await whatsNew(true) || await whatsNew();
  style();
  const list = bullets(w);
  const el = document.createElement('div'); el.id = 'fjUpd'; el.className = 'fj-upd';
  el.innerHTML = `<div class="row">
      <span class="tx"><b>${t('Update ready')}</b></span>
      <button class="go">${t('Refresh')}</button>
      <button class="x" aria-label="${t('Later')}">✕</button>
    </div>${list.length ? `
    <button class="toggle" aria-expanded="false">${t('What changed')} <span class="caret">▾</span></button>
    <ul class="notes" hidden>${list.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}`;
  el.querySelector('.go').addEventListener('click', e => refreshNow(e.currentTarget));
  el.querySelector('.x').addEventListener('click', () => el.remove());
  const tg = el.querySelector('.toggle');
  if (tg) tg.addEventListener('click', () => {
    const ul = el.querySelector('ul.notes');
    const open = tg.getAttribute('aria-expanded') === 'true';
    tg.setAttribute('aria-expanded', open ? 'false' : 'true');
    ul.hidden = open;
  });
  document.body.appendChild(el);
}

/* after a refresh: say what changed in one line, once per version */
export async function announceUpdate() {
  const w = await whatsNew(); if (!w?.version) return;
  let seen = null; try { seen = localStorage.getItem(SEEN); localStorage.setItem(SEEN, w.version); } catch (e) {}
  if (!seen || seen === w.version) return;          // first visit, or nothing new
  style();
  const el = document.createElement('div'); el.className = 'fj-upd done';
  el.innerHTML = `<div class="row"><span class="tx"><b>${t('Updated ✓')}</b><small>${esc(headline(w) || t('You have the latest version.'))}</small></span><button class="x" aria-label="${t('Close')}">✕</button></div>`;
  el.querySelector('.x').addEventListener('click', () => el.remove());
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 7000);
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
