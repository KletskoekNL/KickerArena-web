// Scoreboard mode: the phone becomes a button box. The picture is the one
// of the touch screen box (firmware/lib/kacore/touch.cpp), drawn on a stage
// of 480x320 box pixels that is scaled to fit the screen.
import { S, P, settings, goalsFor } from './store.js';
import { esc } from './ui.js';
import { matchWins } from './stats.js';
import { connBadge } from './views.js';

const TEAM = ['ZWART', 'WIT'];
const RESULT_MS = 60000; // how long a finished match stays on the screen

// at places an element on the stage, in box pixels.
const at = (x, y, w, h) => `left:${x / 4.8}%;top:${y / 3.2}%;width:${w / 4.8}%;height:${h / 3.2}%`;

const teamNames = (m, t) => m.teams[t].map((id) => P(id)?.name || '?');

function bar(left) {
  return `<div class="kb-bar"><span class="kb-left">${esc(left)}</span>
    ${connBadge(false)}
    <button class="kb-close" data-act="scoreboard" title="Scorebord sluiten">✕</button></div>`;
}

function pill(x, y, w, h, label, act, data = '', style = 'quiet', off = false) {
  return `<button class="kb-pill ${style}" style="${at(x, y, w, h)}" data-act="${act}" ${data} ${off ? 'disabled' : ''}>${label}</button>`;
}

function namesHTML(m, t) {
  return teamNames(m, t).map((n) => `<span>${esc(n)}</span>`).join('');
}

function gameLine(m, goals, w) {
  const n = m.games.length + 1;
  let s = m.target ? `POTJE ${n} · TOT ${m.target} WINST` : `POTJE ${n} VAN ${Math.max(settings().gamesPerMatch, m.games.length + 1)}`;
  if (goals && w[0] + w[1] > 0) s += ` · ${w[0]}-${w[1]}`;
  return s;
}

function playing(m) {
  const goals = goalsFor(m);
  const w = matchWins(m);
  const busy = !!S.ui.busy;
  const out = [bar(gameLine(m, goals, w))];
  const mid = `data-mid="${m.id}"`;
  if (goals) {
    const live = m.live?.length === 2 ? m.live : [0, 0];
    const flash = S.goalFlash && S.goalFlash.mid === m.id && Date.now() < S.goalFlash.until ? S.goalFlash.team : -1;
    for (const t of [0, 1]) {
      const x = t ? 272 : 8;
      out.push(`<button class="kb-face goal t${t} ${flash === t ? 'flash' : ''}" style="${at(x, 46, 200, 208)}" data-act="goal" ${mid} data-team="${t}" ${busy ? 'disabled' : ''}>
        <span class="kb-who">${esc(teamNames(m, t).join(' & '))}</span>
        <span class="kb-score">${live[t]}</span><span class="kb-plus">+ GOAL</span>${flash === t ? '<span class="kb-ball">⚽</span>' : ''}</button>`);
      out.push(pill(t ? 322 : 8, 262, 150, 50, 'GOAL TERUG', 'ungoal', `${mid} data-team="${t}"`, 'quiet', !live[t]));
    }
    out.push(`<div class="kb-colon" style="${at(208, 46, 64, 208)}">:</div>`);
    out.push(pill(166, 262, 148, 50, 'POTJE TERUG', 'undo', mid, 'quiet', !m.games.length));
    return out.join('');
  }
  const sw = 178;
  for (const t of [0, 1]) {
    out.push(`<button class="kb-face t${t}" style="${at(t ? 294 : 8, 46, sw, 208)}" data-act="win" ${mid} data-team="${t}" ${busy ? 'disabled' : ''}>
      <span class="kb-label">${TEAM[t]}</span><span class="kb-names">${namesHTML(m, t)}</span><span class="kb-big">WINT</span></button>`);
  }
  out.push(`<div class="kb-mid" style="${at(194, 46, 92, 64)}">${w[0]}-${w[1]}</div>`);
  out.push(`<button class="kb-crawl ${S.ui.crawl ? 'on' : ''}" style="${at(194, 118, 92, 136)}" data-act="toggleCrawl">
    <span class="kb-snail">🐌</span><span class="kb-label">KRUIPEN</span><small>${S.ui.crawl ? 'AAN' : '0 goals?'}</small></button>`);
  out.push(pill(130, 262, 220, 50, 'VORIG POTJE TERUG', 'undo', mid, 'quiet', !m.games.length));
  return out.join('');
}

function called(m) {
  const out = [bar('OPGEROEPEN')];
  for (const t of [0, 1]) {
    out.push(`<div class="kb-face t${t}" style="${at(t ? 244 : 8, 46, 228, 176)}">
      <span class="kb-label">${TEAM[t]}</span><span class="kb-names">${namesHTML(m, t)}</span></div>`);
  }
  out.push(`<div class="kb-vs" style="${at(212, 106, 56, 56)}">VS</div>`);
  out.push(pill(8, 232, 464, 80, '<span class="kb-whistle">📣</span>AFTRAP', 'start', `data-mid="${m.id}"`, 'gold big'));
  return out.join('');
}

function result(m) {
  const w = matchWins(m);
  const win = w[0] > w[1] ? 0 : w[1] > w[0] ? 1 : -1;
  const delta = (id) => m.games.reduce((s, g) => s + (g.delta?.[id] || 0), 0);
  const out = [bar('UITSLAG')];
  out.push(`<div class="kb-head gold" style="${at(0, 50, 480, 80)}">${win < 0 ? 'GELIJKSPEL' : `${TEAM[win]} WINT`}</div>`);
  if (win >= 0) out.push(`<div class="kb-cup" style="${at(24, 60, 60, 60)}">🏆</div><div class="kb-cup" style="${at(396, 60, 60, 60)}">🏆</div>`);
  for (const t of [0, 1]) {
    const ppl = m.teams[t].map((id) => {
      const d = delta(id);
      const ds = `${d >= 0 ? '+' : ''}${d.toFixed(1).replace('.', ',')}`;
      return `<span>${esc(P(id)?.name || '?')} <b class="${d >= 0 ? 'up' : 'down'}">${ds}</b></span>`;
    }).join('');
    out.push(`<div class="kb-face t${t} ${win >= 0 && win !== t ? 'lost' : ''}" style="${at(t ? 244 : 8, 142, 228, 150)}">
      <span class="kb-big">${w[t]}</span><span class="kb-names small">${ppl}</span></div>`);
  }
  out.push(`<div class="kb-foot" style="${at(0, 298, 480, 22)}">Een uitslag verbeteren doe je onder Historie</div>`);
  return out.join('');
}

function idle() {
  const q = S.state.queue?.length || 0;
  return `${bar(settings().title || 'KICKER ARENA')}
    <img class="kb-logo" src="img/logo.svg" alt="" style="${at(18, 78, 150, 150)}">
    <div class="kb-idle" style="${at(186, 70, 278, 200)}"><div class="kb-big">TAFEL VRIJ</div>
      <div class="kb-q">${q ? `In de rij: ${q}` : 'Niemand in de rij'}</div></div>`;
}

export function boardView() {
  const act = S.state.active;
  const m = act.find((x) => x.state === 'live') || act[0];
  const last = S.history[S.history.length - 1];
  let inner;
  if (m?.state === 'live') inner = playing(m);
  else if (m) inner = called(m);
  else if (last && Date.now() - last.finished < RESULT_MS) inner = result(last);
  else inner = idle();
  return `<section class="tablecard fs kboard"><div class="kb-stage">${inner}</div></section>`;
}
