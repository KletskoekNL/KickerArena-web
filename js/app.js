// KickerArena front-end: boot, live link, effects and actions.
import { LocalLink, BusLink } from './link.js';
import { S, P, me, settings, route, cmd, loadCfg, saveCfg, native, isWeb, isHosted, pairHosted, names, teamName } from './store.js';
import * as U from './ui.js';
import { header, view, CONNECT_TIMEOUT } from './views.js';
import { whoModal, pairModal, playerModal, editModal, manualModal, setupModal, signupOtherModal, setMe, tournamentModal, tournamentAddModal, tournamentSwapModal, qrModal, timeModal } from './modals.js';
import { bindCharts } from './chart.js';
import { matchWins } from './stats.js';
import './sim.js';
import { keepAwake } from './awake.js';
import { countdown, delayButtons } from './arena.js';
import { barkerOn, announce, test as barkerTest } from './barker.js';
import { isLater, whenMs, canStepOut, serverBrokers } from './bits.js';
import { openWrapped, markWrappedSeen } from './wrapped.js';
import { checkBadges, leftProfile } from './badges.js';
import { hideChampion } from './champions.js';

const $top = document.getElementById('top');
const $view = document.getElementById('view');
let askedWho = false;

// ---------------------------------------------------------------- render
let raf = 0;
function render() {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    const r = route();
    leftProfile(r.name === 'player' ? r.arg : ''); // the NEW marks have been seen
    U.patch($top, header());
    U.patch($view, view());
    keepAwake($view.querySelector('.tablecard.fs')); // table mode on screen: keep it on
    document.title = titleBlink.on ? titleBlink.text : S.state ? `${settings().title} · KickerArena` : 'KickerArena';
  });
}
S.render = render;

// ---------------------------------------------------------------- boot
// Shows the "could not connect" screen once the timeout has passed.
function scheduleTimeout() {
  if (isWeb) return;
  setTimeout(() => { if (!S.state) render(); }, CONNECT_TIMEOUT + 300);
}

