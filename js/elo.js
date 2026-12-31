// The Elo of the server, worked out again in the browser.
//
// The server replays every finished match from 1000 and stores what each
// game did on the game itself (g.delta). For a shorter period that is not
// the answer: there everyone starts at 1000 again, so the win chance and
// the K of every match are different. This module is the mirror of
// gameDeltas/replay in internal/app/model.go, so any period can be worked
// out here without asking the server.
//
// It is kept honest by its test: replaying the whole history must give
// exactly the delta the server stored on every game.

export const START = 1000;

/** Games in a mode after which a player is no longer new (the server's K drops). */
const NEW_UNTIL = 10;

const expected = (ra, rb) => 1 / (1 + 10 ** ((rb - ra) / 400));

const avg = (rs, ids, mode) => {
  if (!ids.length) return START;
  let s = 0;
  for (const id of ids) s += rs[id] ? rs[id][mode].r : START;
  return s / ids.length;
};

const blank = () => ({ '1v1': { r: START, n: 0 }, '2v2': { r: START, n: 0 } });

/** What one game is worth, before the margin: K × margin × (score − chance). */
function gameDeltas(rs, m) {
  const ea = expected(avg(rs, m.teams[0], m.mode), avg(rs, m.teams[1], m.mode));
  const ks = {};
  for (const t of m.teams) for (const id of t) ks[id] = !rs[id] || rs[id][m.mode].n < NEW_UNTIL ? 32 : 20;
  const out = m.games.map((g) => {
    const sa = g.w === 1 ? 0 : 1;
    // A bigger win counts a little more: by goal difference when the goals
    // were counted, otherwise only a whitewash (crawl).
    let margin = 1;
    if (g.score?.length === 2 && Math.max(g.score[0], g.score[1]) > 0) {
      margin = 0.75 + (0.5 * Math.abs(g.score[0] - g.score[1])) / Math.max(g.score[0], g.score[1]);
    } else if (g.crawl) margin = 1.25;
    const d = {};
    for (let t = 0; t < 2; t++) {
      const s = t === 1 ? 1 - sa : sa, e = t === 1 ? 1 - ea : ea;
      for (const id of m.teams[t]) d[id] = Math.round(ks[id] * margin * (s - e) * 10) / 10;
    }
    return d;
  });
  return { ea, out };
}

/**
 * Replays the matches given (finished, oldest first) from 1000 and returns
 * what every game of them did: deltas.get(match id)[game index][player id],
 * and the win chance per match in prob.
 */
export function replay(history) {
  const rs = {};
  const deltas = new Map(), prob = new Map();
  for (const m of history) {
    for (const t of m.teams) for (const id of t) rs[id] ??= blank();
    const { ea, out } = gameDeltas(rs, m);
    deltas.set(m.id, out);
    prob.set(m.id, ea);
    for (const d of out) {
      for (const [id, v] of Object.entries(d)) {
        rs[id][m.mode].r += v;
        rs[id][m.mode].n++;
      }
    }
  }
  return { deltas, prob };
}
