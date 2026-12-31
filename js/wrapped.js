// KickerArena Wrapped: a player's year at the table, as a row of cards to
// tap through (like the stories on a phone). Everything is worked out here
// from the match history; the server knows nothing about it.
import { S, P, players, me, settings } from './store.js';
import { esc, avatar, confetti, copyText, toast, sfx } from './ui.js';
import { computeStats, matchWins, BADGES } from './stats.js';

const MONTHS = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
const DAYS = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
const TABLE_M = 1.4; // how far you crawl under a table, in metres
const CARD_MS = 12000; // a card turns over by itself after this long

const pick = (a, seed) => a[Math.abs(seed) % a.length];
const nl = (x, d = 0) => x.toLocaleString('nl-NL', { maximumFractionDigits: d, minimumFractionDigits: d });
const pctOf = (w, g) => (g ? w / g : 0);

/** The year Wrapped is about: this one, in January still the one before. */
export function wrappedYear(now = new Date()) {
  return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
}

/** Whether it is the season to point at Wrapped (December and January). */
export const wrappedSeason = (now = new Date()) => now.getMonth() === 11 || now.getMonth() === 0;

const inYear = (t, y) => t && new Date(t).getFullYear() === y;
const played = (m, id) => m.teams[0].includes(id) || m.teams[1].includes(id);

/** Whether a player has a Wrapped to show now: only in the season (December
 * and January), and only with something to look back on. */
export function hasWrapped(id, year = wrappedYear()) {
  return wrappedSeason() && S.history.some((m) => inYear(m.finished, year) && played(m, id));
}

// Once seen (or closed with ✕), the banner on the table page stays away for
// that year; the button on the profile stays for the rest of the season.
const SEEN = 'ka-wrapped-hide';
export function markWrappedSeen(year = wrappedYear()) {
  try { localStorage.setItem(SEEN, String(year)); } catch { /* private mode */ }
}

/** Whether Wrapped of this player may be shown (counts can be hidden). */
export const mayWrap = (id) => !settings().hideCounts || id === S.cfg.me;