async function boot() {
  S.cfg = loadCfg();
  U.sound.on = S.cfg.sound !== false;
  bindCharts(document.body);
  window.addEventListener('hashchange', () => { scrollTo(0, 0); render(); });
  window.addEventListener('ka-render', () => render());
  setInterval(render, 30000);
  // Countdowns (a requested delay) tick every second without a full render.
  setInterval(() => {
    for (const el of document.querySelectorAll('[data-until]')) el.innerHTML = countdown(Number(el.dataset.until));
  }, 1000);
  const link = isHosted ? new BusLink(native.code) : new LocalLink(native.token);
  S.link = link;
  // The web app: a phone only shows a notification that comes from a service worker.
  if (isHosted && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  link.addEventListener('status', (e) => {
    const was = S.conn.server;
    S.conn = e.detail;
    if (was !== 'ok' && S.conn.server === 'ok' && S.cfg.me) link.me(S.cfg.me);
    render();
  });
  link.addEventListener('msg', (e) => onMsg(e.detail));
  link.start(); // presence is sent once the link reports "ok"
  render();
  scheduleTimeout();
  if (isHosted && !native.paired) setTimeout(() => pairModal(true), 200);
}

const STALE = 20000;

function onMsg(m) {
  switch (m.t) {
    case 'state': {
      const d = m.d;
      d.players ||= []; d.queue ||= []; d.active ||= [];
      const first = !S.state;
      S.state = d;
      // A call that is no longer true (put off, cancelled or begun) goes away.
      const call = document.querySelector('#fx .callfx');
      if (call && !d.active.some((m) => m.id === call.dataset.mid && m.state === 'called')) U.clearFx();
      S.link.useBrokers?.(serverBrokers());
      // The server's data was replaced (import): log out and ask who you are again.
      const epoch = d.epoch || '';
      if (S.cfg.epoch === undefined) { S.cfg.epoch = epoch; saveCfg(); }
      else if (S.cfg.epoch !== epoch) {
        S.cfg.epoch = epoch; S.cfg.me = ''; S.cfg.spectator = false;
        saveCfg();
        S.link?.me('');
        askedWho = true;
        setTimeout(() => { U.closeModal(); U.toast('De gegevens van de server zijn vervangen. Meld je opnieuw aan.', 'gold'); whoModal(); }, 300);
      }
      // The server was updated while this page stayed open (a tablet next to
      // the table): load the new version of the page. At most once a minute,
      // in case something keeps the versions apart.
      if (isWeb && d.version && native.version && d.version !== native.version) {
        const last = Number(sessionStorage.getItem('ka.reloaded') || 0);
        if (Date.now() - last > 60000) {
          sessionStorage.setItem('ka.reloaded', String(Date.now()));
          setTimeout(() => location.reload(), 300);
        }
      }
      // The website moved to another port (changed in the settings): follow it.
      if (isWeb && d.settings.webPort && Number(location.port || 80) !== d.settings.webPort) {
        setTimeout(() => { location.port = String(d.settings.webPort); }, 600);
      }
      if (first && !askedWho && !S.cfg.spectator && !me()) { askedWho = true; setTimeout(whoModal, 300); }
      break;
    }
    case 'history': S.history = m.d || []; S.historyRev = (S.historyRev || 0) + 1; break;
    case 'hist+': S.history.push(m.d); S.historyRev = (S.historyRev || 0) + 1; break;
    case 'online': S.online = m.d; break;
    case 'reload': if (isWeb) setTimeout(() => location.reload(), 300); break; // the server has a new pairing code
    // An app whose page was asleep hands over everything it missed at once:
    // no sounds and popups for what happened a while ago. The state shows it.
    case 'note': if (!(m.at && Date.now() - m.at > STALE)) onNote(m.d); break;
  }
  render();
  badgeWatch();
}

// A new badge is celebrated once the table is quiet again: the end of a
// match has its own party first (finalFx), and a modal must not land on top
// of another one.
let badgeTimer = 0;
function badgeWatch() {
  clearTimeout(badgeTimer);
  if (!S.cfg.me) return; // nobody to celebrate on this device
  badgeTimer = setTimeout(function again() {
    // Not over a modal, a goal or a final, nor over the scoreboard or the
    // table on a big screen: that is the table's, not one player's.
    if (document.querySelector('.modal-bg') || U.$('#fx')?.innerHTML || S.ui.board || S.ui.fs) {
      badgeTimer = setTimeout(again, 2000);
      return;
    }
    if (checkBadges()) render();
  }, 6000);
}

// ---------------------------------------------------------------- live effects
const titleBlink = { on: false, text: '', timer: 0 };
function blinkTitle(text) {
  clearInterval(titleBlink.timer);
  let n = 0;
  titleBlink.text = text;
  titleBlink.timer = setInterval(() => {
    titleBlink.on = !titleBlink.on && n++ < 30 && !document.hasFocus();
    render();
    if (n >= 30 || document.hasFocus()) { clearInterval(titleBlink.timer); titleBlink.on = false; render(); }
  }, 900);
}

function systemNotify(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted' || document.hasFocus()) return;
  if (isHosted && 'serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then((reg) => reg.showNotification(title, { body, icon: 'img/icon-192.png', tag: 'ka', renotify: true })).catch(() => {});
    return;
  }
  try { new Notification(title, { body, icon: 'img/logo.svg' }); } catch { /* ignore */ }
}

function shakeTable() {
  const t = document.querySelector('.tablecard');
  if (!t) return;
  t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake');
}

// Lights up the scoring side of the table for a moment.
function flashTable(n) {
  S.goalFlash = { mid: n.mid, team: n.team, until: Date.now() + 4500 };
  setTimeout(render, 4600);
}

const findMatch = (id) => S.state?.active.find((x) => x.id === id) || S.history.find((x) => x.id === id);

// With the barker on, it does the sounds; the usual ones keep quiet.
const QUIET = new Proxy({}, { get: () => () => {} });
const sfx = () => (barkerOn() ? QUIET : U.sfx);

function onNote(n) {
  n.team = n.team === 1 ? 1 : 0;
  // A moment later: the state that goes with the note may still be on its way.
  if (barkerOn()) setTimeout(() => announce(n, n.mid ? findMatch(n.mid) : null), 400);
  const mine = !!S.cfg.me && n.pids?.includes(S.cfg.me);
  const watching = route().name === 'arena';
  const tc = n.team === 1 ? 'b' : 'r';
  switch (n.kind) {
    case 'goal': {
      if (!(watching || mine)) break; // goals only matter at the table
      flashTable(n);
      const m = S.state?.active.find((x) => x.id === n.mid);
      const lv = m?.live?.length === 2 ? `${m.live[0]} - ${m.live[1]}` : '';
      U.fx(`<div class="goalfx ${tc}">GOAL!<small>${U.esc(lv)}</small></div>`, 1700, tc);
      sfx().goal();
      shakeTable();
      break;
    }
    case 'champion': {
      // Comes together with the final result of the last match: celebrate after it.
      setTimeout(() => afterCall(() => championFx(n), n.text), 6500);
      break;
    }
    case 'game': {
      if (!(watching || mine)) { U.toast(n.text); break; }
      flashTable(n);
      const m = findMatch(n.mid);
      const w = m ? matchWins(m) : null;
      U.fx(`<div class="goalfx ${tc}">${teamName(n.team).toUpperCase()}!<small>${U.esc(`wint spel ${m ? m.games.length : ''}${w ? ` · ${w[0]} - ${w[1]}` : ''}`)}</small></div>`, 1900, tc);
      sfx().goal();
      shakeTable();
      break;
    }
    case 'crawl': {
      if (!(watching || mine)) { U.toast(n.text); break; }
      flashTable(n);
      const m = findMatch(n.mid);
      const losers = m ? names(m.teams[1 - n.team]) : '';
      U.fx(`<div class="crawlfx"><div class="t">ONDER DE TAFEL!</div><div class="snail">🐌</div><div style="font-size:22px;font-weight:800">${U.esc(losers)} ${losers.includes('&') ? 'moeten' : 'moet'} kruipen!</div></div>`, 4200, 'g');
      sfx().goal();
      setTimeout(() => sfx().sad(), 900);
      break;
    }
    case 'called': {
      if (mine) {
        const called = S.state?.active.find((x) => x.id === n.mid);
        U.fx(`<div class="callfx" data-mid="${U.esc(n.mid)}"><div style="font-size:60px">📣</div><div class="t">JIJ BENT AAN DE BEURT!</div>
          <div class="s">${U.esc(n.text.replace(/^📣\s*/, ''))}</div><button class="btn primary lg" onclick="document.getElementById('fx').innerHTML=''">Ik kom eraan! ⚽</button>
          ${called && canStepOut(called, S.cfg.me) ? `<div class="cant"><span class="muted small">Komt het niet uit?</span><div class="delaybtns">${delayButtons(called)}</div></div>` : ''}</div>`, 20000, 'g');
        sfx().ding();
        blinkTitle('📣 Jij bent aan de beurt!');
        systemNotify('⚽ Jij bent aan de beurt!', n.text.replace(/^📣\s*/, ''));
      } else {
        U.toast(n.text, 'gold');
        if (watching) sfx().whistle();
      }
      break;
    }
    case 'next': { // called while the table is busy: the call itself follows when it is free
      if (mine) {
        U.toast('⏳ Jij bent de volgende! De tafel is nog bezet; je krijgt een oproep zodra hij vrij is.', 'gold');
        sfx().ding();
        systemNotify('⏳ Jij bent de volgende', 'De tafel is nog bezet. Je krijgt een oproep zodra hij vrij is.');
      } else U.toast(n.text);
      break;
    }
    case 'final': {
      const m = S.history.find((x) => x.id === n.mid);
      if (!m || !(watching || mine)) { U.toast(n.text, 'gold'); break; }
      const crawled = m.games[m.games.length - 1]?.crawl;
      if (S.ui.board) leaveBoard();
      setTimeout(() => afterCall(() => finalFx(m), n.text), crawled ? 4300 : 1700);
      break;
    }
    case 'due': // the moment someone chose to join in has come
      if (!mine) break; // the queue shows it
      U.toast('🕐 Het is zover: je doet nu mee', 'gold');
      sfx().ding();
      systemNotify('🕐 Je doet nu mee', 'Je staat vanaf nu in de rij voor een wedstrijd.');
      break;
    case 'challenge':
      U.toast(n.text, 'gold');
      if (mine) { sfx().ding(); systemNotify('⚔️ Je bent uitgedaagd!', n.text.replace(/^⚔️\s*/, '')); }
      break;
    case 'feedback':
      if (mine) U.toast(n.text, n.text.startsWith('✅') ? 'gold' : 'err');
      break;
    case 'join':
      if (watching) sfx().click(); // the queue itself shows it
      else U.toast(n.text);
      break;
    default:
      U.toast(n.text);
  }
}

// Your own call to the table goes before the result of the match before it:
// that waits until the call is answered, or becomes a short message.
function afterCall(show, text, tries = 24) {
  if (!document.querySelector('#fx .callfx')) show();
  else if (tries > 0) setTimeout(() => afterCall(show, text, tries - 1), 500);
  else U.toast(text, 'gold');
}

function championFx(n) {
  U.fx(`<div class="finalfx" onclick="document.getElementById('fx').innerHTML=''"><div class="trophy">🏆</div>
    <div class="t" style="color:var(--gold)">KAMPIOEN!</div><div class="lines">${(n.pids || []).map((id) => `<div class="r1"><span class="who">${U.avatar(P(id), 'm')}<b>${U.esc(P(id)?.name || '?')}</b></span><span>👑</span></div>`).join('')}</div>
    <div class="muted">${U.esc(n.text.replace(/^🏆\s*/, ''))}</div><div class="dim" style="font-size:12px;margin-top:10px">klik om te sluiten</div></div>`, 15000, 'g');
  setTimeout(() => U.confetti(['#ffc83d', '#fff1b8', '#0b0b0c', '#ffffff']), 300);
  sfx().fanfare();
  setTimeout(() => sfx().fanfare(), 900);
}

// The match is over: from the scoreboard back to the table (still full
// screen), where the result pops up.
function leaveBoard() {
  S.ui.board = false;
  S.link?.board?.(false);
  S.ui.fs = !!document.fullscreenElement;
  screen.orientation?.unlock?.();
  render();
}

function finalFx(m) {
  const w = matchWins(m);
  const win = w[0] > w[1] ? 0 : w[1] > w[0] ? 1 : -1;
  const delta = (id) => m.games.reduce((s, g) => s + (g.delta?.[id] || 0), 0);
  const ids = [...m.teams[0], ...m.teams[1]];
  const title = win < 0 ? 'GELIJKSPEL!' : `${teamName(win).toUpperCase()} WINT!`;
  U.fx(`<div class="finalfx" onclick="document.getElementById('fx').innerHTML=''">
    <div class="trophy">${win < 0 ? '🤝' : '🏆'}</div>
    <div class="t"><span style="${win === 0 ? 'background:#0b0b0c;color:#fff;box-shadow:0 0 0 2px #9aa2ad' : win === 1 ? 'background:#f3efe6;color:#111;box-shadow:0 0 30px rgba(255,255,255,.4)' : 'color:var(--gold)'};padding:6px 18px 2px;border-radius:14px;display:inline-block">${title}</span></div>
    <div class="t" style="font-size:40px"><span class="tc0">${w[0]}</span> – <span class="tc1">${w[1]}</span></div>
    <div class="lines">${ids.map((id) => {
      const d = delta(id);
      return `<div class="r1"><span class="who">${U.avatar(P(id), 's')}<b>${U.esc(P(id)?.name || '?')}</b></span><span class="${d >= 0 ? 'up' : 'down'}">${U.signed(d, 1)} rating</span></div>`;
    }).join('')}</div>
    <div class="dim" style="font-size:12px">klik om te sluiten</div></div>`, 9000);
  const colors = win === 0 ? ['#0b0b0c', '#2c2f34', '#9aa2ad', '#ffc83d'] : win === 1 ? ['#ffffff', '#f3efe6', '#d9d4c8', '#ffc83d'] : ['#0b0b0c', '#ffffff', '#ffc83d'];
  U.confetti(colors);
  sfx().fanfare();
}

// ---------------------------------------------------------------- actions
// busy blocks the important buttons while a command is on its way.
function busy(p) {
  S.ui.busy = true;
  render();
  p.catch(() => {}).finally(() => { S.ui.busy = false; render(); });
}

const A = {
  wrapped: (d) => { U.unlockAudio(); openWrapped(d.pid); },
  wrappedHide: () => { markWrappedSeen(); render(); },
  who: () => whoModal(),
  pair: () => pairModal(!native.paired),
  retry: () => location.reload(), // the page connects anew
  // A link that opens the web app on internet already paired (from the
  // server's own site: to the web app, when the server knows where it is).
  qrCode: () => (isHosted || S.state?.webApp
    ? qrModal('🔗 Meedoen op een ander apparaat', `${isHosted ? location.origin + location.pathname : S.state.webApp.replace(/#.*$/, '')}#k=${native.code}`, 'Scan deze code met de camera van je telefoon: KickerArena opent dan in de browser en is meteen gekoppeld. De koppelcode zit in de link, dus deel hem alleen met collega\'s.')
    : qrModal('🔗 Koppelcode', native.code, 'Neem deze code over in de webapp op internet. Dat hoeft maar één keer.')),
  unpair: async () => {
    if (!(await U.confirmBox('Koppeling vergeten?', 'Deze browser vergeet de koppelcode. Om weer mee te doen vul je hem opnieuw in.', 'Vergeten', true, 'Terug'))) return;
    S.link?.bye();
    pairHosted('');
    setTimeout(() => location.reload(), 300);
  },
  copyCode: async () => { U.toast((await U.copyText(native.code)) ? 'Koppelcode gekopieerd' : 'Kopiëren lukte niet; selecteer de code zelf', 'gold'); },
  iam: (d) => setMe(d.pid),
  newPlayer: () => playerModal(null),
  editPlayer: (d) => playerModal(P(d.pid)),
  goto: (d) => { location.hash = d.href; },
  join: (d) => {
    if (!me()) return whoModal();
    // changing the game type keeps the moment that was chosen earlier
    const q = S.state.queue.find((x) => x.pid === S.cfg.me);
    const from = q ? (isLater(q) ? q.from : 0) : S.ui.when ? whenMs(S.ui.when) : 0;
    const until = q ? q.until || 0 : S.ui.until ? whenMs(S.ui.until) : 0;
    cmd('queue.join', { pid: S.cfg.me, modes: d.mode === 'both' ? ['1v1', '2v2'] : [d.mode], from, until }).then(() => { S.ui.when = ''; S.ui.until = ''; }).catch(() => {});
  },
  // "Wanneer?": now, one of the half hours, or a time of your own.
  when: async (d) => {
    let at = d.at;
    if (at === 'other') {
      at = await timeModal('🕐 Vanaf hoe laat?', 'Tot dan sla je de beurt over. Je houdt je plek in de wachtrij.');
      if (at === null) return;
    }
    const q = S.state.queue.find((x) => x.pid === S.cfg.me);
    if (q) cmd('queue.join', { pid: S.cfg.me, modes: q.modes, from: at ? whenMs(at) : 0, until: q.until || 0 }).catch(() => {});
    else { S.ui.when = at; render(); }
  },
  // "Tot hoe laat?": from then on nobody calls you any more.
  until: async (d) => {
    let at = d.at;
    if (at === 'other') {
      at = await timeModal('👋 Tot hoe laat kun je spelen?', 'Op dat tijdstip ga je vanzelf uit de wachtrij. Een wedstrijd waarvoor je al bent opgeroepen, gaat gewoon door.');
      if (at === null) return;
    }
    const q = S.state.queue.find((x) => x.pid === S.cfg.me);
    if (q) cmd('queue.join', { pid: S.cfg.me, modes: q.modes, from: isLater(q) ? q.from : 0, until: at ? whenMs(at) : 0 }).catch(() => {});
    else { S.ui.until = at; render(); }
  },
  // Called, but it does not suit right now.
  delay: (d) => cmd('match.delay', { mid: d.mid, pid: S.cfg.me }).catch(() => {}),
  ready: (d) => cmd('match.ready', { mid: d.mid, pid: S.cfg.me }).catch(() => {}),
  // Within a quarter of an hour it is a delay, which the others decide on;
  // later, the next in line steps in now (after a warning).
  dropLater: async (d) => {
    const at = await timeModal('🕐 Vanaf hoe laat kun je wel?', 'Binnen een kwartier is het uitstel: de anderen kiezen of ze op je wachten. Later valt de eerstvolgende in de rij nu voor je in; jij houdt je plek in de wachtrij en doet weer mee vanaf dat tijdstip.');
    if (!at) return;
    const from = whenMs(at);
    if (from - Date.now() <= 15 * 60000) { cmd('match.delay', { mid: d.mid, pid: S.cfg.me, from }).catch(() => {}); return; }
    if (await U.confirmBox('Langer dan een kwartier', `Dat is geen uitstel meer: de eerstvolgende in de rij valt nu voor je in. Jij houdt je plek in de wachtrij en doet weer mee vanaf ${at}. Staat er niemand in de rij, dan gaat de wedstrijd niet door.`, 'Doorgaan', true, 'Terug')) cmd('match.drop', { mid: d.mid, pid: S.cfg.me, from }).catch(() => {});
  },
  dropOut: async (d) => {
    if (await U.confirmBox('Kun je niet spelen?', 'De eerstvolgende in de rij valt voor je in en jij gaat uit de wachtrij. Staat er niemand in de rij, dan gaat de wedstrijd niet door.', 'Ik kan niet', true)) cmd('match.drop', { mid: d.mid, pid: S.cfg.me }).catch(() => {});
  },
  waitFor: (d) => cmd('match.wait', { mid: d.mid }).catch(() => {}),
  replace: (d) => cmd('match.replace', { mid: d.mid }).catch(() => {}),
  leave: (d) => cmd('queue.leave', { pid: d.pid }).catch(() => {}),
  signupOther: () => signupOtherModal(),
  call: (d) => { if (!S.ui.busy) busy(cmd('match.call', { key: d.key })); },
  start: (d) => cmd('match.start', { mid: d.mid }).then(() => U.sfx.whistle()).catch(() => {}),
  swapSides: (d) => cmd('match.swapSides', { mid: d.mid }).catch(() => {}),
  win: (d, el, e) => {
    if (S.ui.busy) return; // a double tap must not record two games
    const r = el.getBoundingClientRect();
    el.style.setProperty('--x', `${e.clientX - r.left}px`); el.style.setProperty('--y', `${e.clientY - r.top}px`);
    const crawl = !!S.ui.crawl;
    S.ui.crawl = false;
    busy(cmd('match.win', { mid: d.mid, team: Number(d.team), crawl }));
  },
  goal: (d, el, e) => {
    if (S.ui.busy) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--x', `${e.clientX - r.left}px`); el.style.setProperty('--y', `${e.clientY - r.top}px`);
    busy(cmd('match.goal', { mid: d.mid, team: Number(d.team) }));
  },
  ungoal: (d) => cmd('match.goal', { mid: d.mid, team: Number(d.team), delta: -1 }).catch(() => {}),
  finish: async (d) => {
    if (await U.confirmBox('Wedstrijd afronden?', 'De spellen die nog open staan worden niet gespeeld. De uitslag telt met de spellen die al gespeeld zijn.', 'Afronden')) busy(cmd('match.finish', { mid: d.mid }));
  },
  toggleCrawl: () => { S.ui.crawl = !S.ui.crawl; render(); },
  tNew: () => tournamentModal(),
  tJoin: (d) => cmd('tourn.join', { tid: d.tid, pid: d.pid || S.cfg.me }).catch(() => {}),
  tLeave: (d) => cmd('tourn.leave', { tid: d.tid, pid: d.pid || S.cfg.me }).catch(() => {}),
  tAdd: (d) => tournamentAddModal(d.tid),
  tSwap: (d) => tournamentSwapModal(d.tid, Number(d.r), Number(d.i)),
  tLater: (d) => { if (!S.ui.busy) busy(cmd('tourn.later', { tid: d.tid, r: Number(d.r), i: Number(d.i) })); },
  challenge: async () => {
    if (await U.confirmBox('⚔️ Koning uitdagen?', `Je speelt 1 tegen 1 tegen ${names([S.state.title.king])}. Win je, dan neem je de titel over. Bij gelijkspel blijft de koning.`, 'Uitdagen')) cmd('title.challenge').catch(() => {});
  },
  titleAccept: () => { if (!S.ui.busy) busy(cmd('title.accept')); },
  titleDecline: async () => {
    if (await U.confirmBox('Uitdaging weigeren?', 'Dan ben je de titel kwijt: die gaat naar de hoogste op de 1 tegen 1-ranglijst.', 'Weigeren', true)) cmd('title.decline').catch(() => {});
  },
  titleWithdraw: () => cmd('title.withdraw').catch(() => {}),
  champHide: (d) => { hideChampion(d.year); render(); },
  tAway: (d) => cmd('tourn.away', { tid: d.tid, pid: d.pid, away: d.away === '1' }).catch(() => {}),
  tStart: async (d) => {
    if (!(await U.confirmBox('Toernooi starten?', 'Daarna kan niemand zich meer aanmelden en worden de wedstrijden ingedeeld.', 'Starten'))) return;
    try {
      await cmd('tourn.start', { tid: d.tid });
      location.hash = '#/arena'; // the matches are called from the arena
    } catch { /* toast shown */ }
  },
  tCall: (d) => { if (!S.ui.busy) busy(cmd('tourn.call', { tid: d.tid, r: Number(d.r), i: Number(d.i) })); },
  tCancel: async (d) => {
    if (await U.confirmBox('Toernooi stoppen?', 'Gespeelde wedstrijden blijven in de historie staan, de rest vervalt.', 'Stoppen', true, 'Doorgaan')) cmd('tourn.cancel', { tid: d.tid }).catch(() => {});
  },
  undo: async (d) => {
    if (await U.confirmBox('Vorig spel terugdraaien?', 'Het laatst ingevoerde spel van deze wedstrijd wordt weggehaald.', 'Terugdraaien')) cmd('match.undo', { mid: d.mid }).catch(() => {});
  },
  cancel: async (d) => {
    const m = S.state.active.find((x) => x.id === d.mid);
    const w = m ? matchWins(m) : [0, 0];
    if (m?.games.length && !(m.tid && w[0] === w[1])) {
      // Games were played: keep them (and drop the rest), or throw everything away?
      const n = m.games.length;
      const choice = await U.choiceBox('Wedstrijd annuleren?', `Er ${n === 1 ? 'is al 1 spel' : `zijn al ${n} spellen`} gespeeld.`, [
        { value: 'finish', label: `✔ Alleen de open spellen annuleren`, sub: `${n === 1 ? 'Het gespeelde spel telt' : `De ${n} gespeelde spellen tellen`} gewoon mee`, cls: 'primary' },
        { value: 'cancel', label: '✖ Hele wedstrijd annuleren', sub: 'Niets wordt opgeslagen, wie in de wachtrij stond, gaat daarin terug', cls: 'danger' },
      ]);
      if (choice === 'finish') busy(cmd('match.finish', { mid: d.mid }));
      if (choice === 'cancel') cmd('match.cancel', { mid: d.mid }).catch(() => {});
      return;
    }
    if (await U.confirmBox('Wedstrijd annuleren?', 'Er wordt niets opgeslagen. Wie in de wachtrij stond, krijgt de oude plek terug.', 'Annuleren', true, 'Doorspelen')) cmd('match.cancel', { mid: d.mid }).catch(() => {});
  },
  manual: () => manualModal(),
  setup: () => setupModal(),
  edit: (d) => editModal(S.history.find((m) => m.id === d.mid)),
  del: async (d) => {
    const m = S.history.find((x) => x.id === d.mid);
    if (await U.confirmBox('Wedstrijd verwijderen?', `${names(m.teams[0])} vs ${names(m.teams[1])} (${matchWins(m).join('-')}). Ratings worden opnieuw berekend.`, 'Verwijderen', true, 'Behouden')) cmd('match.delete', { mid: d.mid }).catch(() => {});
  },
  rank: (d) => { S.ui.rank = d.mode; render(); },
  rnew: (d) => { S.ui.rnew = !!d.on; render(); },
  // The ranking being looked at lasts as long as the visit: it is not saved,
  // so every visit opens on the one the admin chose.
  scope: (d) => { S.ui.scope = d.scope; render(); },
  // a second click on the same column turns the order around
  rsort: (d) => { S.ui.rdir = S.ui.rsort === d.by && S.ui.rdir !== 'up' ? 'up' : 'down'; S.ui.rsort = d.by; render(); },
  psort: (d) => { S.cfg.psort = d.by; saveCfg(); render(); },
  more: () => { S.ui.limit += 60; render(); },
  fullscreen: () => {
    S.ui.fs = !S.ui.fs;
    if (S.ui.fs) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    render();
  },
  // The phone as a button box: the box's picture, full screen, kept awake.
  scoreboard: () => {
    S.ui.board = !S.ui.board;
    S.ui.fs = false;
    S.link?.board?.(S.ui.board);
    if (S.ui.board) {
      if (location.hash && !location.hash.startsWith('#/arena')) location.hash = '#/arena';
      document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    } else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    render();
  },
  toggleMotion: (d, el) => { S.cfg.motion = el.checked; saveCfg(); render(); },
  toggleBarker: (d, el) => { S.cfg.barker = el.checked; saveCfg(); render(); if (el.checked) { U.unlockAudio(); barkerTest(); } },
  testBarker: () => { U.unlockAudio(); barkerTest(); },
  toggleSound: (d, el) => { S.cfg.sound = el.checked; U.sound.on = el.checked; saveCfg(); if (el.checked) U.sfx.ding(); },
  notify: async () => { await Notification.requestPermission(); render(); },
};

document.addEventListener('click', (e) => {
  const jump = e.target.closest('[data-jump]');
  if (jump) { // help: table of contents
    e.preventDefault();
    document.getElementById(jump.dataset.jump)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el || el.closest('.modal')) return;
  const fn = A[el.dataset.act];
  if (!fn) return;
  if (el.closest('#fx')) document.getElementById('fx').innerHTML = ''; // a choice in the big "your turn" message closes it
  if (el.tagName !== 'INPUT') e.preventDefault();
  fn(el.dataset, el, e);
});

document.addEventListener('change', (e) => {
  const k = e.target.dataset?.change;
  if (!k) return;
  S.ui[k] = e.target.value;
  S.ui.limit = 60;
  render();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && S.ui.fs) A.fullscreen();
  else if (e.key === 'Escape' && S.ui.board) A.scoreboard();
});

