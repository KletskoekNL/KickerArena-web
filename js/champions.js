// The champions of every year that is over: the top of the ranking as it
// stood at the end of that year, with everyone starting at 1000 on 1 January.
// Nothing is stored: it is worked out from the matches, like the season.
import { S, P, players, stats, settings } from './store.js';
import { esc, who, r0, pct } from './ui.js';
import { ranking, settledIn, SETTLED } from './stats.js';
import { modeLabel } from './bits.js';

const jan1 = (y) => new Date(y, 0, 1).getTime();
const SHOW_DAYS = 14; // how long the arena congratulates
const HIDDEN = 'ka.champ';

/** The best three of a year in a mode; a player who stopped keeps the place. */
function top3(year, mode) {
  const all = players().map((p) => ({ ...p, retired: false }));
  return settledIn(ranking(all, stats({ from: jan1(year), to: jan1(year + 1) }).P, mode), mode).slice(0, 3);
}

/** The years that are over and had a champion, newest first. */
function pastYears() {
  if (!S.history.length) return [];
  const out = [];
  for (let y = new Date().getFullYear() - 1; y >= new Date(S.history[0].finished).getFullYear(); y--) {
    const modes = ['2v2', '1v1'].map((mode) => ({ mode, top: top3(y, mode) })).filter((x) => x.top.length);
    if (modes.length) out.push({ year: y, modes });
  }
  return out;
}

export function championsSection() {
  const years = pastYears();
  if (!years.length) return '';
  const line = (x, i) => `<div class="cl"><span>${['🥇', '🥈', '🥉'][i]}</span>${who(P(x.p.id))}<span class="num muted small">${r0(x.r)}${settings().hideCounts ? '' : ` · ${pct(x.s.byMode[x.mode].w / x.s.byMode[x.mode].g)} gewonnen`}</span></div>`;
  return `<h2 class="h2" style="margin-top:26px">👑 Kampioenen per jaar <span class="sub">de ranglijst op 31 december, vanaf ${SETTLED} spellen</span></h2>
    <div class="champs">${years.map(({ year, modes }) => `<section class="card" data-key="champ-${year}"><h3>${year}</h3>
      ${modes.map(({ mode, top }) => `<div class="cmode">${modeLabel(mode)}</div>${top.map((x, i) => line({ ...x, mode }, i)).join('')}`).join('')}</section>`).join('')}</div>`;
}

/** The first two weeks of January: who won last year. */
export function championBanner() {
  const now = new Date();
  if (now.getMonth() !== 0 || now.getDate() > SHOW_DAYS) return '';
  const year = now.getFullYear() - 1;
  let hidden = '';
  try { hidden = localStorage.getItem(HIDDEN) || ''; } catch { /* private window */ }
  if (hidden === String(year)) return '';
  const best = ['2v2', '1v1'].map((mode) => ({ mode, first: top3(year, mode)[0] })).filter((x) => x.first);
  if (!best.length) return '';
  return `<section class="wr-banner" data-act="goto" data-href="#/fame"><span class="wr-banner-ic">👑</span>
    <span><b>${best.map((x) => `${esc(x.first.p.name)} is kampioen ${modeLabel(x.mode)}`).join(' · ')} van ${year}!</b><small>Bekijk de top 3 in de Hall of Fame.</small></span>
    <span class="btn sm primary">Bekijken</span><button class="wr-banner-x" data-act="champHide" data-year="${year}" title="Verbergen">✕</button></section>`;
}

export function hideChampion(year) {
  try { localStorage.setItem(HIDDEN, String(year)); } catch { /* private window: back next time */ }
}