// --------------------------------------------------------------- the numbers
export function computeWrapped(id, year) {
  const all = S.history.filter((m) => m.finished).sort((a, b) => a.finished - b.finished);
  const ms = all.filter((m) => inYear(m.finished, year) && played(m, id));
  if (!ms.length) return null;
  const w = {
    id, year, matches: ms.length, mw: 0, games: 0, wins: 0, minutes: 0,
    crawled: 0, crawlsGiven: 0, best: 0, worst: 0, delta: 0,
    color: [{ g: 0, w: 0 }, { g: 0, w: 0 }], partners: {}, opps: {},
    month: Array.from({ length: 12 }, () => ({ g: 0, w: 0 })), weekday: Array(7).fill(0), hour: Array(24).fill(0),
    days: {}, goalsFor: 0, goalsAgainst: 0, scored: 0, bigWin: null, modes: { '1v1': 0, '2v2': 0 },
    comebacks: 0, firstAt: ms[0].finished, lastAt: ms[ms.length - 1].finished,
  };
  let run = 0; // >0 wins in a row, <0 losses in a row
  for (const m of ms) {
    const t = m.teams[0].includes(id) ? 0 : 1;
    const mates = m.teams[t].filter((x) => x !== id), opps = m.teams[1 - t];
    const mw = matchWins(m);
    if (mw[t] > mw[1 - t]) w.mw++;
    w.modes[m.mode] = (w.modes[m.mode] || 0) + 1;
    const d = new Date(m.finished);
    w.weekday[d.getDay()]++;
    w.hour[d.getHours()]++;
    const dk = d.toISOString().slice(0, 10);
    w.days[dk] = (w.days[dk] || 0) + 1;
    w.minutes += m.started && m.finished > m.started && m.finished - m.started < 3 * 3600e3 ? (m.finished - m.started) / 60000 : 4 * m.games.length;
    let behind = false;
    const sofar = [0, 0];
    for (const g of m.games) {
      const won = g.w === t;
      w.games++;
      if (won) w.wins++;
      sofar[g.w]++;
      if (sofar[1 - t] > sofar[t]) behind = true;
      w.color[t].g++;
      if (won) w.color[t].w++;
      w.month[d.getMonth()].g++;
      if (won) w.month[d.getMonth()].w++;
      if (g.crawl) won ? w.crawlsGiven++ : w.crawled++;
      w.delta += g.delta?.[id] || 0;
      for (const x of mates) { const r = (w.partners[x] ??= { g: 0, w: 0 }); r.g++; if (won) r.w++; }
      for (const x of opps) { const r = (w.opps[x] ??= { g: 0, w: 0 }); r.g++; if (won) r.w++; }
      run = won ? Math.max(run, 0) + 1 : Math.min(run, 0) - 1;
      w.best = Math.max(w.best, run);
      w.worst = Math.max(w.worst, -run);
      if (g.score?.length === 2) {
        w.scored++;
        w.goalsFor += g.score[t];
        w.goalsAgainst += g.score[1 - t];
        const diff = g.score[t] - g.score[1 - t];
        if (won && (!w.bigWin || diff > w.bigWin.diff)) w.bigWin = { diff, s: [g.score[t], g.score[1 - t]], vs: opps };
      }
    }
    if (behind && mw[t] > mw[1 - t]) w.comebacks++;
  }

  // The rating: from before this year to its end, in the competition played most.
  const mode = w.modes['2v2'] >= w.modes['1v1'] ? '2v2' : '1v1';
  w.mode = mode;
  const start = new Date(year, 0, 1).getTime(), end = new Date(year + 1, 0, 1).getTime();
  const before = computeStats(all.filter((m) => m.finished < start), players());
  const after = computeStats(all.filter((m) => m.finished < end), players());
  const sb = before.P[id], sa = after.P[id];
  w.ratingFrom = sb?.rating[mode] ?? 1000;
  w.ratingTo = sa?.rating[mode] ?? w.ratingFrom;
  const line = (sa?.series[mode] || []).filter((x) => x.t >= start && x.t < end);
  w.line = [w.ratingFrom, ...line.map((x) => x.r)];
  const top = line.reduce((b, x) => (x.r > (b?.r ?? -Infinity) ? x : b), null);
  w.peak = top ? { r: top.r, t: top.t } : null;

  // Badges that came this year.
  const ctx = { king: new Set(), lantern: new Set(), duelking: new Set(), diver: new Set(), champs: new Set() };
  const has = (s) => (s ? BADGES.filter((b) => { try { return b.test(s, ctx); } catch { return false; } }) : []);
  const had = new Set(has(sb).map((b) => b.id));
  w.badges = has(sa).filter((b) => !had.has(b.id));

  // Compared with everyone who played this year.
  const per = {};
  for (const m of all) {
    if (!inYear(m.finished, year)) continue;
    for (const x of m.teams.flat()) per[x] = (per[x] || 0) + m.games.length;
  }
  const counts = Object.values(per);
  w.colleagues = counts.length;
  w.morePlayedThan = counts.length > 1 ? counts.filter((n) => n < w.games).length / (counts.length - 1) : 1;
  w.rank = counts.filter((n) => n > w.games).length + 1;
  w.allSame = counts.length > 1 && counts.every((n) => n === w.games);
  w.totalGames = all.filter((m) => inYear(m.finished, year)).reduce((n, m) => n + m.games.length, 0);

  const rel = (map, min) => Object.entries(map).map(([k, x]) => ({ p: P(k), ...x })).filter((x) => x.p && x.g >= min);
  w.buddy = rel(w.partners, 3).sort((a, b) => b.w - a.w || b.w / b.g - a.w / a.g)[0] || null;
  w.mostWith = rel(w.partners, 1).sort((a, b) => b.g - a.g)[0] || null;
  w.nemesis = rel(w.opps, 3).sort((a, b) => (b.g - b.w) - (a.g - a.w) || a.w / a.g - b.w / b.g)[0] || null;
  w.victim = rel(w.opps, 3).sort((a, b) => b.w - a.w || b.w / b.g - a.w / a.g)[0] || null;
  if (w.victim && w.nemesis && w.victim.p.id === w.nemesis.p.id) w.victim = null;
  const dl = Object.entries(w.days).sort((a, b) => b[1] - a[1]);
  w.busiest = dl.length ? { day: dl[0][0], n: dl[0][1] } : null;
  w.bestMonth = w.month.map((x, i) => ({ ...x, i })).filter((x) => x.g).sort((a, b) => b.w - a.w || b.w / b.g - a.w / a.g)[0];
  w.favDay = w.weekday.indexOf(Math.max(...w.weekday));
  w.favHour = w.hour.indexOf(Math.max(...w.hour));
  w.persona = persona(w);
  return w;
}

