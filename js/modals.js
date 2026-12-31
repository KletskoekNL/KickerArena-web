// Dialogs: identity, player editor, score entry, manual match, sign up others.
import { S, P, players, settings, cmd, saveCfg, names, pairHosted } from './store.js';
import { esc, pct, avatar, emojiMark, modal, closeModal, choiceBox, EMOJIS, COLORS, toast } from './ui.js';
import { qrSvg } from './qr.js';
import { whenOptions, whenMs, isLater, isOnline } from './bits.js';
import { editDialog, manualDialog } from './games.js';

const sorted = () => players().filter((p) => !p.retired).sort((a, b) => a.name.localeCompare(b.name));

export function setMe(id) {
  S.cfg.me = id;
  S.cfg.spectator = !id;
  saveCfg();
  S.link?.me(id || '');
  S.render();
}

// ---------------------------------------------------------------- identity
export function whoModal() {
  const ps = sorted();
  const m = modal(`<h3>🙋 Wie ben jij?</h3>
    <p class="muted">Kies je speler. Dit onthouden we op dit apparaat.</p>
    <div class="picker">${ps.map((p) => `<button data-pid="${esc(p.id)}">${avatar(p, 'l')}${esc(p.name)}</button>`).join('')}
      <button data-new="1"><span class="av l" style="--pc:#2a4">＋</span>Nieuwe speler</button></div>
    <div class="foot"><button class="btn" data-x="spect">Alleen kijken</button></div>`);
  m.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.pid) { closeModal(); setMe(b.dataset.pid); toast(`Hoi ${P(b.dataset.pid)?.name}! ⚽`, 'gold'); }
    else if (b.dataset.new) playerModal(null, true);
    else if (b.dataset.x === 'spect') { closeModal(); setMe(''); }
  });
}

// ---------------------------------------------------------------- pairing
/** Asks the web app for the server's pairing code. Remembered in this browser. */
export function pairModal(first) {
  const m = modal(`<h3>🔗 Koppelen met de server</h3>
    <p class="muted">${first ? 'Vul de koppelcode van de server in. Dat hoeft maar één keer: hij wordt onthouden.' : 'Vul de koppelcode van de andere server in. De webapp verbindt daarna met die server.'}
      Je vindt de code in het beheervenster van de server, en op de website van de server onder <i>Instellingen</i>.</p>
    <form class="col">
      <label class="f">Koppelcode <input type="text" name="code" class="code-in" placeholder="XXXX-XXXX-XXXX" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" autofocus required></label>
      <div class="err"></div>
      <div class="foot"><button type="button" class="btn" data-x="close">${first ? 'Later' : 'Annuleren'}</button><button class="btn primary" type="submit">Koppelen</button></div>
    </form>`);
  const input = m.querySelector('input');
  input.addEventListener('input', () => {
    const raw = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
    input.value = raw.replace(/(.{4})(?=.)/g, '$1-');
  });
  m.addEventListener('click', (e) => { if (e.target.closest('[data-x=close]')) closeModal(); });
  m.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const err = m.querySelector('.err');
    err.textContent = '';
    if (!pairHosted(input.value)) { err.textContent = 'Dat is geen geldige koppelcode. Hij bestaat uit 12 tekens, bijvoorbeeld ABCD-EFGH-JKLM.'; return; }
    S.link?.bye();
    location.reload();
  });
}

// ---------------------------------------------------------------- QR code
export function qrModal(title, text, note) {
  const m = modal(`<h3>${title}</h3>
    <div class="qrbox">${qrSvg(text, 240)}<code class="code ${text.length > 20 ? 'long' : ''}">${esc(text)}</code></div>
    ${note ? `<p class="muted small">${note}</p>` : ''}
    <div class="foot"><button class="btn" data-x="close">Sluiten</button></div>`);
  m.addEventListener('click', (e) => { if (e.target.closest('[data-x=close]')) closeModal(); });
}