document.addEventListener('submit', async (e) => {
  const f = e.target;
  const kind = f.dataset?.form;
  if (!kind) return;
  e.preventDefault();
  if (kind === 'report') {
    const via = isWeb ? 'website' : 'webapp';
    const btn = f.querySelector('[type=submit]');
    btn.disabled = true;
    cmd('feedback', { kind: f.kind.value, title: f.title.value, text: f.text.value, via })
      .then(() => { f.title.value = ''; f.text.value = ''; U.toast('📮 Verstuurd, even geduld…', 'gold'); })
      .catch(() => {})
      .finally(() => { btn.disabled = false; });
    return;
  }
  if (kind === 'settings') {
    cmd('settings.update', { title: f.title.value, gamesPerMatch: Number(f.gamesPerMatch.value), scoring: f.scoring.value, goalsToWin: Number(f.goalsToWin.value) }).then(() => U.toast('Spelregels opgeslagen ✅', 'gold')).catch(() => {});
  }
});

// Unlock audio on the first interaction (browsers block autoplay).
document.addEventListener('pointerdown', () => U.unlockAudio(), { once: true });

boot();

// Leaving the browser's full screen (Esc, swipe, F11) also ends table mode.
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && (S.ui.fs || S.ui.board)) {
    if (S.ui.board) S.link?.board?.(false);
    S.ui.fs = false; S.ui.board = false; render();
  }
});