// What sort of player this was, in one funny title.
function persona(w) {
  const p = pctOf(w.wins, w.games);
  if (w.crawled >= 5 && w.crawled >= w.crawlsGiven * 2) return { ic: '🐌', t: 'De Tapijtinspecteur', d: 'Niemand kent de onderkant van de tafel zo goed als jij.' };
  if (p >= 0.65 && w.games >= 20) return { ic: '🤖', t: 'De Terminator', d: 'Kwam, zag en nam iedereen alles af.' };
  if (w.rank === 1 && w.colleagues >= 3 && !w.allSame) return { ic: '🪑', t: 'Het Tafelmeubilair', d: 'Niemand stond vaker aan de stangen. Heb je eigenlijk nog een bureau?' };
  if (w.crawlsGiven >= 5) return { ic: '🧹', t: 'De Bezemwagen', d: 'Jij stuurde ze met bosjes onder de tafel.' };
  if (w.comebacks >= 3) return { ic: '🦸', t: 'De Comeback Kid', d: 'Achter staan? Dan begint het voor jou pas.' };
  if (p >= 0.55) return { ic: '⚡', t: 'De Scherpschutter', d: 'Vaker winst dan verlies, en dat weet iedereen.' };
  if (p >= 0.45) return { ic: '⚖️', t: 'De Evenwichtskunstenaar', d: 'Precies in het midden. Zen aan de tafel.' };
  if (p >= 0.35) return { ic: '🌈', t: 'De Optimist', d: 'Volgende potje gaat ’m worden. Echt.' };
  return { ic: '🎈', t: 'De Sfeermaker', d: 'Winnen is leuk, maar jij maakt het gezellig.' };
}

// --------------------------------------------------------------- the cards
const num = (v, d = 0, suffix = '') => `<b class="wr-num" data-to="${v}" data-d="${d}" data-suffix="${esc(suffix)}">${nl(0, d)}${esc(suffix)}</b>`;
const face = (p, size = 'xl') => (p ? avatar(p, size) : '');
const nameOf = (p) => esc(p?.name || '?');