// ---------------------------------------------------------------- player editor
export function playerModal(p, becomeMe = false) {
  let emoji = p?.emoji || EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
  let color = p?.color || COLORS[Math.floor(Math.random() * COLORS.length)];
  const m = modal(`<h3>${p ? '✏️ Speler bewerken' : '➕ Nieuwe speler'}</h3>
    <form class="col">
      <div class="row"><span class="av xl" id="pv" style="--pc:${esc(color)}">${emojiMark(emoji)}</span>
        <label class="f" style="flex:1">Naam <input type="text" name="name" maxlength="24" value="${esc(p?.name || '')}" autofocus required></label></div>
      <label class="f">Avatar</label>
      <div class="emojis">${EMOJIS.map((e) => `<button type="button" data-emoji="${e}" class="${e === emoji ? 'on' : ''}">${e}</button>`).join('')}</div>
      <label class="f">Shirtkleur</label>
      <div class="colors">${COLORS.map((c) => `<button type="button" data-color="${c}" style="background:${c}" class="${c === color ? 'on' : ''}"></button>`).join('')}</div>
      ${p ? `<label class="checkrow"><input type="checkbox" name="retired" ${p.retired ? 'checked' : ''}> Gestopt (het profiel verdwijnt uit de app; weer activeren kan alleen in het beheer)</label>` : ''}
      <div class="err"></div>
      <div class="foot"><button type="button" class="btn" data-x="close">Annuleren</button><button class="btn primary" type="submit">${p ? 'Opslaan' : 'Toevoegen'}</button></div>
    </form>`);
  const pv = m.querySelector('#pv');
  m.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.emoji) { emoji = b.dataset.emoji; pv.innerHTML = emojiMark(emoji); m.querySelectorAll('[data-emoji]').forEach((x) => x.classList.toggle('on', x === b)); }
    if (b.dataset.color) { color = b.dataset.color; pv.style.setProperty('--pc', color); m.querySelectorAll('[data-color]').forEach((x) => x.classList.toggle('on', x === b)); }
    if (b.dataset.x === 'close') closeModal();
  });
  m.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim();
    try {
      if (p) {
        await cmd('player.update', { id: p.id, name, emoji, color, retired: !!f.retired?.checked }, true);
        closeModal();
      } else {
        const id = await cmd('player.add', { name, emoji, color }, true);
        closeModal();
        if (becomeMe || !S.cfg.me) setMe(id);
      }
    } catch (err) { m.querySelector('.err').textContent = err.message; }
  });
}

export const editModal = (match) => editDialog(match, names, (a) => cmd('match.edit', a, true));

// ---------------------------------------------------------------- manual match
export function manualModal() {
  manualDialog(sorted(), settings().gamesPerMatch, async (a) => {
    await cmd('match.manual', a, true);
    toast('Wedstrijd opgeslagen ✅', 'gold');
  });
}

// ---------------------------------------------------------------- teams of your own
/** Chance for team a, by the ranking the table runs on (like the server). */
function chance(a, b, mode) {
  const r = (id) => { const p = P(id) || {}; const x = settings().rankingScope === 'season' ? p.season || p : p; return (mode === '1v1' ? x.solo : x.duo) ?? 1000; };
  const avg = (ids) => ids.reduce((s, id) => s + r(id), 0) / ids.length;
  return 1 / (1 + 10 ** ((avg(b) - avg(a)) / 400));
}

