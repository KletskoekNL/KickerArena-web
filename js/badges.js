// New badges: noticing them, celebrating them, and marking them on the
// profile until they have been looked at.
//
// Badges are worked out from the history (stats.js), nothing records when
// one was earned. So the browser remembers which badges you had the last
// time it looked: what is there now and was not then, is new to you.
import { S, P, players, stats } from './store.js';
import { esc, modal, closeModal, confetti, sfx } from './ui.js';
import { BADGES, ranking, badgeCtx } from './stats.js';

const KEY = (pid) => `ka.badges.${pid}`;

const read = (pid) => {
  try { return JSON.parse(localStorage.getItem(KEY(pid))) || null; } catch { return null; }
};
const write = (pid, ids) => {
  try { localStorage.setItem(KEY(pid), JSON.stringify(ids)); } catch { /* private window: not remembered */ }
};

/** The badges a player has now, all time (a season never takes one away). */
function badgesOf(pid) {
  const { P: SP } = stats();
  const s = SP[pid];
  if (!s) return [];
  const ctx = badgeCtx(ranking(players(), SP, '2v2'), ranking(players(), SP, '1v1'), S.state?.tournaments || []);
  return BADGES.filter((b) => b.test(s, ctx));
}

/**
 * The badges of the player using this browser that have not been looked at
 * yet. The first time (nothing remembered) nobody gets a pile of messages:
 * what is there then is quietly taken as seen.
 */
// The answer stays the same until the history, the player or what was
// seen changes: the header asks for it on every update.
let memo = { key: '', list: [] };
let seenRev = 0;

function newBadges() {
  const pid = S.cfg.me;
  if (!pid || !S.state || !P(pid)) return [];
  const key = `${pid}:${S.history.length}:${S.historyRev || 0}:${seenRev}`;
  if (memo.key === key) return memo.list;
  const have = badgesOf(pid).map((b) => b.id);
  const seen = read(pid);
  let list = [];
  if (seen === null) write(pid, have);
  else list = BADGES.filter((b) => have.includes(b.id) && !seen.includes(b.id));
  memo = { key, list };
  return list;
}

/**
 * Remembers the badges of the player as looked at. What was seen before
 * stays seen: a badge that went and came back is no news.
 */
function markBadgesSeen() {
  const pid = S.cfg.me;
  if (!pid) return;
  const seen = new Set(read(pid) || []);
  for (const b of badgesOf(pid)) seen.add(b.id);
  write(pid, [...seen]);
  seenRev++;
}

// The party only comes up once per badge per visit: after that the mark on
// the profile does the reminding.
const told = new Set();

/**
 * Checks whether new badges came in and celebrates them. Called after every
 * update, so it also catches the ones earned while nobody was looking.
 */
export function checkBadges() {
  const fresh = newBadges().filter((b) => !told.has(b.id));
  if (!fresh.length) return false;
  for (const b of fresh) told.add(b.id);
  party(fresh);
  return true;
}

/** How many badges are new and still to be looked at (for the little dot). */
export const newBadgeCount = () => (shown.pid ? 0 : newBadges().length);

// Which badges are marked NEW on the profile being looked at. They are
// written off as seen the moment the profile opens, but keep their mark
// until it is left again: so you see them once, standing out.
let shown = { pid: '', ids: [] };

export function freshOnProfile(pid) {
  if (pid !== S.cfg.me) return [];
  if (shown.pid !== pid) {
    shown = { pid, ids: newBadges().map((b) => b.id) };
    for (const id of shown.ids) told.add(id);
    markBadgesSeen();
  }
  return shown.ids;
}

/** Called when another page comes up: the NEW marks have done their work. */
export function leftProfile(pid) {
  if (shown.pid && shown.pid !== pid) shown = { pid: '', ids: [] };
}

// ------------------------------------------------------------------ party
export function party(list) {
  let i = 0;
  const m = modal('<div class="bp"></div>', (el) => {
    el.classList.add('badge-party');
    el.addEventListener('click', (e) => {
      const x = e.target.closest('[data-x]')?.dataset.x;
      if (!x) return;
      if (x === 'next' && i < list.length - 1) { i++; draw(); } else closeModal();
    });
  });
  const box = m.querySelector('.bp');
  const draw = () => {
    const b = list[i];
    const last = i === list.length - 1;
    box.innerHTML = `
      <div class="bp-rays"></div>
      <div class="bp-top">${list.length > 1 ? `Nieuwe badge ${i + 1} van ${list.length}` : 'Nieuwe badge!'}</div>
      <div class="bp-ic" key="${esc(b.id)}">${b.ic}</div>
      <h3>${esc(b.name)}</h3>
      <p class="bp-desc">${esc(b.desc)}</p>
      ${list.length > 1 ? `<div class="bp-dots">${list.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>` : ''}
      <div class="foot"><button class="btn primary" data-x="next" autofocus>${last ? 'Mooi!' : 'Volgende'}</button></div>`;
    box.querySelector('.bp-ic').animate(
      [{ transform: 'scale(.2) rotate(-25deg)', opacity: 0 }, { transform: 'scale(1.25) rotate(8deg)', opacity: 1, offset: 0.6 }, { transform: 'scale(1) rotate(0)', opacity: 1 }],
      { duration: 650, easing: 'cubic-bezier(.2,1.4,.4,1)' },
    );
    box.querySelector('[autofocus]')?.focus();
  };
  draw();
  sfx.fanfare(); // the sound switch of the device already decides (ui.sound)
  confetti(['#ffc83d', '#ffffff', '#ff7a59', '#49d08b'], 220);
}