function cards(w) {
  const p = P(w.id);
  const first = p.name.split(' ')[0];
  const seed = w.games * 7 + w.wins;
  const pc = pctOf(w.wins, w.games);
  const out = [];
  const card = (theme, html) => out.push({ theme, html });

  // 1. hello
  card('intro', `<div class="wr-pop wr-logo">⚽</div>
    <div class="wr-kicker">KickerArena Wrapped</div>
    <div class="wr-year wr-pop2">${w.year}</div>
    <div class="wr-av wr-pop3">${face(p)}</div>
    <h2>${esc(first)}, wat een jaar!</h2>
    <p>Pak een kop koffie, leg de stangen neer. We kijken terug.</p>
    <div class="wr-hint">tik om verder te gaan →</div>`);

  // 2. how much
  const coffees = Math.round(w.minutes / 5);
  card('volume', `<div class="wr-emoji wr-float">⏱️</div>
    <p>Je stond dit jaar aan de tafel voor</p>
    <div class="wr-big">${num(w.matches)}</div><p class="wr-unit">wedstrijden</p>
    <div class="wr-row"><div><div class="wr-mid">${num(w.games)}</div><small>spellen</small></div><div><div class="wr-mid">${num(Math.round(w.minutes))}</div><small>minuten</small></div></div>
    <p class="wr-joke">${pick([
      `Dat is zo'n ${nl(coffees)} koffiepauzes. Je baas hoeft het niet te weten.`,
      `Genoeg tijd om ${nl(Math.max(1, Math.round(w.minutes / 100)))} films te kijken. Jij koos voor kickeren. Goede keus.`,
      `In die tijd had je ${nl(Math.round(w.minutes / 2))} mails kunnen beantwoorden. Had.`,
    ], seed)}</p>`);

  // 3. win rate
  const ring = Math.round(pc * 100);
  card('wins', `<p>Van al die spellen won je er</p>
    <div class="wr-ring" style="--p:${ring}"><div>${num(ring, 0, '%')}</div></div>
    <p><b>${nl(w.wins)}</b> gewonnen, <b>${nl(w.games - w.wins)}</b> verloren · <b>${nl(w.mw)}</b> van de ${nl(w.matches)} wedstrijden gewonnen</p>
    <p class="wr-joke">${pc >= 0.6 ? pick(['Collega’s fluisteren je naam bij de koffieautomaat. Uit angst.', 'Is dit nog sport, of al een misdrijf?'], seed)
      : pc >= 0.5 ? pick(['Meer winst dan verlies. De boekhouding is tevreden.', 'Net in de plus. Precies genoeg om erover op te scheppen.'], seed)
        : pc >= 0.4 ? pick(['Bijna in evenwicht. Bijna.', 'Het lag aan de tafel. Die helt over. Echt waar.'], seed)
          : pick(['Winnen is ook maar een mening.', 'Je hebt vooral heel veel ervaring opgedaan.'], seed)}</p>`);

  // 4. rating
  const up = w.ratingTo - w.ratingFrom;
  const lo = Math.min(...w.line), hi = Math.max(...w.line);
  const pts = w.line.map((r, i) => `${(i / Math.max(1, w.line.length - 1)) * 300},${hi === lo ? 60 : 110 - ((r - lo) / (hi - lo)) * 100}`).join(' ');
  card(up >= 0 ? 'rating-up' : 'rating-down', `<div class="wr-emoji">${up >= 0 ? '📈' : '📉'}</div>
    <p>Je rating (${w.mode === '2v2' ? '2 tegen 2' : '1 tegen 1'}) ging van</p>
    <div class="wr-row wr-ratings"><div class="wr-mid">${nl(Math.round(w.ratingFrom))}</div><div class="wr-arrow">→</div><div class="wr-mid">${num(Math.round(w.ratingTo))}</div></div>
    <svg class="wr-spark" viewBox="-5 0 310 120" preserveAspectRatio="none"><polyline points="${pts}" /></svg>
    ${w.peak ? `<p>Hoogste punt: <b>${nl(Math.round(w.peak.r))}</b> op ${new Date(w.peak.t).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })}</p>` : ''}
    <p class="wr-joke">${up >= 30 ? 'Een raket. Houston, we hebben een kickeraar.' : up >= 0 ? 'Stijgende lijn. Je moeder is trots.' : up > -30 ? 'Een klein dipje. Noem het een strategische terugtrekking.' : 'Het ging vooral naar beneden. Maar wel met stijl.'}</p>`);

  // 5. streaks
  card('streak', `<div class="wr-emoji wr-flame">🔥</div>
    <p>Je langste winstreeks</p>
    <div class="wr-big">${num(w.best)}</div><p class="wr-unit">spellen op rij gewonnen</p>
    <p class="wr-sub">En je langste reeks de andere kant op: <b>${nl(w.worst)}</b> ${w.worst === 1 ? 'spel' : 'spellen'} 🧊</p>
    <p class="wr-joke">${w.best >= 8 ? 'Onstuitbaar. Er is een tafel naar je vernoemd. (Niet echt.)' : w.best >= 4 ? 'Lekker op dreef. Even voelde je je onoverwinnelijk.' : 'Elke reeks begint met één. Volgend jaar de rest.'}</p>`);

  // 6. buddy
  if (w.buddy || w.mostWith) {
    const b = w.buddy || w.mostWith;
    card('buddy', `<p>Je beste maatje aan de tafel</p>
      <div class="wr-pair"><div class="wr-av">${face(p, 'l')}</div><div class="wr-heart wr-beat">❤️</div><div class="wr-av">${face(b.p, 'l')}</div></div>
      <h2>${nameOf(b.p)}</h2>
      <p>Samen <b>${nl(b.w)}</b> van de ${nl(b.g)} spellen gewonnen (${Math.round(pctOf(b.w, b.g) * 100)}%)</p>
      <p class="wr-joke">${pick(['Vraag maar vast een samenlevingscontract aan.', 'Jullie zijn het Bert en Ernie van de kantine.', 'Sommige mensen hebben een partner. Jullie hebben een stang.'], seed)}</p>`);
  }

  // 7. nemesis
  if (w.nemesis) {
    const n = w.nemesis;
    card('nemesis', `<div class="wr-emoji">😈</div>
      <p>Je aartsvijand</p>
      <div class="wr-av wr-shake">${face(n.p)}</div>
      <h2>${nameOf(n.p)}</h2>
      <p>Versloeg je <b>${nl(n.g - n.w)}</b> keer in ${nl(n.g)} spellen</p>
      <p class="wr-joke">${pick(['Misschien een keer koffie voor halen? Met suiker. Veel suiker.', 'Je droomt er ’s nachts nog van. Dat geeft niks.', 'Niet boos worden. Wraak is een gerecht dat je in 2-1 serveert.'], seed)}</p>
      ${w.victim ? `<div class="wr-mini">En je favoriete slachtoffer: ${face(w.victim.p, 's')} <b>${nameOf(w.victim.p)}</b>, ${nl(w.victim.w)} keer verslagen 😇</div>` : ''}`);
  }

  // 8. crawling
  const metres = w.crawled * TABLE_M;
  card('crawl', `<div class="wr-snail">🐌</div>
    <p>Onder de tafel</p>
    <div class="wr-row"><div><div class="wr-mid">${num(w.crawled)}</div><small>keer zelf gekropen</small></div><div><div class="wr-mid">${num(w.crawlsGiven)}</div><small>keer anderen laten kruipen</small></div></div>
    <p class="wr-joke">${w.crawled === 0 ? 'Nul keer gekropen. Je knieën danken je.'
      : `Dat is <b>${nl(metres, 1)} meter</b> op handen en knieën. ${metres >= 10 ? 'Nog even en je kunt meedoen aan de Elfstedentocht. Op je knieën.' : 'De schoonmaker is je dankbaar.'}`}
    ${w.crawlsGiven > w.crawled ? ' Je deelt dus meer uit dan je krijgt. Netjes.' : ''}</p>`);

  // 9. colour
  const [z, wi] = w.color;
  const zb = Math.round(pctOf(z.g, z.g + wi.g) * 100);
  const favC = pctOf(z.w, z.g) >= pctOf(wi.w, wi.g) ? 0 : 1;
  card('color', `<p>Met welke poppetjes?</p>
    <div class="wr-split"><div class="wr-z" style="flex:${Math.max(zb, 8)}">⚫ ${zb}%</div><div class="wr-w" style="flex:${Math.max(100 - zb, 8)}">⚪ ${100 - zb}%</div></div>
    <p>Als Zwart won je <b>${Math.round(pctOf(z.w, z.g) * 100)}%</b>, als Wit <b>${Math.round(pctOf(wi.w, wi.g) * 100)}%</b></p>
    <h2>Jouw geluksploeg: ${favC ? 'Wit ⚪' : 'Zwart ⚫'}</h2>
    <p class="wr-joke">${favC ? 'De witte poppetjes deden het dit jaar voor jou. Ze verdienen een extra poetsbeurt.' : 'De zwarte poppetjes deden het dit jaar voor jou. Trouwe mannetjes, die.'}</p>`);

  // 10. when
  const h = w.favHour;
  const kind = h < 10 ? ['☕', 'Ochtendmens', 'Nog voor de eerste mail al aan de stangen.']
    : h < 14 ? ['🥪', 'Lunchpauzeheld', 'Eten kan ook staand. Tussen twee potjes door.']
      : h < 17 ? ['😴', 'Middagdipverdrijver', 'Waarom koffie als je ook kunt kickeren?']
        : ['🌙', 'Overwerker', 'Als iedereen naar huis gaat, begint jouw dienst pas.'];
  const fri = w.weekday[5] / w.matches >= 0.3;
  card('time', `<div class="wr-emoji wr-float">${fri ? '🍻' : kind[0]}</div>
    <p>Je favoriete moment</p>
    <h2>${fri ? 'Vrijdagmiddagborrelaar' : kind[1]}</h2>
    <p>Op <b>${DAYS[w.favDay]}</b> speelde je het meest, het liefst rond <b>${h}:00</b></p>
    ${w.busiest ? `<p class="wr-sub">Je drukste dag: <b>${new Date(w.busiest.day).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}</b> met ${nl(w.busiest.n)} wedstrijden. Wat was er die dag?</p>` : ''}
    <p class="wr-joke">${fri ? 'Het weekend begint bij jou aan de kickertafel.' : kind[2]}</p>`);

  // 11. months
  const maxM = Math.max(1, ...w.month.map((x) => x.g));
  card('months', `<p>Je jaar in spellen</p>
    <div class="wr-bars">${w.month.map((x, i) => `<div class="wr-bar ${w.bestMonth?.i === i ? 'best' : ''}" style="--h:${(x.g / maxM) * 100}%;--d:${i * 60}ms"><i style="--wh:${x.g ? (x.w / x.g) * 100 : 0}%"></i><small>${MONTHS[i]}</small></div>`).join('')}</div>
    ${w.bestMonth ? `<p>Je topmaand: <b>${MONTHS[w.bestMonth.i]}</b> met ${nl(w.bestMonth.w)} gewonnen spellen 🏆</p>` : ''}
    <p class="wr-joke">${pick(['Goud = gewonnen. De rest noemen we training.', 'Elke balk is een verhaal. Sommige verhalen lopen slecht af.'], seed)}</p>`);

  // 12. goals (only when goals were counted)
  if (w.scored >= 3) {
    card('goals', `<div class="wr-emoji wr-spin">⚽</div>
      <p>In de spellen waarin goals werden geteld</p>
      <div class="wr-row"><div><div class="wr-mid">${num(w.goalsFor)}</div><small>goals gemaakt</small></div><div><div class="wr-mid">${num(w.goalsAgainst)}</div><small>tegen</small></div></div>
      ${w.bigWin ? `<p>Je grootste zege: <b>${w.bigWin.s[0]}-${w.bigWin.s[1]}</b> tegen ${w.bigWin.vs.map((x) => esc(P(x)?.name || '?')).join(' & ')}</p>` : ''}
      <p class="wr-joke">${w.goalsFor >= w.goalsAgainst ? 'Meer erin dan eruit. Zo hoort het.' : 'De keeper had het druk dit jaar. Heel druk.'}</p>`);
  }

  // 13. badges
  card('badges', `<p>Nieuwe badges dit jaar</p>
    ${w.badges.length ? `<div class="wr-badges">${w.badges.slice(0, 12).map((b, i) => `<div class="wr-badge" style="--d:${i * 90}ms" title="${esc(b.desc)}"><span>${b.ic}</span><small>${esc(b.name)}</small></div>`).join('')}</div>
      <h2>${num(w.badges.length)} ${w.badges.length === 1 ? 'badge' : 'badges'}</h2>`
      : '<div class="wr-emoji">🫙</div><h2>Geen nieuwe badges</h2>'}
    <p class="wr-joke">${w.badges.length >= 5 ? 'Je kast puilt uit. Tijd voor een tweede kast.' : w.badges.length ? 'Weer wat blinkends erbij.' : 'Je had ze al allemaal. Of nog geen. Wij zeggen niks.'}</p>`);

  // 14. compared with the rest
  if (w.colleagues >= 2 && w.allSame) {
    card('rank', `<div class="wr-emoji wr-float">🤝</div>
      <p>Vergeleken met de ${nl(w.colleagues)} spelers van ${w.year}</p>
      <h2>Precies evenveel gespeeld</h2>
      <p>Iedereen stond dit jaar <b>${nl(w.games)}</b> spellen aan de tafel. Geen uitzondering.</p>
      <p class="wr-joke">Jullie zijn allemaal even verslaafd. Dat heet teamgeest.</p>`);
  } else if (w.colleagues >= 2) {
    card('rank', `<p>Vergeleken met de ${nl(w.colleagues)} spelers van ${w.year}</p>
      <div class="wr-big">${num(Math.round(w.morePlayedThan * 100), 0, '%')}</div>
      <p class="wr-unit">van je collega's speelde minder dan jij</p>
      <p>Jij speelde <b>${nl(w.games)}</b> van de ${nl(w.totalGames)} spellen van het hele jaar: plek <b>${w.rank}</b> in de stang-uren</p>
      <p class="wr-joke">${w.rank === 1 ? 'Nummer 1. Er hangt een plaquette met jouw naam. In onze gedachten.' : w.morePlayedThan >= 0.5 ? 'Bovenste helft. De tafel kent je bij naam.' : 'Kwaliteit boven kwantiteit, toch?'}</p>`);
  }

  // 15. who you are, to share
  const shareText = `Mijn KickerArena Wrapped ${w.year} ⚽\n${w.persona.ic} ${w.persona.t}\n🎮 ${w.matches} wedstrijden, ${w.games} spellen\n🏆 ${Math.round(pc * 100)}% gewonnen\n🔥 ${w.best} op rij\n🐌 ${w.crawled}× gekropen, ${w.crawlsGiven}× laten kruipen${w.buddy ? `\n❤️ Beste maatje: ${w.buddy.p.name}` : ''}${w.nemesis ? `\n😈 Aartsvijand: ${w.nemesis.p.name}` : ''}`;
  card('outro', `<p>Dit was jouw ${w.year}. Je bent…</p>
    <div class="wr-persona wr-pop">${w.persona.ic}</div>
    <h2 class="wr-title">${esc(w.persona.t)}</h2>
    <p>${esc(w.persona.d)}</p>
    <div class="wr-sum">
      <div><b>${nl(w.matches)}</b><small>wedstrijden</small></div><div><b>${Math.round(pc * 100)}%</b><small>gewonnen</small></div>
      <div><b>${nl(w.best)}</b><small>op rij</small></div><div><b>${nl(w.crawled)}</b><small>gekropen</small></div>
    </div>
    <div class="wr-actions"><button class="btn primary" data-wr="share">📋 Kopieer om te delen</button><button class="btn" data-wr="again">↺ Nog een keer</button></div>
    <p class="wr-joke">Tot volgend jaar aan de tafel! 👋</p>`);
  out.shareText = shareText;
  return out;
}

// --------------------------------------------------------------- the player
let cur = null; // { el, list, i, timer, start, paused }

export function openWrapped(id = S.cfg.me, year = wrappedYear()) {
  const w = computeWrapped(id, year);
  if (!w) { toast(`Nog geen wedstrijden in ${year}`); return; }
  closeWrapped();
  if (id === S.cfg.me) markWrappedSeen(year);
  const list = cards(w);
  const el = document.createElement('div');
  el.className = 'wrapped';
  el.innerHTML = `<div class="wr-bars-top">${list.map(() => '<i><b></b></i>').join('')}</div>
    <button class="wr-close" data-wr="close" title="Sluiten">✕</button>
    <div class="wr-deck">${list.map((c, i) => `<section class="wr-card t-${c.theme}" data-i="${i}"><div class="wr-in">${c.html}</div></section>`).join('')}
      <button class="wr-arrow-btn prev" data-wr="prev" aria-label="Vorige kaart">‹</button><button class="wr-arrow-btn next" data-wr="next" aria-label="Volgende kaart">›</button></div>`;
  document.body.appendChild(el);
  document.body.classList.add('wr-open');
  cur = { el, list, i: -1, share: list.shareText };
  el.addEventListener('click', onClick);
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  document.addEventListener('keydown', onKey);
  show(0);
}

export function closeWrapped() {
  if (!cur) return;
  clearTimeout(cur.timer);
  cur.el.remove();
  document.body.classList.remove('wr-open');
  window.dispatchEvent(new Event('ka-render')); // the banner on the table page goes away
  document.removeEventListener('keydown', onKey);
  cur = null;
}

function show(i) {
  if (!cur) return;
  if (i >= cur.list.length) i = cur.list.length - 1;
  if (i < 0) i = 0;
  const changed = i !== cur.i;
  cur.i = i;
  cur.el.querySelectorAll('.wr-card').forEach((c, k) => c.classList.toggle('on', k === i));
  cur.el.querySelectorAll('.wr-bars-top i').forEach((b, k) => { b.className = k < i ? 'done' : k === i ? 'now' : ''; });
  const bar = cur.el.querySelectorAll('.wr-bars-top i')[i];
  bar.style.setProperty('--ms', `${CARD_MS}ms`);
  if (changed) {
    countUp(cur.el.querySelector('.wr-card.on'));
    if (i === 0 || i === cur.list.length - 1) setTimeout(() => confetti(['#ffc83d', '#ff70a6', '#7b2cbf', '#1d9bf0', '#ffffff'], 140), 250);
    try { sfx.click?.(); } catch { /* no sound */ }
  }
  arm();
}

function arm() {
  clearTimeout(cur.timer);
  cur.el.classList.remove('paused');
  if (cur.i < cur.list.length - 1) cur.timer = setTimeout(() => show(cur.i + 1), CARD_MS);
}

function countUp(card) {
  for (const el of card?.querySelectorAll('.wr-num') || []) {
    const to = Number(el.dataset.to), d = Number(el.dataset.d), suffix = el.dataset.suffix || '';
    const t0 = performance.now(), dur = 1100;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = nl(to * (1 - (1 - k) ** 3), d) + suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

// A tap on the left third of a card goes back, elsewhere on to the next one.
function onClick(e) {
  const a = e.target.closest('[data-wr]')?.dataset.wr;
  if (a === 'close') closeWrapped();
  else if (a === 'prev') show(cur.i - 1);
  else if (a === 'next') show(cur.i + 1);
  else if (a === 'again') show(0);
  else if (a === 'share') copyText(cur.share).then(() => toast('Gekopieerd: plak het in de groepsapp 📋', 'gold'));
  else if (!a && !cur.held && e.target.closest('.wr-card')) {
    const r = e.target.closest('.wr-deck').getBoundingClientRect();
    show(e.clientX - r.left < r.width / 3 ? cur.i - 1 : cur.i + 1);
  }
}

// Holding a finger on a card pauses it, as with stories.
function onDown(e) {
  if (!e.target.closest('.wr-card') || e.target.closest('[data-wr]')) return;
  cur.downAt = Date.now();
  cur.held = false;
  cur.holdT = setTimeout(() => { cur.held = true; clearTimeout(cur.timer); cur.el.classList.add('paused'); }, 300);
}
function onUp() {
  if (!cur) return;
  clearTimeout(cur.holdT);
  if (cur.held) { setTimeout(() => { if (cur) cur.held = false; }, 50); arm(); }
}

function onKey(e) {
  if (e.key === 'Escape') closeWrapped();
  else if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); show(cur.i + 1); }
  else if (e.key === 'ArrowLeft') show(cur.i - 1);
}

/** A banner for the table page in the season, for whoever is logged in. */
export function wrappedBanner() {
  const m = me();
  if (!m || !wrappedSeason()) return '';
  const y = wrappedYear();
  let seen = '';
  try { seen = localStorage.getItem(SEEN) || ''; } catch { /* private mode */ }
  if (seen === String(y) || !hasWrapped(m.id, y)) return '';
  return `<section class="wr-banner" data-act="wrapped" data-pid="${esc(m.id)}">
    <span class="wr-banner-ic">🎁</span><span><b>Jouw KickerArena Wrapped ${y} staat klaar!</b><small>Je jaar aan de tafel in ${y}: winst, maatjes, aartsvijanden en kruipmeters.</small></span>
    <span class="btn sm primary">Bekijken</span><button class="wr-banner-x" data-act="wrappedHide" title="Verbergen">✕</button></section>`;
}