/** Choose who plays with whom, and call them to the table. */
export function setupModal() {
  let mode = '2v2', err = '';
  let spots = [null, null, null, null]; // Zwart, Zwart, Wit, Wit (1v1: Zwart, Wit)
  const size = () => (mode === '2v2' ? 2 : 1);
  const teams = () => [spots.slice(0, size()), spots.slice(size())];
  const m = modal('');
  const draw = () => {
    const busy = new Set(S.state.active.flatMap((x) => x.teams.flat()));
    spots = spots.map((id) => (id && !busy.has(id) ? id : null));
    const queue = S.state.queue.map((q) => q.pid);
    const place = (id) => (queue.includes(id) ? queue.indexOf(id) : queue.length);
    const ps = sorted().filter((p) => !busy.has(p.id) && !spots.includes(p.id)).sort((a, b) => place(a.id) - place(b.id));
    const full = spots.every(Boolean);
    const [z, w] = teams();
    const p = full ? chance(z, w, mode) : 0;
    const spot = (id, i) => (id ? `<button type="button" class="spot" data-spot="${i}" title="Weghalen">${avatar(P(id), 's')}<b>${esc(P(id)?.name)}</b><span class="x">✕</span></button>` : '<span class="spot empty-spot">kies een speler</span>');
    m.innerHTML = `<h3>✋ Zelf opstellen</h3>
      <div class="seg" style="align-self:flex-start"><button type="button" data-mode="2v2" class="${mode === '2v2' ? 'on' : ''}">2 tegen 2</button><button type="button" data-mode="1v1" class="${mode === '1v1' ? 'on' : ''}">1 tegen 1</button></div>
      <div class="slots" style="margin-top:12px">
        <div class="t r"><b><i class="tdot t0"></i>Team Zwart</b>${z.map((id, i) => spot(id, i)).join('')}</div>
        <div class="t b"><b><i class="tdot t1"></i>Team Wit</b>${w.map((id, i) => spot(id, i + size())).join('')}</div></div>
      ${full ? `<div class="odds"><div class="bar"><i class="r" style="width:${p * 100}%"></i><i class="b" style="width:${(1 - p) * 100}%"></i></div>
        <div class="lbl"><span>Zwart ${pct(p)}</span><span class="dim">winkans per spel</span><span>${pct(1 - p)} Wit</span></div></div>
        <div class="row"><button type="button" class="btn sm" data-x="flip">⇄ Kleuren wisselen</button>${mode === '2v2' ? '<button type="button" class="btn sm" data-x="fair">⚖️ Eerlijk verdelen</button>' : ''}</div>`
    : `<div class="picker pool">${ps.map((q) => `<button type="button" data-pid="${esc(q.id)}">${avatar(q, 'l')}${esc(q.name)}${queue.includes(q.id) ? `<small class="muted">${isLater(S.state.queue[place(q.id)]) ? 'in de rij, later' : 'in de rij'}</small>` : ''}</button>`).join('') || '<span class="muted">Er is niemand meer vrij.</span>'}</div>`}
      <p class="muted small">De wedstrijd telt gewoon mee. Iedereen ziet wie de opstelling maakte.</p>
      <div class="err">${esc(err)}</div>
      <div class="foot"><button type="button" class="btn" data-x="close">Annuleren</button><button type="button" class="btn primary" data-x="go" ${full ? '' : 'disabled'}>${S.state.active.length ? '📣 Oproepen (wacht op tafel)' : '📣 Naar de tafel!'}</button></div>`;
  };
  draw();
  m.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    err = '';
    if (b.dataset.x === 'close') return closeModal();
    if (b.dataset.mode && b.dataset.mode !== mode) {
      const chosen = spots.filter(Boolean);
      mode = b.dataset.mode;
      spots = Array.from({ length: 2 * size() }, (_, i) => chosen[i] || null);
    }
    if (b.dataset.pid) spots[spots.indexOf(null)] = b.dataset.pid;
    if (b.dataset.spot) spots[Number(b.dataset.spot)] = null;
    if (b.dataset.x === 'flip') spots = teams().reverse().flat();
    if (b.dataset.x === 'fair') {
      const [a, c, d, f] = spots;
      const off = (s) => Math.abs(chance(s.slice(0, 2), s.slice(2), mode) - 0.5);
      spots = [[a, c, d, f], [a, d, c, f], [a, f, c, d]].sort((x, y) => off(x) - off(y))[0];
    }
    if (b.dataset.x === 'go') {
      b.disabled = true; // a double tap must not call twice
      try {
        await cmd('match.setup', { mode, teams: teams() }, true);
        closeModal();
        location.hash = '#/arena';
        return;
      } catch (e2) { err = e2.message; }
    }
    draw();
  });
}

