/* ============================================================
   SCREEN — BEGINNER HOME.
   One question answered above the fold: what do I do today?
   Then the four habit checkboxes, then the week at a glance.

   Everything else (choosing, editing, swapping) is deliberately
   pushed down or out. He should never have to decide anything.
   ============================================================ */
import { store, dayKey } from '../store.js';
import { BEGINNER_SESSIONS } from '../data/sessions-beginner.js';
import {
  PROGRAM, HABITS, DAY_LABEL, DAY_IMG, weekDates, workoutsDone, habitCount,
  weekStreak, didSessionThisWeek, todaysSession, nextTrainingDay,
  scheduleId, beginnerPlan,
  strengthDone, strengthTotal, mobilityDone, mobilityTotal,
} from '../beginner.js';
import { planMinutes } from '../core/resolve.js';
import { USERS, activeUser, switchUser } from '../users.js';
import { weeklyPromptDue } from '../coach.js';
import { isInstalled, canPromptInstall, promptInstall, installGuidance, onInstallStateChange,
         iconChoices, chosenIconId, applyIcon, restoreIcon } from '../install.js';

export function renderBHome(host, { onOpenDay, onOpenSummary, onOpenHistory }) {
  function draw() {
    const week = store.programWeek();
    const today = todaysSession();
    const next = todaysSession() ? null : nextTrainingDay();
    const done = workoutsDone(0);
    const h = habitCount(0);
    const streak = weekStreak();
    const todayHabits = store.getHabits();
    const dates = weekDates(0);
    const todayKey = dayKey();

    const todayDone = today && didSessionThisWeek(today.sessionId);
    const heroSession = today ? BEGINNER_SESSIONS[today.sessionId] : null;
    const heroPlan = today ? beginnerPlan(today.sessionId, { week }) : null;
    const heroActive = heroPlan ? heroPlan.blocks.filter(b => !b.skipped) : [];
    const heroMins = heroPlan ? planMinutes(heroPlan, heroActive) : 0;

    host.innerHTML = `
      <div class="screen fade-in bgn">

        <div class="topbar" style="margin-bottom:12px;">
          <div><h1 style="margin:0;">Hi, ${activeUser().name.split(' ')[0]}</h1>
            <div class="sub">${PROGRAM.name} · week ${week}</div></div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button class="gear" id="historyBtn" title="My history">📈</button>
            <button class="gear" id="summaryBtn" title="My week">📊</button>
            <button class="gear" id="settingsBtn" title="Settings">⚙</button>
          </div>
        </div>

        ${week <= PROGRAM.introWeeks ? `
          <div class="callout soft"><span class="ico">🌱</span><span class="txt">
            <b>Week ${week} of ${PROGRAM.introWeeks} — easing in.</b> The last pair sits out for now.
            It gets added in week ${PROGRAM.introWeeks + 1}. Turning up for the 2 lifting days is the whole job right now.
          </span></div>` : ''}

        ${weeklyPromptDue() ? `<div class="callout act" id="weeklyNudge"><span class="ico">📤</span><span class="txt">
          Your weekly summary is ready — tap to send it to your coach.</span></div>` : ''}

        ${installBanner()}

        <!-- TODAY -->
        ${today ? `
          <div class="today-card img ${todayDone ? 'done' : ''}" id="todayCard" style="--img:url('${DAY_IMG[today.sessionId] || ''}')">
            <div class="tc-inner">
              <div class="tc-tag">${todayDone ? '✓ Done today' : "Today's workout"}</div>
              <div class="tc-name">${heroSession.name}</div>
              <div class="tc-meta">${heroActive.length} block${heroActive.length > 1 ? 's' : ''} · about ${heroMins} min</div>
              <div class="tc-go">${todayDone ? 'Look at it again ›' : 'Start workout ›'}</div>
            </div>
          </div>`
        : `
          <div class="today-card img rest" style="--img:url('${next ? (DAY_IMG[next.sessionId] || '') : ''}')">
            <div class="tc-inner">
              <div class="tc-tag">Today</div>
              <div class="tc-name">Rest day</div>
              <div class="tc-meta">${next ? `Next: ${BEGINNER_SESSIONS[next.sessionId].name}, ${next.inDays === 1 ? 'tomorrow' : DAY_LABEL[next.date.getDay()]}` : ''}</div>
              <div class="tc-go soft">Still get your walk in ›</div>
            </div>
          </div>`}

        <!-- HABITS -->
        <div class="section-title">Today's four</div>
        <div class="habits">
          ${HABITS.map(x => `
            <button class="habit ${todayHabits[x.id] ? 'on' : ''}" data-habit="${x.id}">
              <span class="box">${todayHabits[x.id] ? '✓' : ''}</span>
              <span class="lbl">${x.label}${x.note ? `<em>${x.note}</em>` : ''}</span>
            </button>`).join('')}
        </div>
        <div class="habit-foot">${PROGRAM.longWalk}</div>

        <!-- WEEK STRIP -->
        <div class="section-title">This week</div>
        <div class="streak-card">
          <div class="sc-top">
            <div><div class="sc-big">${streak}</div><div class="sc-lbl">week streak</div></div>
            <div class="sc-right">
              <div class="sc-row"><span>Lifts</span><b>${strengthDone(0)} / ${strengthTotal()}</b></div>
              <div class="sc-row"><span>Mobility</span><b>${mobilityDone(0)} / ${mobilityTotal()}</b></div>
              <div class="sc-row"><span>Habits</span><b>${h.pct}%</b></div>
              <div class="sc-row"><span>Sport</span><b>${h.sport ? '✓' : '–'}</b></div>
            </div>
          </div>
          <div class="daystrip">
            ${dates.map(d => {
              const x = store.getHabits(d);
              const n = HABITS.filter(k => k.daily).filter(k => x[k.id]).length;
              const dt = new Date(d + 'T00:00:00');
              const future = d > todayKey;
              return `<div class="ds ${d === todayKey ? 'now' : ''} ${future ? 'future' : ''}">
                <span class="dl">${DAY_LABEL[dt.getDay()][0]}</span>
                <span class="dd n${n}">${future ? '' : n === 3 ? '★' : n || ''}</span></div>`;
            }).join('')}
          </div>
        </div>

        <!-- THE WEEK: 2 lifting days + 2 mobility days -->
        <div class="section-title">Your week</div>
        ${PROGRAM.week.map((d, i) => {
          const s = BEGINNER_SESSIONS[d.sessionId];
          const dn = didSessionThisWeek(d.sessionId);
          const isToday = today && today.sessionId === d.sessionId;
          return `
            <div class="week-day img ${dn ? 'done' : ''} ${isToday ? 'today' : ''}" data-day="${d.sessionId}" style="--img:url('${DAY_IMG[d.sessionId] || ''}')">
              <div class="content">
                <div class="dnum">${dn ? '✓' : i + 1}</div>
                <div class="winfo"><div class="wname">${s.name}</div>
                  <div class="wsub">${dn ? 'done this week' : (s.tags || []).join(' · ')}</div></div>
                <div class="wstat">›</div>
              </div>
            </div>`;
        }).join('')}

        <div class="spacer" style="height:40px;"></div>
      </div>`;

    /* --- wiring --- */
    host.querySelectorAll('[data-habit]').forEach(el => el.addEventListener('click', () => {
      store.toggleHabit(el.dataset.habit);
      try { navigator.vibrate?.(20); } catch (e) {}
      draw();
    }));
    host.querySelectorAll('.week-day[data-day]').forEach(el =>
      el.addEventListener('click', () => onOpenDay(el.dataset.day)));
    host.querySelector('#todayCard')?.addEventListener('click', () => onOpenDay(today.sessionId));
    host.querySelector('#summaryBtn').addEventListener('click', () => onOpenSummary());
    host.querySelector('#historyBtn').addEventListener('click', () => onOpenHistory());
    host.querySelector('#weeklyNudge')?.addEventListener('click', () => onOpenSummary());
    host.querySelector('#settingsBtn').addEventListener('click', openSettings);
    host.querySelector('#installNow')?.addEventListener('click', async () => {
      const r = await promptInstall();
      if (r === 'accepted') store.setSetting('installSnoozed', null);
      draw();
    });
    host.querySelector('#installLater')?.addEventListener('click', () => {
      store.setSetting('installSnoozed', new Date().toISOString());
      draw();
    });
    /* draw() rebuilds the card, so the icon row has to be refilled with
       it. Fire and forget: the card is already on screen and correct
       without it. */
    drawIconPicker();
  }

  function openSettings() {
    const cur = scheduleId();
    const ov = document.createElement('div'); ov.className = 'overlay';
    ov.innerHTML = `
      <div class="overlay-card scroll">
        <div class="eyebrow">Settings</div>
        <h2 style="margin:6px 0 14px;">Settings</h2>

        <div class="goal-row"><span class="goal-name">Training days</span></div>
        <div class="choice-grid">
          ${Object.entries(PROGRAM.schedules).map(([id, s]) =>
            `<button class="choice ${id === cur ? 'on' : ''}" data-sched="${id}">${s.label}</button>`).join('')}
        </div>

        <div class="goal-row" style="margin-top:14px;"><span class="goal-name">Who's training</span></div>
        <div class="choice-grid">
          ${Object.values(USERS).map(u =>
            `<button class="choice ${u.id === activeUser().id ? 'on' : ''}" data-user="${u.id}">${u.displayName || u.name || u.id}</button>`).join('')}
        </div>

        <div class="goal-row" style="margin-top:14px;"><span class="goal-name">Back up my training</span></div>
        <div class="backup-row">
          <button class="choice" id="exportBtn">⬇ Save backup</button>
          <button class="choice" id="importBtn">⬆ Restore</button>
        </div>
        <div class="backup-note">Your training is saved on this phone only. Save a backup now and then
          so nothing is lost if the phone clears its storage.${lastBackupLine()}</div>
        <input type="file" id="importFile" accept="application/json,.json" style="display:none" />

        <button class="btn" id="close" style="margin-top:14px;">Done</button>
      </div>`;
    host.appendChild(ov);
    ov.querySelector('#close').addEventListener('click', () => ov.remove());
    ov.querySelectorAll('[data-sched]').forEach(el => el.addEventListener('click', () => {
      store.setSetting('schedule', el.dataset.sched); ov.remove(); draw();
    }));
    ov.querySelectorAll('[data-user]').forEach(el => el.addEventListener('click', () => switchUser(el.dataset.user)));
    ov.querySelector('#exportBtn').addEventListener('click', () => {
      const blob = new Blob([store.exportJSON()], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `fitness-journey-${activeUser().id}-${dayKey()}.json`; a.click();
      store.setSetting('lastBackup', new Date().toISOString());
    });
    const fileInput = ov.querySelector('#importFile');
    ov.querySelector('#importBtn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const f = fileInput.files?.[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        // merge, never replace — restoring an old backup must not delete newer work
        const res = store.importJSON(String(rd.result), { mode: 'merge' });
        alert(res.ok
          ? `Restored ✓ ${res.sessions} session${res.sessions === 1 ? '' : 's'} added. Nothing already on this phone was removed.`
          : `Could not restore. ${res.error}`);
        if (res.ok) { ov.remove(); draw(); }
      };
      rd.readAsText(f);
    });
  }

  /* Installing is what makes his training durable, so this nudges until it's
     done — then never again. Dismissible, but it comes back after a week. */
  function installBanner() {
    if (isInstalled()) return '';
    const snoozed = store.getSetting('installSnoozed');
    if (snoozed && Date.now() - new Date(snoozed).getTime() < 7 * 86400000) return '';
    const g = installGuidance();
    const stepsHtml = g.steps ? `<ol class="inst-steps">${g.steps.map(s => `<li>${s}</li>`).join('')}</ol>` : '';
    return `
      <div class="install-card ${g.warn ? 'warn' : ''}">
        <div class="ic-top">
          <span class="ico">${g.warn ? '⚠️' : '📲'}</span>
          <div><div class="ic-title">${g.title}</div>
            <div class="ic-body">${g.body}</div></div>
        </div>
        ${stepsHtml}
        <div id="iconPick"></div>
        <div class="ic-actions">
          ${g.state === 'can-prompt' ? `<button class="btn sm" id="installNow">Install</button>` : ''}
          <button class="mini" id="installLater">Not now</button>
        </div>
      </div>`;
  }

  function lastBackupLine() {
    const last = store.getSetting('lastBackup');
    if (!last) return '';
    try {
      const d = new Date(last);
      const days = Math.floor((Date.now() - d.getTime()) / 86400000);
      return ` Last backup: ${days === 0 ? 'today' : days === 1 ? 'yesterday' : days + ' days ago'}.`;
    } catch (e) { return ''; }
  }

  /* THE ICON ROW, FILLED IN AFTER THE CARD IS DRAWN.

     It is async because the list is a file, and the card must not wait
     on a fetch to appear. Below 2 choices it stays empty, which is
     right: one option is not a choice, it is a statement. */
  async function drawIconPicker() {
    const host = document.getElementById('iconPick');
    if (!host) return;
    const list = await iconChoices();
    if (list.length < 2) return;
    const cur = chosenIconId() || list[0].id;
    if (!chosenIconId()) await applyIcon(cur);
    host.innerHTML = `<div class="ic-icons">
      <div class="ic-iclbl">Pick the icon you want on your phone
        <span>Choose before you add it. iPhone keeps whichever one it sees.</span></div>
      <div class="ic-icrow">${list.map(i => `
        <button class="ic-ic ${i.id === cur ? 'on' : ''}" data-icon="${i.id}" title="${i.name}">
          <img src="${i.srcset['180']}" alt="${i.name}" width="52" height="52">
          <span>${i.name}</span>
        </button>`).join('')}</div>
    </div>`;
    host.querySelectorAll('[data-icon]').forEach(b => b.onclick = async () => {
      await applyIcon(b.dataset.icon);
      host.querySelectorAll('[data-icon]').forEach(x => x.classList.toggle('on', x === b));
    });
  }

  store.startDate();      // stamp day one on first ever open
  restoreIcon();          // a choice made before a reload is still their choice
  onInstallStateChange(() => draw());   // Chrome fires beforeinstallprompt late
  draw();
}
