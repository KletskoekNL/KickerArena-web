// The king of 1v1: the card on the arena and the kings so far.
import { S, P, me } from './store.js';
import { esc, avatar, who, ago } from './ui.js';

const DAYS = 14; // the server's TitleDays
const day = (ms) => new Date(ms).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
const times = (n) => (n === 1 ? '1× verdedigd' : `${n}× verdedigd`);

export function kingCard() {
  const t = S.state.title;
  const k = t?.king && P(t.king);
  if (!k) return '';
  const my = me()?.id;
  const c = t.challenge;
  const playing = S.state.active.some((m) => m.title);
  const reign = t.reigns[0];
  let foot = '';
  if (playing) foot = '<p class="muted small">⚔️ De titelwedstrijd is opgeroepen!</p>';
  else if (c) {
    const left = Math.max(1, Math.ceil((c.at + DAYS * 86400000 - Date.now()) / 86400000));
    foot = `<p class="small">⚔️ <b>${esc(P(c.pid)?.name || '?')}</b> daagt uit · nog ${left} ${left === 1 ? 'dag' : 'dagen'}</p>`;
    if (my === k.id) foot += '<div class="row"><button class="btn primary" data-act="titleAccept">📣 Nu spelen</button><button class="btn sm ghost danger" data-act="titleDecline">Weigeren</button></div><p class="muted small">Komt het nu niet uit? Laat de uitdaging dan gewoon staan.</p>';
    else if (my === c.pid) foot += '<button class="btn sm" data-act="titleWithdraw">Uitdaging intrekken</button>';
  } else if (my && my !== k.id) foot = '<button class="btn block" data-act="challenge">⚔️ Uitdagen</button>';
  return `<section class="card kingcard"><h2>👑 Koning 1 tegen 1 <a class="sub" href="#/fame">alle koningen →</a></h2>
    <div class="king">${avatar(k, 'm')}<span><b>${esc(k.name)}</b><br><span class="muted small">sinds ${ago(reign.from)} · ${times(reign.defended)}</span></span></div>${foot}</section>`;
}

export function kingSection() {
  const rs = S.state.title?.reigns;
  if (!rs?.length) return '';
  return `<h2 class="h2" style="margin-top:26px">⚔️ Koningen 1 tegen 1 <span class="sub">de titel verover je door de koning uit te dagen en te verslaan</span></h2>
    <section class="card"><table class="tbl"><tbody>${rs.slice(0, 10).map((r) => `<tr data-key="k-${r.from}"><td>${who(P(r.pid))}</td><td class="muted small">${day(r.from)} – ${r.to ? day(r.to) : 'nu'}</td><td class="muted small hide-s">${r.match ? 'gewonnen' : 'via de ranglijst'}</td><td class="num">${times(r.defended)}</td></tr>`).join('')}</tbody></table></section>`;
}
