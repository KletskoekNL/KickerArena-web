// Shared application state and helpers.
import { computeStats } from './stats.js';
import { replay as elo } from './elo.js';
import { toast } from './ui.js';
import { normalizeCode, validCode, formatCode } from './bus.js';

// Injected by the server's website on the local network (web: true).
// Without it the page is hosted somewhere as plain files (the web app): it
// talks to the brokers itself and keeps the pairing code in this browser.
export const isHosted = !window.KA_NATIVE;

function stored(key) {
  try { return localStorage.getItem(key) || ''; } catch { return ''; }
}

function hostedNative() {
  // A link that ends in #k=<pairing code> pairs right away. The part after
  // the # never leaves the browser.
  const m = /^#k=([A-Za-z0-9-]+)$/.exec(location.hash);
  if (m) {
    if (validCode(m[1])) pairHosted(m[1]);
    history.replaceState(null, '', location.pathname + location.search);
  }
  const code = stored('ka.code');
  return { token: '', hosted: true, paired: !!code, code: formatCode(code), version: window.KA_PAGES?.version || 'dev' };
}

/** Remembers the pairing code in this browser ('' forgets it); false when it is not a code. */
export function pairHosted(code) {
  if (code && !validCode(code)) return false;
  try {
    if (code) localStorage.setItem('ka.code', normalizeCode(code));
    else localStorage.removeItem('ka.code');
  } catch { return false; }
  return true;
}

export const native = window.KA_NATIVE || hostedNative();
export const isWeb = !!native.web;

export const S = {
  cfg: {},
  link: null,
  conn: { server: 'offline', brokers: [] },
  state: null,
  history: [],
  online: { pids: [], n: 0 },
  ui: { rank: '2v2', hp: '', hm: '', limit: 60, fs: false, when: '', until: '', tryStart: Date.now() },
  goalFlash: null,
  render: () => {},
};

// The device asks for less motion. On Windows that is also the case on a
// server or over remote desktop, where nobody chose it: so the moving table
// follows it by default, and the user can decide otherwise in the settings.
export const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const tableMoves = () => S.cfg.motion ?? !calm;

// The ranking being looked at: all time, or only the season. The arena
// opens on the one the admin chose and does not remember another choice,
// so a switch lasts as long as the visit.
export const scope = () => S.ui.scope || settings().rankingScope || 'alltime';
export const seasonFrom = () => S.state?.season || 0;
export const seasonName = () => S.state?.seasonName || '';
/** The matches that count in a scope (or in any period, for the profile). */
export const slice = (from = 0, to = 0) => S.history.filter((m) => m.finished >= from && (!to || m.finished < to));

const statsCache = new Map();
let statsKey = '';
/**
 * All the numbers, for a scope ('alltime' or 'season') or a period in ms.
 * A period other than all time has its ratings worked out again from 1000,
 * so everyone starts there as a newcomer: that is the point of a season.
 */
export function stats(what = 'alltime') {
  const key = `${S.history.length}:${S.historyRev || 0}:${players().length}`;
  if (key !== statsKey) {
    statsCache.clear();
    statsKey = key;
  }
  const id = typeof what === 'string' ? `${what}:${what === 'season' ? seasonFrom() : 0}` : `${what.from}-${what.to}`;
  let v = statsCache.get(id);
  if (!v) {
    let from = 0, to = 0;
    if (what === 'season') from = seasonFrom();
    else if (typeof what !== 'string') ({ from = 0, to = 0 } = what);
    const h = from || to ? slice(from, to) : S.history;
    v = computeStats(h, players(), from || to ? elo(h) : null);
    statsCache.set(id, v);
  }
  return v;
}

export const players = () => S.state?.players || [];
export const P = (id) => players().find((p) => p.id === id);
/** Who uses this device; a player who stopped is nobody any more. */
export const me = () => { const p = P(S.cfg.me); return p && !p.retired ? p : undefined; };
export const settings = () => S.state?.settings || { goalsToWin: 10, gamesPerMatch: 2, title: 'KickerArena' };
// goalsFor tells whether the game being played in m is counted per goal:
// the setting, or with "auto" goals while a button box is in use (a game
// that has begun keeps what it began with).
export const goalsFor = (m) => {
  const sc = settings().scoring;
  if (sc !== 'auto') return sc === 'goals';
  return (m?.scoring || (S.state?.box ? 'goals' : 'games')) === 'goals';
};
export const teamName = (t) => (t === 0 ? 'Zwart' : 'Wit');
export const names = (ids) => ids.map((id) => P(id)?.name || '?').join(' & ');

export function route() {
  const [name = 'arena', arg = ''] = location.hash.replace(/^#\/?/, '').split('/');
  return { name: name || 'arena', arg: decodeURIComponent(arg) };
}

export async function cmd(op, a = {}, quiet = false) {
  if (!S.link) throw new Error('Geen verbinding');
  try {
    return await S.link.cmd(op, a);
  } catch (e) {
    if (!quiet) toast(e.message, 'err');
    throw e;
  }
}

// ---------------------------------------------------------------- config
// The settings of this device (who you are, sound, ...) live in the browser.
export function loadCfg() {
  try { return JSON.parse(localStorage.getItem('ka.cfg')) || {}; } catch { return {}; }
}

export function saveCfg() {
  try { localStorage.setItem('ka.cfg', JSON.stringify(S.cfg)); } catch { /* private window: not remembered */ }
}