// ---------------------------------------------------------------- a time today
/** Asks for a time later today. Resolves to "HH:MM", or null when cancelled. */
export function timeModal(title, text) {
  return new Promise((resolve) => {
    const d = new Date(Date.now() + 30 * 60000);
    const start = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes() - (d.getMinutes() % 5)).padStart(2, '0')}`;
    const m = modal(`<h3>${title}</h3>
      <p class="muted">${text}</p>
      <form class="col"><div class="row" style="align-items:center"><input type="time" name="at" value="${start}" required class="time-in" autofocus><span class="muted small">vandaag</span></div>
        <div class="err"></div>
        <div class="foot"><button type="button" class="btn" data-x="close">Annuleren</button><button class="btn primary" type="submit">Kiezen</button></div></form>`);
    let done = false;
    const finish = (v) => { if (done) return; done = true; closeModal(); resolve(v); };
    m.querySelector('[data-x]').addEventListener('click', () => finish(null));
    m.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const at = e.target.at.value;
      if (!/^\d\d:\d\d$/.test(at) || whenMs(at) <= Date.now()) { m.querySelector('.err').textContent = 'Kies een tijdstip later vandaag.'; return; }
      finish(at);
    });
    // closed with Esc or a click next to it
    new MutationObserver((_, o) => { if (!m.isConnected) { o.disconnect(); finish(null); } }).observe(document.body, { childList: true });
  });
}

// ---------------------------------------------------------------- sign up someone else
export function signupOtherModal() {
  const MODES = { '2v2': ['2v2'], '1v1': ['1v1'], both: ['1v1', '2v2'] };
  const m = modal('');
  let at = ''; // "" = now, or HH:MM later today
  let custom = false; // typing a time of one's own
  const whenRow = () => {
    const opts = whenOptions();
    const own = at && !opts.includes(at);
    return `<div class="when" style="margin-top:14px"><span class="lbl">Wanneer?</span><span class="seg"><button data-at="" class="${at || custom ? '' : 'on'}">Nu</button>${opts.map((o) => `<button data-at="${o}" class="${at === o ? 'on' : ''}">${o}</button>`).join('')}<button data-other class="${own || custom ? 'on' : ''}">${own ? at : 'Anders…'}</button></span>
      ${custom ? '<input type="time" class="time-in sm" title="Een tijdstip later vandaag" autofocus>' : ''}</div>`;
  };
  const stepMode = () => {
    m.innerHTML = `<h3>➕ Iemand aanmelden</h3>
      <p class="muted">Stap 1: welke spelvorm?</p>
      <div class="choice" style="grid-template-columns:repeat(3,1fr)"><button data-mode="2v2"><b>2 tegen 2</b><small>met bondje</small></button><button data-mode="1v1"><b>1 tegen 1</b><small>duel</small></button><button data-mode="both"><b>Beide</b><small>maakt niet uit</small></button></div>
      ${whenRow()}
      <div class="foot"><button class="btn" data-x="close">Sluiten</button></div>`;
  };
  const stepPlayers = (mode, added = 0) => {
    const inQ = new Set(S.state.queue.map((q) => q.pid));
    const busy = new Set(S.state.active.flatMap((x) => x.teams.flat()));
    const ps = sorted().filter((p) => !inQ.has(p.id) && !busy.has(p.id));
    const label = { '2v2': '2 tegen 2', '1v1': '1 tegen 1', both: 'beide' }[mode];
    m.innerHTML = `<h3>➕ Iemand aanmelden</h3>
      <p class="muted">Stap 2: wie meld je aan voor <b>${label}</b>${at ? `, vanaf <b>${at}</b>` : ''}? Handig voor collega's zonder app, of die net de gang op liepen.${added ? ` <b>${added} aangemeld.</b>` : ''}</p>
      <div class="picker">${ps.map((p) => `<button data-pid="${esc(p.id)}">${avatar(p, 'l')}${esc(p.name)}</button>`).join('') || '<span class="muted">Iedereen staat al in de rij of speelt.</span>'}</div>
      <div class="foot"><button class="btn" data-x="back">← Andere spelvorm</button><button class="btn primary" data-x="close">Klaar</button></div>`;
    m.dataset.mode = mode; m.dataset.added = added;
  };
  stepMode();
  m.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.x === 'close') return closeModal();
    if (b.dataset.x === 'back') return stepMode();
    if (b.dataset.other !== undefined) { custom = true; at = ''; stepMode(); m.querySelector('.time-in')?.focus(); return; }
    if (b.dataset.at !== undefined) { at = b.dataset.at; custom = false; return stepMode(); }
    if (b.dataset.mode) return stepPlayers(b.dataset.mode);
    if (b.dataset.pid) {
      try {
        await cmd('queue.join', { pid: b.dataset.pid, modes: MODES[m.dataset.mode], from: at ? whenMs(at) : 0 });
        b.remove();
        m.dataset.added = Number(m.dataset.added) + 1;
      } catch { /* toast shown */ }
    }
  });
  m.addEventListener('change', (e) => {
    if (!e.target.matches('.time-in')) return;
    if (!e.target.value) return;
    if (whenMs(e.target.value) <= Date.now()) { toast('Kies een tijdstip later vandaag', 'err'); return; }
    at = e.target.value; custom = false;
    stepMode();
  });
}

// ---------------------------------------------------------------- tournaments
export function tournamentModal() {
  let format = 'knockout', mode = '2v2', target = 1;
  const m = modal(`<h3>🏅 Nieuw toernooi</h3>
    <form class="col">
      <label class="f">Naam <input type="text" name="name" maxlength="24" placeholder="Vrijdagmiddagbeker" autofocus></label>
      <div class="f"><span>Soort</span>
        <div class="choice" data-g="format">
          <button type="button" data-v="knockout" class="on"><b>Vaste teams</b><small>knock-out: wie verliest ligt eruit, tot er één team over is</small></button>
          <button type="button" data-v="rounds"><b>Wisselende teams</b><small>rondes met steeds andere partners; de meeste overwinningen wint</small></button>
        </div></div>
      <div class="row">
        <div class="f"><span>Spelvorm</span><span class="seg" data-g="mode"><button type="button" data-v="2v2" class="on">2 tegen 2</button><button type="button" data-v="1v1">1 tegen 1</button></span></div>
        <div class="f"><span>Wedstrijdlengte</span><span class="seg" data-g="target"><button type="button" data-v="1" class="on">1 spel</button><button type="button" data-v="2">Best of 3</button><button type="button" data-v="3">Best of 5</button></span></div>
      </div>
      <p class="muted small" id="tlen">In een toernooi heeft elke wedstrijd een winnaar nodig (geen 1-1). Bij <b>1 spel</b> beslist één spel; bij <b>best of 3</b> speel je door tot een team 2 spellen heeft gewonnen (dus 2 of 3 spellen); bij <b>best of 5</b> tot 3 gewonnen spellen.</p>
      <label class="f" id="rounds" style="display:none">Aantal rondes <input type="number" name="rounds" min="1" max="15" value="4" class="num-in"></label>
      <label class="checkrow" id="final" style="display:none"><input type="checkbox" name="final"> <span>🏆 Finale na de laatste ronde: 1 tegen 1 spelen de beste twee, 2 tegen 2 spelen nummer 1 en 4 tegen 2 en 3</span></label>
      <p class="muted small" id="hint">Teams worden eerlijk samengesteld: de sterkste speler met de zwakste. De favorieten komen elkaar pas laat tegen.</p>
      <div class="err"></div>
      <div class="foot"><button type="button" class="btn" data-x="close">Annuleren</button><button class="btn primary" type="submit">Aanmaken</button></div>
    </form>`);
  const f = m.querySelector('form');
  m.querySelector('[data-x=close]').onclick = closeModal;
  m.querySelectorAll('[data-g] button').forEach((b) => b.addEventListener('click', () => {
    const g = b.closest('[data-g]').dataset.g;
    b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    if (g === 'format') format = b.dataset.v;
    if (g === 'mode') mode = b.dataset.v;
    if (g === 'target') target = Number(b.dataset.v);
    m.querySelector('#rounds').style.display = format === 'rounds' ? '' : 'none';
    m.querySelector('#final').style.display = format === 'rounds' ? '' : 'none';
    m.querySelector('#hint').textContent = format === 'rounds'
      ? 'Elke ronde worden nieuwe wedstrijden ingedeeld met spelers met een vergelijkbare stand, en zo weinig mogelijk dezelfde partner. Wie uitzit, wisselt eerlijk.'
      : 'Teams worden eerlijk samengesteld: de sterkste speler met de zwakste. De favorieten komen elkaar pas laat tegen.';
  }));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await cmd('tourn.create', { name: f.name.value, format, mode, target, rounds: Number(f.rounds.value), final: f.final.checked }, true);
      closeModal();
      location.hash = '#/tourney';
    } catch (err) { m.querySelector('.err').textContent = err.message; }
  });
}

export function tournamentAddModal(tid) {
  const t = S.state.tournament;
  const ps = sorted().filter((p) => !t?.players.includes(p.id));
  const m = modal(`<h3>➕ Spelers toevoegen</h3>
    <div class="picker">${ps.map((p) => `<button data-pid="${esc(p.id)}">${avatar(p, 'l')}${esc(p.name)}</button>`).join('') || '<span class="muted">Iedereen doet al mee.</span>'}</div>
    <div class="foot"><button class="btn" data-x="close">Klaar</button></div>`);
  m.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.x) return closeModal();
    try { await cmd('tourn.join', { tid, pid: b.dataset.pid }); b.remove(); } catch { /* toast shown */ }
  });
}

/** Where pid plays in a running tournament from round `from` on: the slot
 *  and whether it has started. */
function placeOf(t, from, pid) {
  for (let r = from; r < t.plan.length; r++) {
    for (const sl of t.plan[r]) {
      if (!sl || !(sl.a || []).concat(sl.b || []).includes(pid) || (sl.win >= 0 && !sl.bye && t.format !== 'rounds')) continue;
      if (sl.win >= 0 && !sl.bye) return { sl, started: true };
      if (sl.bye) continue;
      const m = sl.mid && S.state.active.find((x) => x.id === sl.mid);
      return { sl, started: !!sl.mid && !(m?.state === 'called' && !m.games.length) };
    }
  }
  return null;
}

/** Who can best step in for someone in slot sl: free now, first who sits out,
 *  then who played least; someone who is online before someone who is not. */
function bestSubs(t, sl, from, ps) {
  const busy = new Set(S.state.active.filter((m) => m.id !== sl.mid).flatMap((m) => m.teams.flat()));
  const sit = t.format === 'rounds' ? t.sit?.[t.plan.length - 1] || [] : [];
  const played = (id) => t.table?.find((s) => s.pid === id)?.played ?? 0;
  const rank = (p) => (sit.includes(p.id) ? 0 : t.players.includes(p.id) ? 1 : 2);
  return ps.filter((p) => !busy.has(p.id) && !placeOf(t, from, p.id) && !t.away?.includes(p.id) && (t.players.includes(p.id) || isOnline(p.id)))
    .sort((a, b) => rank(a) - rank(b) || played(a.id) - played(b.id) || isOnline(b.id) - isOnline(a.id))
    .slice(0, 3).map((p) => p.id);
}

/** Someone is not there: replace a player of a match that has not started,
 *  swap with a player of another match, or (fixed teams) give up. */
export function tournamentSwapModal(tid, r, i) {
  const t = S.state.tournament;
  const sl = t?.plan[r]?.[i];
  if (!sl) return;
  const name = (id) => P(id)?.name || '?';
  const step1 = () => `<h3>🔁 Wie is er niet?</h3><p class="muted">Kies de speler die vervangen moet worden. Wat al gespeeld is, blijft staan.</p>
    <div class="picker">${sl.a.concat(sl.b).map((id) => `<button data-out="${esc(id)}">${avatar(P(id), 'l')}${esc(name(id))}</button>`).join('')}</div>
    ${t.format === 'knockout' ? `<div class="choices">${[sl.a, sl.b].map((tm, k) => `<button class="btn danger" data-quit="${k}"><b>🏳️ ${esc(tm.map(name).join(' & '))} ${tm.length === 1 ? 'geeft' : 'geven'} op</b><small>De tegenstander gaat door</small></button>`).join('')}</div>` : ''}
    <div class="foot"><button class="btn" data-x="close">Terug</button></div>`;
  const step2 = (out) => {
    const mates = (sl.a.includes(out) ? sl.a : sl.b);
    const ps = sorted().filter((p) => !mates.includes(p.id));
    const from = t.format === 'rounds' ? t.plan.length - 1 : r;
    const best = bestSubs(t, sl, from, ps);
    ps.sort((a, b) => (best.includes(a.id) ? best.indexOf(a.id) : 9) - (best.includes(b.id) ? best.indexOf(b.id) : 9));
    return `<h3>🔁 Wie speelt voor ${esc(name(out))}?</h3>
    <div class="picker">${ps.map((p) => {
      const at = placeOf(t, from, p.id);
      const note = at ? (at.sl === sl ? 'tegenstander' : at.started ? 'speelt al' : 'speelt ook') : !t.players.includes(p.id) ? 'doet nog niet mee' : t.away?.includes(p.id) ? 'pauze' : t.format === 'rounds' && t.sit?.[t.plan.length - 1]?.includes(p.id) ? 'zit uit' : '';
      return `<button data-in="${esc(p.id)}" class="${best.includes(p.id) ? 'best' : ''}">${avatar(p, 'l')}${esc(p.name)}${best.includes(p.id) ? '<small class="tip">👍 kan invallen</small>' : ''}${note ? `<small class="muted">${note}</small>` : ''}</button>`;
    }).join('')}</div>
    <div class="foot"><button class="btn" data-x="back">Terug</button></div>`;
  };
  let out = '';
  const m = modal(step1());
  m.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.x === 'close') return closeModal();
    if (b.dataset.x === 'back') { m.innerHTML = step1(); return; }
    if (b.dataset.out) { out = b.dataset.out; m.innerHTML = step2(out); return; }
    if (b.dataset.quit) {
      closeModal();
      const k = Number(b.dataset.quit);
      if (await choiceBox('Opgeven?', `${[sl.a, sl.b][k].map(name).join(' & ')} ${[sl.a, sl.b][k].length === 1 ? 'speelt' : 'spelen'} dan niet meer mee in dit toernooi.`, [{ value: 1, label: '🏳️ Opgeven', cls: 'danger' }])) {
        cmd('tourn.forfeit', { tid, r, i, team: k }).catch(() => {});
      }
      return;
    }
    if (b.dataset.in) {
      const inn = b.dataset.in;
      closeModal();
      let swap = false;
      const at = placeOf(t, t.format === 'rounds' ? t.plan.length - 1 : r, inn);
      if (at) {
        const opts = [];
        if (!at.started) opts.push({ value: 'swap', label: `🔁 Ruilen`, sub: `${name(inn)} en ${name(out)} wisselen van plaats`, cls: 'primary' });
        if (at.sl !== sl) opts.push({ value: 'replace', label: `➡️ Vervangen`, sub: `${name(inn)} speelt alleen dit potje in de plaats van ${name(out)}, naast het eigen potje. ${name(out)} doet daarna gewoon weer mee` });
        const what = at.sl === sl ? 'dit potje, bij de tegenstander' : at.started ? 'deze ronde al een ander potje' : 'een ander potje';
        const choice = await choiceBox(`${name(inn)} speelt al`, `${name(inn)} speelt in ${what}.`, opts, '✖ Annuleren');
        if (!choice) return;
        swap = choice === 'swap';
      }
      cmd('tourn.swap', { tid, r, i, pid: out, with: inn, swap }).catch(() => {});
    }
  });
}
