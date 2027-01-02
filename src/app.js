// ---------- Helpers ----------
const app = document.getElementById('app');
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  kids.flat(9).forEach(c => { if (c != null && c !== false) e.append(c.nodeType ? c : String(c)); });
  return e;
}
const btn = (label, cls, onclick, extra) => h('button', { type: 'button', class: 'btn ' + cls, onclick, ...extra }, label);
function paint(...kids) {
  const id = document.activeElement && document.activeElement.id, y = scrollY;
  let sel = null; try { sel = document.activeElement.selectionStart; } catch (e) {}
  app.replaceChildren(...kids.flat(9).filter(Boolean));
  scrollTo(0, y);
  const f = id && document.getElementById(id);
  if (f) { f.focus({ preventScroll: true }); try { if (sel != null) f.setSelectionRange(sel, sel); } catch (e) {} }
}
// The Devil's game lives in this tab only: it survives a refresh and is erased when the tab closes.
// Phones keep just a name, room code and rejoin key, so a player can get back to their seat.
const shelf = k => k === 'host' ? sessionStorage : localStorage;
const store = {
  get(k) { try { return JSON.parse(shelf(k).getItem('messiah-' + k)); } catch (e) { return null; } },
  set(k, v) { try { shelf(k).setItem('messiah-' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { shelf(k).removeItem('messiah-' + k); } catch (e) {} }
};
function randomText(n, chars) { return Array.from(crypto.getRandomValues(new Uint32Array(n)), x => chars[x % chars.length]).join(''); }
const newCode = () => randomText(5, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
const newId = () => randomText(16, 'abcdefghijklmnopqrstuvwxyz0123456789');
const PEER_PREFIX = 'messiah-mafia-';
const peerOptions = window.MESSIAH_PEER || {};   // leave unset to use the free PeerJS service
let wake = null;
async function keepAwake() { try { wake = await navigator.wakeLock.request('screen'); } catch (e) {} }

const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
function flashText(f) {
  if (f.kind === 'town') return ['God wins the bet', 'The last mafia is gone. The town wins.'];
  if (f.kind === 'mafia') return ['The Devil wins', 'There are as many mafia as everyone else. Humans did the rest.'];
  return [f.big || 'My mafia still remains', f.line || 'The game goes on.'];
}
let flashTimer;
function showFlash(f) {
  const [big, small] = flashText(f), el = document.getElementById('flash');
  closeRules();   // something happened, so bring people back to the game
  clearTimeout(flashTimer);
  el.className = 'show ' + (f.kind === 'town' ? 'town' : f.big && f.kind === 'remains' ? 'omen' : '');
  el.replaceChildren(glass(f.kind === 'town' ? 'dawn' : f.kind === 'mafia' ? 'devil' : f.art || 'mafia'), h('div', { class: 'stamp' }, big), h('p', {}, small), h('span', {}, 'Tap to continue'));
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  flashTimer = setTimeout(hideFlash, 6000);
}
function hideFlash() { clearTimeout(flashTimer); document.getElementById('flash').className = ''; }
document.getElementById('flash').addEventListener('click', hideFlash);

// The Devil's screen shows every secret, so it can be covered when the tablet is on the table.
function coverScreen() {
  const el = document.getElementById('flash'); clearTimeout(flashTimer);
  el.className = 'show cover'; el.replaceChildren(glass('devil'), h('div', { class: 'stamp' }, 'The Devil is watching'), h('span', {}, 'Devil, tap to uncover'));
}

// ---------- Rules: one tap away on every screen ----------
function ruleBody(b) {
  return b.map(x => typeof x === 'string' ? h('p', {}, x)
    : x.items ? h('ul', { class: 'rl' }, x.items.map(([t, d]) => h('li', {}, h('p', {}, h('b', {}, t), ' ', d))))
    : h('ol', { class: 'rl' }, x.steps.map(([t, d]) => h('li', {}, h('p', {}, h('b', {}, t), ' ', d)))));
}
function rolesRule() {
  return { art: 'mafia', title: 'The roles', body: [{ items: Object.entries(ROLES).map(([k, r]) => [r.name + ':', r.desc]) }] };
}
function openRules(id) {
  const el = document.getElementById('rules'), book = [...(G ? [DEVIL_BOOK] : []), ...BOOK.slice(0, 3), rolesRule(), ...BOOK.slice(3)];
  el.replaceChildren(h('div', { class: 'sheet' },
    h('div', { class: 'top' }, h('h1', {}, 'Rules'), btn('Close rules', 'mini', closeRules, { id: 'closerules' })),
    book.map(s => h('details', { open: s.id === (id || (G ? 'running' : 'wager')) }, h('summary', {}, icon(s.art), h('span', {}, s.title)), ruleBody(s.body)))));
  el.className = 'show'; el.scrollTop = 0; document.getElementById('closerules').focus({ preventScroll: true });
}
function closeRules() { document.getElementById('rules').className = ''; }
document.getElementById('rulesbtn').addEventListener('click', () => openRules());
addEventListener('keydown', e => { if (e.key === 'Escape') closeRules(); });
const more = (label, id) => h('button', { type: 'button', class: 'more-link', onclick: () => openRules(id) }, label);

// ---------- Home ----------
function home(msg) {
  const code = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
  const saved = store.get('host');
  const join = () => {
    const c = document.getElementById('code').value.trim().toUpperCase(), n = document.getElementById('name').value.trim();
    if (!c || !n) return home2('Enter the room code and your name.');
    startPlayer({ code: c, name: n, secret: newId() });
  };
  const home2 = m => { document.getElementById('err').textContent = m; };
  paint(
    h('div', { class: 'hero' }, glass('messiah'), h('h1', {}, 'Messiah'), h('p', {}, 'The Devil bet God that humans would destroy each other. Prove him wrong.')),
    h('section', { class: 'card' }, h('h2', {}, 'What is this?'),
      h('p', {}, 'A game of Mafia for 7 to 13 people in the same room. Your phone keeps your secret role. The lying, accusing and voting out happen face to face.'), btn('Read the rules', '', () => openRules('wager')), h('a', { class: 'more-link', href: 'rulebook.pdf', target: '_blank' }, 'Get the rulebook as a PDF')),
    h('section', { class: 'card' },
      h('h2', {}, 'Take a seat'),
      h('p', {}, 'Ask whoever is running the game for the room code.'),
      h('label', { for: 'code' }, 'Room code'),
      h('input', { id: 'code', class: 'code-in', maxlength: 5, autocapitalize: 'characters', autocomplete: 'off', value: code }),
      h('label', { for: 'name' }, 'Your name'),
      h('input', { id: 'name', maxlength: 20, autocomplete: 'off', onkeydown: e => { if (e.key === 'Enter') join(); } }),
      h('p', { id: 'err', class: 'err', role: 'alert' }, msg || ''),
      btn('Join game', 'primary', join)),
    !code && h('section', { class: 'card' },
      h('h2', {}, 'Running the game?'),
      h('p', {}, 'Whoever runs the game plays the Devil, who sees everything but can\u2019t speak. Open the room on a tablet and keep this page open until the game ends. You don\u2019t get a role.'),
      saved && btn('Return to room ' + saved.code, 'primary', () => startHost(saved)),
      btn('Open a new room', '', () => startHost(null))),
    !code && h('section', { class: 'card' },
      h('h2', {}, 'Practise alone'),
      h('p', {}, 'Be the Devil with eight bots, and look inside any of their phones. No other devices or internet needed.'),
      btn('Start a practice game', '', startPractice)));
}

// ---------- The Devil ----------
let G = null, ui = {}, conns = new Map(), undo = null, hostPeer = null, askTimer = null;
function freshGame(code) { return { code, phase: 'lobby', round: 1, players: [], ballots: [], open: null, night: null, outs: [], used: [], flashes: 0, askEvery: 0 }; }
const saveHost = () => store.set('host', G);

function startHost(saved) {
  G = saved || freshGame(newCode());
  if (!G.outs) G.outs = [];
  ui = { net: G.practice ? '' : 'Opening the room\u2026' }; undo = null;
  keepAwake(); drawHost(); if (!G.practice) openHostPeer(0);
  clearInterval(askTimer);
  askTimer = setInterval(() => {
    if (!G || G.phase !== 'play' || !G.askEvery || G.open || ui.mode || offering()) return;
    if (Date.now() - (G.lastAsk || 0) >= G.askEvery * 60000) ask();
  }, 5000);
}
function startPractice() {
  const g = freshGame('PLAY');
  g.practice = true;
  shuffle(Object.entries(LINEUPS[8]).flatMap(([r, n]) => Array(n).fill(r))).forEach(r => addBot(g, r));
  startHost(g); saveHost();
}
// The offer closes by itself, and seconds tick on every screen that shows them
setInterval(() => {
  if (G && G.phase === 'play' && G.deal && G.deal.state === 'open' && G.deal.until && Date.now() > G.deal.until) { closeDeal(G); sync(); }
  document.querySelectorAll('[data-until]').forEach(e => { e.textContent = Math.max(0, Math.ceil((e.dataset.until - Date.now()) / 1000)); });
}, 250);
const secondsLeft = until => h('b', { class: 'count', 'data-until': until }, Math.max(0, Math.ceil((until - Date.now()) / 1000)));
// Bots act one at a time, like people reaching for their phones
setInterval(() => {
  if (!G || G.phase !== 'play') return;
  if (ui.autoSteal && canSteal()) {   // 'Play this step for me' plays the Devil's hand too
    const k = G.offer.length && Math.random() < .85 ? any(G.offer) : 'pass', r = possible(G, 'resurrection') && !clash(G, k) && Math.random() < .6 ? any(raisable(G)).id : null;
    ui.autoSteal = false; chooseStolen(G, k, null, r); return sync();
  }
  for (const p of shuffle(G.players.filter(p => p.bot && p.id !== ui.mine))) {
    const m = botMove(G, p);
    if (!m || (m.t === 'order' && alive(G).some(q => q.role === 'mafia' && (!q.bot || q.id === ui.mine)))) continue;
    return act(p, m);
  }
}, window.MESSIAH_BOT_MS || 700);
const online = p => p.bot || conns.has(p.id);
function openHostPeer(tries) {
  const code = G.code;
  const p = hostPeer = new Peer(PEER_PREFIX + code, peerOptions);
  p.on('open', () => { ui.net = ''; saveHost(); drawHost(); });
  p.on('connection', c => {
    c.on('data', m => { try { onPlayerMessage(c, m); } catch (e) { console.error(e); } });
    c.on('close', () => { if (c.pid && conns.get(c.pid) === c) { conns.delete(c.pid); drawHost(); } });
  });
  p.on('disconnected', () => { if (hostPeer === p && !p.destroyed) setTimeout(() => { try { if (p.disconnected && !p.destroyed) p.reconnect(); } catch (e) {} }, 2000); });
  p.on('error', e => {
    if (hostPeer !== p) return;
    if (e.type === 'unavailable-id') {
      p.destroy();
      if (!G.players.length && tries < 1) G.code = newCode();
      ui.net = 'Reopening the room\u2026'; drawHost();
      setTimeout(() => { if (G && G.code) openHostPeer(tries + 1); }, 3000);
    } else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
      ui.net = 'No connection. Check the tablet\u2019s internet. Retrying\u2026'; drawHost();
      if (p.destroyed || !p.id || !p.open) { p.destroy(); setTimeout(() => { if (G && hostPeer === p) openHostPeer(tries); }, 4000); }
    }
  });
}
function onPlayerMessage(c, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'join') {
    const secret = String(m.secret || ''), name = String(m.name || '').trim().slice(0, 20);
    let p = G.players.find(x => x.secret === secret);
    if (!p) {
      if (secret.length < 10 || !name) return;
      if (G.phase !== 'lobby') return c.send({ t: 'no', why: 'This game has already started. Ask the Devil to let you in next game.' });
      if (G.players.some(x => x.name.toLowerCase() === name.toLowerCase())) return c.send({ t: 'no', why: 'Someone is already using that name. Try another.' });
      p = { id: newId(), secret, name, alive: true, role: null, score: RULES.start, trend: 0, inbox: [] };
      G.players.push(p);
    }
    c.pid = p.id; c.seen = Date.now();
    const old = conns.get(p.id);
    conns.set(p.id, c);
    if (old && old !== c) old.close();
    return sync();
  }
  c.seen = Date.now();
  if (m.t === 'pong') return;
  const p = c.pid && byId(G, c.pid);
  if (!p) return;
  if (m.t === 'leave' && G.phase === 'lobby') { G.players = G.players.filter(x => x !== p); conns.delete(p.id); return sync(); }
  act(p, m);
}
function act(p, m) {
  if (G.phase !== 'play') return;
  if (m.t === 'vote') castVote(G, p.id, m.target, m.ballot);
  if (m.t === 'miracle') chooseMiracle(G, p.id, m.kind, m.target, m.raise);
  if (m.t === 'deal') reachDeal(G, p.id);
  if (m.t === 'order') giveOrder(G, p.id, m.kind, m.target);
  if (!p.alive && m.t === 'whisper') {
    const to = byId(G, m.to), text = String(m.text || '').trim().slice(0, 120);
    if (to && to.alive && text) p.whisper = { to: to.id, text };
  }
  if (!p.alive && m.t === 'bet') { const b = byId(G, m.target); if (b && b.alive) p.bet = b.id; }
  sync();
}
function sync() {
  land();
  saveHost();
  conns.forEach((c, id) => { if (c.open && byId(G, id)) c.send({ t: 'view', view: viewFor(G, id), flash: G.flash || null }); });
  drawHost();
}
function flashAll(line, big, art) {
  const w = winner(G);
  if (w) { G.winner = w; G.phase = 'over'; G.open = null; note(G, w === 'town' ? 'dawn' : 'mafia', w === 'town' ? 'The town won.' : 'The mafia won.'); }
  G.flash = { n: ++G.flashes, room: G.code, kind: w || 'remains', line, big, art };
  showFlash(G.flash);
}
function land() {   // one or two miracles just happened
  const l = G.landed;
  if (!l || !l.length) return;
  G.landed = null;
  flashAll(l.map(x => x.text).join(' ') + ' Mafia still remains.', l.map(x => MIRACLES[x.kind].name).join(' and '), l[0].kind);
}
const remember = () => { undo = JSON.stringify(G); };
function undoLast() {
  const f = G.flashes; G = JSON.parse(undo); G.flashes = f; undo = null; ui.mode = null; hideFlash(); G.flash = null; sync();
}
const offering = () => G.deal && G.deal.state === 'open';
function ask() { G.lastAsk = Date.now(); openBallot(G); sync(); }

function pickRow(label, key, list, none) {
  return h('div', { class: 'pick' }, h('h3', {}, label), h('div', { class: 'chips' },
    list.map(p => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(ui.n[key] === p.id), onclick: () => { ui.n[key] = p.id; drawHost(); } }, p.name)),
    none && h('button', { type: 'button', class: 'chip', 'aria-pressed': String(ui.n[key] === null), onclick: () => { ui.n[key] = null; drawHost(); } }, none)));
}
function joinUrl() { return location.href.split(/[?#]/)[0] + '?code=' + G.code; }
function qrBox() {
  const q = qrcode(0, 'M'); q.addData(joinUrl()); q.make();
  const d = h('div', { class: 'qr', role: 'img', 'aria-label': 'QR code to join room ' + G.code });
  d.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  return d;
}

function drawHost() {
  if (!G) return;
  const net = ui.net && h('p', { class: 'notice' }, ui.net);
  if (G.phase === 'lobby') return paint(net, drawLobby());
  if (G.phase === 'over') return paint(net, drawOverHost());
  const bots = G.players.some(p => p.bot), wide = innerWidth >= 1100, phones = ui.phone && byId(G, ui.phone);
  const god = [h('div', { class: 'col first' }, drawControls()), h('div', { class: 'col second' }, drawTable(), drawSecrets(), drawStory(G.log))];
  const head = h('div', { class: 'head full' }, h('h1', {}, 'Round ' + G.round), h('small', {}, alive(G).length + ' alive, ' + plural(alive(G).filter(p => p.role === 'mafia').length, 'mafia').replace('mafias', 'mafia')),
    btn('Cover screen', 'mini', coverScreen));
  const tabs = bots && !wide && h('div', { class: 'tabs full' }, [[null, 'Devil\u2019s tablet'], [ui.phone || G.players[0].id, 'Players\u2019 phones']].map(([v, l]) =>
    h('button', { type: 'button', class: 'chip', 'aria-pressed': String(!!v === !!phones), onclick: () => { ui.phone = v; if (!v) ui.mine = null; drawHost(); scrollTo(0, 0); } }, l)));
  if (phones && !wide) return paint(net, tabs, h('div', { class: 'full col' }, !bots && btn('Back to the Devil\u2019s tablet', '', () => { ui.phone = null; drawHost(); }), drawPhone(phones)));
  if (bots && wide && !phones) ui.phone = G.players[0].id;
  paint(net, tabs, head, h('div', { class: 'desk full' + (wide && ui.phone ? ' withphone' : '') }, god, wide && ui.phone && h('div', { class: 'col phonecol' }, drawPhone(byId(G, ui.phone)))));
}
addEventListener('resize', () => { if (G && G.phase === 'play' && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)) drawHost(); });

// Any player's phone, exactly as they see it. Bots can be played by hand; real players can only be looked at.
const seats = {};
function drawPhone(p) {
  const v = viewFor(G, p.id), key = G.round + G.phase + (v.ballot ? v.ballot.id : '');
  const s = seats[p.id] = seats[p.id] || {};
  if (s.key !== key) { const role = s.role; for (const k in s) delete s[k]; s.key = key; s.role = role; }
  const mine = p.bot && ui.mine === p.id;
  return h('section', { class: 'card' }, h('h2', {}, p.name + '\u2019s phone'),
    h('div', { class: 'chips' }, G.players.map(q => h('button', { type: 'button', class: 'chip', 'aria-label': 'Show ' + q.name + '\u2019s phone', 'aria-pressed': String(q === p), onclick: () => { ui.phone = q.id; if (ui.mine) ui.mine = q.bot ? q.id : null; drawHost(); } }, q.name))),
    p.bot ? btn(mine ? 'Let the bot play again' : 'Play this phone myself', mine ? 'primary' : '', () => { ui.mine = mine ? null : p.id; drawHost(); }) : h('p', { class: 'hint' }, 'You can look, but only ' + p.name + ' can tap.'),
    h('div', { class: 'device', inert: !mine }, playerScreen(v, s, m => act(p, m), drawHost)));
}

function roomFlash(line, art) { flashAll(line, null, art); sync(); }
function recordNight(n) {
  remember(); const r = resolveNight(G, { doctor: null, worker: null, detective: null, ...n }); ui.mode = null;
  roomFlash(r === 'killed' ? byId(G, n.target).name + ' was killed in the night.' : 'Nobody died last night.', r === 'killed' ? 'mafia' : 'holy');
}
function voteOut(id) {
  remember(); G.outs.push(id); kill(G, id, 'voted out'); ui.mode = null; roomFlash(byId(G, id).name + ' was voted out.', 'ghost');
}
function goNext() {
  remember(); const r = nextRound(G); G.lastAsk = Date.now();
  roomFlash([...r.fallen.map(p => p.name + (/deal/.test(p.how) ? ' broke the Devil\u2019s deal and died.' : ' refused the mafia and died.')), 'Round ' + G.round + ' begins. Scores have changed.'].filter(Boolean).join(' '), r.fallen.length ? 'ghost' : 'devil');
}
function offerDeal() {
  remember(); if (!openDeal(G)) return;
  G.deal.until = Date.now() + (DEAL.seconds + 4) * 1000;   // 4 seconds for the flash
  roomFlash('The Devil has an offer. Look at your phones.', 'devil');
}
// The Devil's own words, or an idea from the list with a name filled in
function drawTask(d) {
  const L = ui.every ? RITUALS : TASKS, idea = L[ui.idea], who = idea && idea[1].includes('#'), fill = n => { ui.task = idea[1].replace('#', n); drawHost(); };
  return [h('p', {}, d.name + ' owes you a task. Write anything you like, or start from an idea.'),
    h('div', { class: 'chips big' }, [[false, 'Once'], [true, 'Every round']].map(([v, l]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(!!ui.every === v), onclick: () => { if (!!ui.every !== v && idea) { ui.task = ''; ui.idea = null; } ui.every = v; drawHost(); } }, l))),
    h('p', { class: 'hint' }, ui.every ? 'They repeat it every round and may never say why. If they miss a round or admit it\u2019s your deal, they die. While they keep it up, they come back if they\u2019re killed.' : 'They do it once this round, and then you owe them a return.'),
    h('div', { class: 'chips ideas' }, L.map((t, i) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(ui.idea === i), onclick: () => { ui.idea = i; ui.task = t[1].includes('#') ? '' : t[1]; drawHost(); } }, t[0]))),
    who && [h('h3', {}, idea[0] + ': who?'), h('div', { class: 'chips' }, alive(G).filter(p => p !== d).map(p => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(ui.task === idea[1].replace('#', p.name)), onclick: () => fill(p.name) }, p.name)))],
    h('label', { for: 'task' }, 'Task for ' + d.name),
    h('textarea', { id: 'task', maxlength: 140, rows: 2, value: ui.task || '', oninput: e => { ui.task = e.target.value; document.getElementById('tasksend').disabled = !ui.task.trim(); } }),
    h('p', { class: 'hint' }, 'Only ' + d.name + ' sees it. Ask for something they can do at the table and you can judge. Don\u2019t give away anyone\u2019s real role. ' + (mustTask(G) ? 'You have to send it this round.' : 'You can also wait until next round.')),
    btn('Send the task', stepNow() === 'task' ? 'primary' : 'danger', () => sendTask(ui.task, ui.every), { id: 'tasksend', disabled: !(ui.task || '').trim() })];
}
function sendTask(text, every) { remember(); giveTask(G, text, every); ui.task = ''; ui.idea = null; ui.every = false; sync(); }
// The step the Devil should do now
function stepNow() {
  if (!G.night) return 'night';
  if (G.open || !G.ballots.length) return 'vote';
  if (mustTask(G)) return 'task';
  if (G.outs.length < outsAllowed(G)) return 'out';
  return dealPending(G) ? 'deal' : orderPending(G) ? 'pawn' : 'next';
}
function playStep() {
  const s = stepNow();
  if (s === 'night') recordNight(botNight(G));
  else if (s === 'vote' && canOffer(G) && (G.round === DEAL.rounds[1] || Math.random() < .6)) offerDeal();
  else if (s === 'vote') { if (!G.open) { ui.autoSteal = true; ask(); } }
  else if (canTask(G) && (s === 'task' || Math.random() < .5)) { const e = Math.random() < .5; sendTask(anyTask(G, e), e); }
  else if (s === 'out') { const id = botHands(G); if (owes(id)) G.deal.done = Math.random() < .75; voteOut(id); }
  else if (s === 'deal') { G.deal.done = Math.random() < .75; saveHost(); drawHost(); }
  else if (s === 'pawn') { G.pawn.followed = Math.random() < .7; saveHost(); drawHost(); }
  else goNext();
}

function drawLobby() {
  const n = G.players.length, maf = G.players.filter(p => p.role === 'mafia').length, un = G.players.filter(p => !p.role).length;
  const why = n < 4 ? 'You need at least 4 players.' : un ? plural(un, 'player') + ' still need' + (un === 1 ? 's' : '') + ' a role.' :
    !maf ? 'Someone has to be mafia.' : maf * 2 >= n ? 'Too many mafia. They must be fewer than half the table.' : '';
  return h('div', { class: 'desk full' },
    G.practice ? h('section', { class: 'card room' }, glass('devil', 'lobbyglass'), h('h2', {}, 'Practice game'), h('p', {}, 'Bots play every seat. You are the Devil. Change any role, or start as it is.'), btn('Leave practice', 'text', endRoom))
    : h('section', { class: 'card room' }, h('h2', {}, 'Room code'), h('div', { class: 'code' }, G.code), qrBox(),
      h('p', {}, 'Scan this, or open the same site and type the code.'),
      btn(ui.copied ? 'Link copied' : 'Copy join link', '', () => navigator.clipboard && navigator.clipboard.writeText(joinUrl()).then(() => { ui.copied = 1; drawHost(); })),
      btn('Close the room', 'text', endRoom)),
    h('section', { class: 'card' },
      h('h2', {}, 'Assign roles ', h('small', {}, plural(n, 'player'))),
      !n ? h('p', {}, 'Players appear here as they join. Then tap a role for each one. They see it only when you send the roles.') : h('p', {}, 'Tap a role for each player. They see it only when you send the roles.'),
      n > 0 && h('p', { class: 'tip' }, LINEUPS[n] ? [h('b', {}, 'A fair mix for ' + n + ': '), lineupText(n) + '. ' + WORKER_WHY] : n < 7 ? 'Best with 7 or more. Smaller games often end in the first round.' : 'For more than 13, use about one mafia for every three or four players.'),
      G.players.map(p => h('div', { class: 'assign' },
        h('div', { class: 'who' }, icon(p.role || 'pawn'), h('b', {}, p.name), p.bot ? h('small', {}, 'bot') : !online(p) && h('small', {}, 'offline'),
          h('button', { type: 'button', class: 'x', 'aria-label': 'Remove ' + p.name, onclick: () => { const c = conns.get(p.id); if (c) { c.send({ t: 'no', why: 'The Devil removed you from the room.' }); conns.delete(p.id); } G.players = G.players.filter(x => x !== p); sync(); } }, '\u00d7')),
        h('div', { class: 'chips' }, Object.entries(ROLES).map(([k, r]) => h('button', { type: 'button', class: 'chip ' + k, 'aria-pressed': String(p.role === k), onclick: () => { if (k === 'messiah') G.players.forEach(q => { if (q.role === k) q.role = null; }); p.role = k; saveHost(); drawHost(); } }, r.name))))),
      n < BOT_NAMES.length && btn('Add a bot player', '', () => { addBot(G); sync(); }),
      why && h('p', { class: 'hint' }, why),
      btn('Send roles to phones', 'primary', () => { G.phase = 'play'; G.round = 1; newRound(G); G.lastAsk = Date.now(); sync(); scrollTo(0, 0); }, { disabled: !!why })));
}
const signed = x => (x > 0 ? '+' : x < 0 ? '\u2212' : '\u00b1') + Math.abs(x);
function drawTable() {
  const live = G.open || G.ballots[G.ballots.length - 1], w = livePawn(G);
  return h('section', { class: 'card' }, h('h2', {}, 'The table'), h('p', { class: 'hint' }, 'Each player\u2019s role and confidence score, and who they named in the latest vote.'),
    h('ul', { class: 'seats' }, G.players.map(p => {
      const vote = live && live.votes[p.id], against = live ? tally(G, live.votes)[p.id] || 0 : 0, open = ui.seat === p.id;
      const now = p.alive ? [vote ? ['Named ', h('em', {}, byId(G, vote).name)] : G.open ? 'Still deciding' : null, against ? plural(against, 'vote') + ' against' : null]
        : [p.how[0].toUpperCase() + p.how.slice(1) + ', round ' + p.diedRound, p.bet ? ['Bet on ', h('em', {}, byId(G, p.bet).name)] : null];
      return h('li', { class: p.alive ? '' : 'dead' },
        h('button', { type: 'button', class: 'seat', 'aria-label': 'Details for ' + p.name, 'aria-expanded': String(open), onclick: () => { ui.seat = open ? null : p.id; drawHost(); } },
          icon(p.alive ? p.role : 'ghost'),
          h('span', { class: 'nm' }, h('b', {}, p.name), h('span', { class: 'role ' + p.role }, ROLES[p.role].name + (w && w.id === p.id ? ', pawn' : '') + (G.bearer === p.id ? ', Son of God' : '') + (p.deal ? ', deal' : p.rising ? ', returning' : '')), !online(p) && h('small', {}, ' offline')),
          p.alive ? h('span', { class: 'num' }, p.score, p.delta != null && h('small', {}, signed(p.delta))) : h('span', {}, 'ghost'),
          now.some(Boolean) && h('span', { class: 'now' }, now.filter(Boolean).flatMap((x, i) => i ? ['. ', x] : [x]), '.')),
        open && h('div', { class: 'more' },
          p.why && p.alive && h('p', {}, 'Last change: ' + p.why.map(([k, x]) => k + ' ' + signed(x)).join(', ') + '.'),
          p.whisper && h('p', {}, 'Whispering to ' + byId(G, p.whisper.to).name + ': \u201c' + p.whisper.text + '\u201d'),
          p.inbox.length > 0 && p.alive && h('p', {}, 'Messages on their phone: ' + p.inbox.map(t => '\u201c' + t + '\u201d').join(' ')),
          !(p.why && p.alive) && !p.whisper && !(p.inbox.length && p.alive) && h('p', {}, 'Nothing else yet.'),
          btn('See ' + p.name + '\u2019s phone', 'mini', () => { ui.phone = p.id; drawHost(); if (innerWidth < 1100) scrollTo(0, 0); })));
    })),
    h('p', { class: 'hint' }, 'Tap a player for more. Scores move when you start the next round.'));
}
function drawSecrets() {
  const m = bearer(G) || G.players.find(p => p.role === 'messiah'), w = livePawn(G), c = G.choice, row = (k, ...t) => h('div', {}, icon(k), h('p', {}, ...t));
  const hl = G.players.find(p => p.deal || p.rising), hx = G.deal;
  const det = alive(G).find(p => p.role === 'detective');
  if (!m && !hl && !w && !hx && !det) return null;
  const left = Object.keys(MIRACLES).filter(k => inGame(G, k) && !(G.used || []).includes(k)).map(k => MIRACLES[k].name);
  return h('section', { class: 'card' }, h('h2', {}, 'Only you know'), h('div', { class: 'facts' },
    det && G.file && row('detective', det.name + '\u2019s case file: ', G.file.map((id, i) => [i ? ', ' : '', h('span', { class: byId(G, id).role === 'mafia' ? 'role mafia' : byId(G, id).alive ? '' : 'dead' }, byId(G, id).name + ((G.cleared || []).includes(id) ? ' (cleared)' : ''))]), '.'),
    hx && hx.state !== 'own' && row('devil', hx.state === 'open' ? ['The deal closes in ', secondsLeft(hx.until), ' seconds. ', hx.hands.length ? 'Reached for it: ' + hx.hands.map(i => byId(G, i).name).join(', ') + '.' : 'Nobody has reached for it.'] : !byId(G, hx.by).alive ? byId(G, hx.by).name + ' died before finishing the deal.' : hx.state === 'task' ? byId(G, hx.by).name + ' must do the Devil\u2019s task or die.' : byId(G, hx.by).name + ' took your deal and owes you a task.'),
    hx && hx.line && row('devil', 'If they die owing it, next in line: ' + (hx.line.map(i => byId(G, i)).filter(p => p.alive).map(p => p.name).join(', then ') || 'a mafia') + '.'),
    hl && row('devil', hl.name + (hl.rising ? ' is dead, but the Devil brings them back after the next suspicion vote. It will look like a Resurrection.' : ' earned the Devil\u2019s deal and will come back once.')),
    m && row('messiah', c && c.kind === 'heir' ? byId(G, c.by).name + ' named an heir instead of a miracle this round.' : stolen(G) ? m.name + (m.alive ? ' lost the power.' : ' is dead.') + ' The miracles are yours now' + (c && c.stolen ? ', and you chose ' + did(c) + '.' : ': use them during a suspicion vote.') : c ? (m.name + (c.done ? ' chose ' : ' has chosen ') + did(c) + '.')
      : G.offer ? m.name + ' is choosing between ' + (G.offer.map(k => MIRACLES[k].name).join(' and ') || 'nothing new') + (possible(G, 'resurrection') ? ', and may raise the dead too.' : '.') : m.name + ' chooses a miracle during the suspicion vote.'),
    G.heir && !G.bearer && row('son', 'If ' + m.name + ' dies, the miracles go to ' + (byId(G, G.heir).role === 'mafia' ? 'you, because ' + byId(G, G.heir).name + ' is mafia.' : byId(G, G.heir).alive ? byId(G, G.heir).name + '.' : 'you, because ' + byId(G, G.heir).name + ' is dead.')),
    m && row('holy', left.length ? 'Still unused: ' + left.join(', ') + '.' : 'Every miracle has been used.'),
    G.holy && row('holy', G.holy === 'safe' ? 'Holy night: next night, nobody can die.' : 'Holy night: next night, nobody can be saved.'),
    w && row('pawn', byId(G, w.id).name + ' is the mafia\u2019s pawn' + (w.rounds + 1 < PAWN.rounds ? ' this round and next.' : ' until the end of this round.'))));
}
function drawStory(log, title) {
  const rounds = [...new Set((log || []).map(e => e.r))].reverse();
  return h('section', { class: 'card story' }, h('h2', {}, title || 'Everything so far'),
    !rounds.length && h('p', {}, 'Every kill, vote, miracle, order and whisper will be written here.'),
    rounds.map(r => [h('h3', {}, 'Round ' + r), h('ul', {}, log.filter(e => e.r === r).map(e => h('li', {}, icon(e.kind), h('p', {}, e.text, e.more && h('small', {}, e.more)))))]));
}
const did = c => [c.raise && 'Resurrection', c.kind === 'heir' ? 'an heir' : c.kind !== 'pass' && MIRACLES[c.kind].name].filter(Boolean).join(' and ') || 'no miracle';
const canSteal = () => stolen(G) && G.open && !G.choice && (G.offer.length > 0 || possible(G, 'resurrection'));
function drawStolen() {
  if (!canSteal()) return null;
  const go = (k, r) => { chooseStolen(G, k, null, r); ui.sk = ui.st = null; ui.sr = false; sync(); }, chip = (k, on, tap) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), onclick: tap }, glass(k), h('span', {}, h('b', {}, MIRACLES[k].name), STOLEN[k]));
  return h('div', { class: 'stolen' }, h('h2', {}, 'Your stolen miracle'), h('p', {}, 'The Messiah is dead. The table can\u2019t tell this is you.'),
    G.offer.length > 0 && h('div', { class: 'stack' }, G.offer.filter(k => k !== 'resurrection').map(k => chip(k, ui.sk === k, () => { ui.sk = ui.sk === k ? null : k; drawHost(); }))),
    possible(G, 'resurrection') && [h('h3', {}, 'And raise the dead?'), h('div', { class: 'stack' }, chip('resurrection', !!ui.sr, () => { ui.sr = !ui.sr; ui.st = null; drawHost(); }))],
    ui.sr && [h('h3', {}, 'Who becomes your pawn?'), people(raisable(G), ui.st, id => { ui.st = id; drawHost(); })],
    btn('Use it', 'danger', () => go(ui.sk || 'pass', ui.sr ? ui.st : null), { disabled: (!ui.sk && !ui.sr) || (ui.sr && (!ui.st || clash(G, ui.sk))) }),
    ui.sr && clash(G, ui.sk) && h('p', { class: 'hint' }, 'You can\u2019t raise the only ghost and hold a séance together.'),
    btn('Not this round', 'text', () => go('pass')));
}
// Someone with an open task has to be judged before they die, or the game wouldn't know whether they had paid
function owes(id) {
  if (!id || !dealPending(G) || G.deal.by !== id || (G.deal.kept && !G.ballots.length)) return null;   // killed at night: last round's task still covers them
  const set = v => { G.deal.done = v; saveHost(); drawHost(); };
  return h('div', {}, h('blockquote', {}, G.deal.text), h('p', {}, byId(G, id).name + ' owes the Devil this task. Did they do it before dying?'),
    h('div', { class: 'chips big' }, h('button', { type: 'button', class: 'chip', onclick: () => set(true) }, 'Did it'), h('button', { type: 'button', class: 'chip', onclick: () => set(false) }, 'Did not')));
}
function drawControls() {
  const A = alive(G), roleAlive = r => A.some(p => p.role === r), card = (...k) => h('section', { class: 'card' }, ...k), bots = G.players.some(p => p.bot);
  if (ui.mode === 'night') {
    const maf = A.filter(p => p.role === 'mafia'), n = ui.n;
    if (n.killer === undefined && maf.length === 1) n.killer = maf[0].id;
    if (!maf.length) { n.killer = null; n.target = null; }
    const ready = n.killer !== undefined && n.target !== undefined && [['doctor'], ['worker'], ['detective']].every(([r]) => !roleAlive(r) || n[r] !== undefined);
    const say = r => h('p', { class: 'say' }, NIGHT.find(x => x[0] === r)[1]), dealt = r => G.players.some(p => p.role === r);
    const call = (r, ...k) => dealt(r) && [say(r), roleAlive(r) ? k : h('p', { class: 'hint' }, 'They are dead, but call them anyway and wait a few seconds. Otherwise the table will know.')];
    return card(h('h2', {}, 'What happened tonight'), h('p', {}, 'Read each line aloud, then tap what they pointed at. These are the only words you may say.'),
      G.holy && h('blockquote', {}, G.holy === 'safe' ? 'Holy night: nobody can die tonight.' : 'Holy night: nobody can be saved tonight.'),
      say('mafia'), maf.length ? [pickRow('Which mafia led the kill?', 'killer', maf), pickRow('Who did they attack?', 'target', A.filter(p => p.role !== 'mafia'), 'Nobody')]
        : h('p', {}, 'No mafia are alive tonight, so nobody is attacked. One of them is coming back. Read the line anyway.'),
      call('doctor', pickRow('Who did the doctor protect?', 'doctor', A, 'Nobody')),
      call('worker', pickRow('Who did the sex worker visit?', 'worker', A.filter(p => p.role !== 'worker'), 'Nobody')),
      call('detective', pickRow('Who did the detective check?', 'detective', A.filter(p => p.role !== 'detective'), 'Nobody'),
        n.detective && h('p', {}, h('b', {}, byId(G, n.detective).role === 'mafia' ? 'Nod: they are mafia.' : 'Shake your head: not mafia.'), ' You can\u2019t lie about this.')),
      bots && btn('Fill in at random', '', () => { ui.n = botNight(G); drawHost(); }),
      owes(n.target), btn('Record the night', 'primary', () => recordNight(n), { disabled: !ready || !!owes(n.target) }),
      btn('Cancel', 'text', () => { ui.mode = null; drawHost(); }));
  }
  if (ui.mode === 'out') return card(h('h2', {}, 'Who did the table vote out?'), h('p', {}, 'Count hands out loud for each person. Most hands goes. If it\u2019s a tie, vote again, or cancel and let everyone live. Don\u2019t say what their role was.'),
    h('div', { class: 'chips big' }, A.map(p => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(ui.out === p.id), onclick: () => { ui.out = p.id; drawHost(); } }, p.name))),
    owes(ui.out), btn(ui.out ? 'Eliminate ' + byId(G, ui.out).name : 'Choose a player', 'danger', () => voteOut(ui.out), { disabled: !ui.out || !!owes(ui.out) }),
    btn('Cancel', 'text', () => { ui.mode = null; drawHost(); }));
  const voted = G.open && Object.keys(G.open.votes).length, asked = G.ballots.length, w = livePawn(G), left = outsAllowed(G) - G.outs.length, now = stepNow();
  const last = k => { const l = (G.log || []).filter(e => e.r === G.round && e.kind === k); return l.length ? l[l.length - 1] : null; }, hot = k => now === k ? 'primary' : '';
  const x = G.deal, d = x && x.by && byId(G, x.by);
  const yesNo = (o, k, a, b) => h('div', { class: 'chips big' }, [[true, a], [false, b]].map(([v, l]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(o[k] === v), onclick: () => { o[k] = v; saveHost(); drawHost(); } }, l)));
  const step = (k, done, title, ...kids) => h('div', { class: 'step' + (done ? ' done' : '') }, h('h3', {}, title + (done ? ', done' : '')), ...kids);
  return card(h('h2', {}, 'Tell the game what happened'), h('p', { class: 'hint' }, 'Work down the list. The next step is in gold.'),
    G.raised && h('div', { class: 'window' }, glass('resurrection'), h('div', {}, h('h2', {}, 'Resurrection'), h('p', {}, G.raised.text))), G.raised && h('p', {}),
    G.active && h('div', { class: 'window' }, glass(G.active.kind), h('div', {}, h('h2', {}, MIRACLES[G.active.kind].name), h('p', {}, G.active.text))), G.active && h('p', {}),
    step('night', !!G.night, 'Night',
      G.night ? h('p', {}, last('mafia').text, ' ', h('small', {}, last('mafia').more)) : [h('p', {}, 'Wake each role in turn. The words to say are on the next screen.'), btn('Record the night', hot('night'), () => { ui.mode = 'night'; ui.n = {}; drawHost(); })]),
    (G.round === 1 || canOffer(G) || offering()) && step('offer', false, 'The Devil\u2019s deal',
      G.round === 1 ? h('p', { class: 'hint' }, 'Unlocks in round 2. You can offer it once, at the start of round 2 or 3.')
        : offering() ? h('p', {}, 'The offer is on every phone. It closes in ', secondsLeft(G.deal.until), ' seconds.')
        : [h('p', {}, 'You can offer it once, any time before this round\u2019s suspicion vote. ' + (G.round === DEAL.rounds[1] ? 'This is your last chance.' : 'Or keep it for round 3, if 5 people are still alive.') + ' Phones get 15 seconds from the moment you tap, so explain it first if you need to.'),
          btn('Offer the deal', 'danger', offerDeal)]),
    step('vote', asked > 0 && !G.open, 'Suspicion vote',
      G.open ? [h('p', {}, voted + ' of ' + A.length + ' have voted.' + (voted === A.length ? (stolen(G) ? ' The table is waiting for you.' : ' The Messiah is deciding.') : ' Waiting for ' + A.filter(p => !G.open.votes[p.id]).map(p => p.name).join(', ') + '.')), drawStolen(), btn('Close the vote', '', () => { endBallot(G); sync(); })]
        : [h('p', {}, asked ? 'You can ask again during the debate. Points are averaged.' : 'Every phone asks who the mafia is. It changes scores and lets the Messiah act, but throws nobody out.'), asked > 0 && h('p', {}, last('vote').text.replace('Suspicion vote: ', 'Named most: ')), btn(asked ? 'Ask everyone again' : 'Ask everyone who the mafia is', hot('vote'), ask, { disabled: !!offering() })],
      h('div', { class: 'chips tiny' }, h('span', {}, 'Ask automatically'), [[0, 'Off'], [3, '3 min'], [5, '5 min'], [10, '10 min']].map(([m, l]) =>
        h('button', { type: 'button', class: 'chip', 'aria-pressed': String(G.askEvery === m), onclick: () => { G.askEvery = m; G.lastAsk = Date.now(); saveHost(); drawHost(); } }, l)))),
    canTask(G) && step('task', false, 'The Devil\u2019s task', drawTask(d)),
    d && d.alive && x.state === 'task' && step('deal', x.done !== null, 'Deal with the Devil: ' + d.name,
      h('blockquote', {}, x.text), h('p', {}, x.every ? 'Every round. ' + (x.kept ? 'They have kept it up for ' + plural(x.kept, 'round') + '. ' : '') + 'Did they do it this round?' : 'Did they do it?'),
      yesNo(x, 'done', 'Did it', 'Did not'), x.every && h('div', { class: 'chips big' }, h('button', { type: 'button', class: 'chip', 'aria-pressed': String(x.done === 'told'), onclick: () => { x.done = 'told'; saveHost(); drawHost(); } }, 'Gave the secret away')),
      h('p', { class: 'hint' }, x.every ? 'If they missed it or gave it away, ' + d.name + ' dies when the next round starts. Somebody else guessing doesn\u2019t count.' : 'If not, ' + d.name + ' dies when the next round starts. If they did, the Devil brings them back once after they die.')),
    step('out', left <= 0, 'Show of hands',
      G.outs.map(id => h('p', {}, byId(G, id).name + ' was voted out.')),
      left > 0 && h('p', {}, G.outs.length ? 'Blood moon: the table must choose one more.' : 'Let them debate, then ask for hands. If nobody is voted out, skip this.'),
      left > 0 && btn(G.outs.length ? 'Eliminate a second person' : 'Eliminate someone', hot('out'), () => { ui.mode = 'out'; ui.out = null; drawHost(); })),
    w && step('pawn', w.order && w.followed !== null, 'The pawn: ' + byId(G, w.id).name,
      w.order ? [h('blockquote', {}, w.order), h('p', {}, 'Did they follow this order?'),
        yesNo(w, 'followed', 'Followed', 'Not followed'),
        h('p', { class: 'hint' }, 'The game acts on your answer when the next round starts. Until then you can change it.')]
        : h('p', {}, asked || G.open ? 'Waiting for the mafia to send an order.' : 'The mafia can send an order once you ask for a suspicion vote.'), h('p', { class: 'hint' }, 'If they send nothing this round, the chance is gone.')),
    h('p', { class: 'hint' }, 'Next round updates the scores, delivers whispers and warnings, and settles orders and deals.'),
    btn('Next round', hot('next'), goNext, { disabled: (!asked && !voted) || orderPending(G) || dealPending(G) || mustTask(G) }),
    mustTask(G) && h('p', { class: 'hint' }, 'First, send ' + d.name + ' their task.'),
    dealPending(G) && h('p', { class: 'hint' }, 'First, say whether ' + d.name + ' did the Devil\u2019s task.'),
    orderPending(G) && h('p', { class: 'hint' }, 'First, say whether the pawn followed the order.'),
    !asked && !voted && h('p', { class: 'hint' }, 'Hold at least one suspicion vote first. Without it, only the killer\u2019s score would move much.'),
    bots && btn(G.open ? 'The bots are voting\u2026' : 'Play this step for me', '', playStep, { disabled: !!G.open }),
    undo && btn('Undo last step', 'text', undoLast),
    btn(ui.sure ? 'Tap again to end for everyone' : 'End game', 'text', () => { if (ui.sure) return endRoom(); ui.sure = 1; drawHost(); setTimeout(() => { ui.sure = 0; drawHost(); }, 4000); }));
}
function finalList(players) {
  return h('ul', { class: 'table' }, players.map(p => h('li', { class: p.alive ? '' : 'dead' }, icon(p.role),
    h('span', { class: 'nm' }, p.name), h('span', { class: 'role ' + p.role }, ROLES[p.role].name), h('span', { class: 'num' }, p.score))));
}
const endCard = (w, players, best, ...rest) => h('section', { class: 'card rolecard' }, glass(w === 'town' ? 'dawn' : 'devil'), h('h1', {}, w === 'town' ? 'The town wins' : 'The Devil wins'), h('p', {}, w === 'town' ? 'Every mafia is out, and God wins the bet.' : 'The mafia match everyone else in number. The Devil was right about humans.'), finalList(players), h('p', { class: 'hint' }, 'The number is each player\u2019s final confidence score. Crossed out means they died.'), best && h('p', {}, 'Sharpest ghost: ' + best), ...rest);
function drawOverHost() {
  return h('div', { class: 'desk full' }, endCard(G.winner, G.players, bestGhost(G),
    btn('Play again with the same people', 'primary', () => {
      const g = freshGame(G.code); g.flashes = G.flashes; g.askEvery = G.askEvery; g.practice = G.practice;
      const deal = G.practice ? shuffle(G.players.map(p => p.role)) : [];
      g.players = G.players.map((p, i) => ({ id: p.id, secret: p.secret, name: p.name, bot: p.bot, alive: true, role: deal[i] || null, score: RULES.start, trend: 0, inbox: [] }));
      G = g; undo = null; ui = {}; sync();
    }),
    undo && btn('Undo last step', 'text', undoLast), btn('Close the room', 'text', endRoom)), drawStory(G.log, 'What really happened'));
}
function endRoom() {
  conns.forEach(c => { try { c.send({ t: 'end' }); } catch (e) {} });
  const p = hostPeer; hostPeer = null; G = null; conns = new Map(); store.del('host'); clearInterval(askTimer);
  setTimeout(() => p && p.destroy(), 400); hideFlash(); home();
}

setInterval(() => {
  if (!G) return;
  let gone = false;
  conns.forEach((c, id) => {
    if (Date.now() - c.seen > 15000) { conns.delete(id); try { c.close(); } catch (e) {} gone = true; }
    else if (c.open) c.send({ t: 'ping' });
  });
  if (gone) drawHost();
}, 4000);
window.addEventListener('beforeunload', e => { if (G && G.phase === 'play' && !G.practice) { e.preventDefault(); e.returnValue = ''; } });

// ---------- Player ----------
let heard = 0;   // last time the Devil's tablet was heard from
let P = null, V = null, pu = {}, peer = null, link = null, retry = null, lastFlash = 0;
function startPlayer(s) { P = s; V = null; pu = {}; lastFlash = store.get('seen') || 0; keepAwake(); drawPlayer(); connect(); }
function connect() {
  clearTimeout(retry);
  if (!P) return;
  if (peer) { const o = peer; peer = null; o.destroy(); }
  link = null; drawPlayer();
  const p = peer = new Peer(peerOptions);
  const again = ms => { if (peer !== p) return; clearTimeout(retry); link = null; drawPlayer(); retry = setTimeout(connect, ms); };
  retry = setTimeout(() => { pu.slow = true; again(500); }, 15000);
  p.on('open', () => {
    const c = p.connect(PEER_PREFIX + P.code, { reliable: true });
    c.on('open', () => { c.send({ t: 'join', name: P.name, secret: P.secret }); });
    c.on('data', m => {
      if (peer !== p) return;
      heard = Date.now();
      if (m.t === 'ping') return void c.send({ t: 'pong' });
      if (m.t === 'no') { quit(m.why); return; }
      if (m.t === 'end') { quit('The Devil closed the room.'); return; }
      if (m.t !== 'view') return;
      clearTimeout(retry); link = c; pu.missing = 0; pu.slow = false;
      if (!V || V.round !== m.view.round || V.phase !== m.view.phase) { pu.pick = null; pu.to = null; pu.text = ''; pu.role = false; pu.mk = pu.mt = pu.rt = pu.on = pu.ok = null; pu.rz = false; pu.ot = ''; }
      if (!V || (V.ballot || {}).id !== (m.view.ballot || {}).id) { pu.pick = null; if (m.view.ballot) closeRules(); if (m.view.ballot && !m.view.ballot.voted && navigator.vibrate) navigator.vibrate(150); }
      V = m.view; store.set('player', P);
      if (m.flash) {
        const key = m.flash.room + m.flash.n;
        if (key !== lastFlash) { lastFlash = key; store.set('seen', key); showFlash(m.flash); }
      }
      drawPlayer();
    });
    c.on('close', () => again(1500));
  });
  p.on('error', e => {
    if (e.type === 'peer-unavailable') {
      if (!V && !store.get('player')) return quit('No room with that code. Check it with the Devil.');
      pu.missing = pu.missing || Date.now();
      if (Date.now() - pu.missing > (window.MESSIAH_GONE || 120000)) return quit('The Devil has left, so this game is over.');
    }
    again(3000);
  });
  p.on('disconnected', () => { if (!link) again(3000); });
}
function quit(msg) {
  clearTimeout(retry); const p = peer; peer = null; P = null; V = null; link = null; store.del('player');
  setTimeout(() => p && p.destroy(), 300); hideFlash(); home(msg);
}
setInterval(() => { if (P && link && Date.now() - heard > 12000) connect(); }, 2000);
const send = m => { if (link && link.open) link.send(m); };
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !(P || G)) return;
  keepAwake();
  if (P && !(link && link.open)) connect();
});

function people(list, picked, onpick) {
  return h('div', { class: 'chips big' }, list.map(p => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(picked === p.id), onclick: () => onpick(p.id) }, p.name)));
}
function drawPlayer() {
  if (!P) return;
  const bar = !link && h('div', { class: 'notice' }, V || pu.missing ? 'Lost the Devil\u2019s tablet. Reconnecting\u2026' : 'Finding the room\u2026',
    pu.slow && ' If this keeps happening, try switching between Wi-Fi and mobile data.');
  const leave = btn(pu.sure ? 'Tap again to leave' : 'Leave', 'text', () => { if (!pu.sure) { pu.sure = 1; return drawPlayer(); } send({ t: 'leave' }); quit(); });
  paint(bar, V && playerScreen(V, pu, send, drawPlayer), (!V || V.phase !== 'play') && leave);
}
// One phone's screen. V is what they may know, pu is what they have tapped so far.
function playerScreen(V, pu, send, redraw) {
  const me = V.me, others = V.players.filter(p => p.alive && p.id !== me.id), card = (cls, ...k) => h('section', { class: 'card ' + cls }, ...k);
  const pane = (kind, title, ...k) => card('window', glass(kind), h('div', {}, h('h2', {}, title), ...k));
  if (V.phase === 'lobby') return [card('rolecard', glass('messiah'), h('h1', {}, 'You\u2019re in, ' + me.name), h('p', {}, 'The Devil is handing out roles. Keep this page open.')),
    card('', h('h2', {}, 'While you wait'), ruleBody([...WAGER, BOOK[2].body[0]]), more('Read all the rules', 'goal')),
    card('', h('h2', {}, 'At the table'), h('ul', {}, V.players.map(p => h('li', {}, h('span', { class: 'nm' }, p.name)))))];
  if (V.phase === 'over') return [endCard(V.winner, V.players, V.bestGhost), drawStory(V.log, 'What really happened')];

  const top = h('div', { class: 'top' }, h('span', {}, me.name), h('small', {}, 'Round ' + V.round));
  const scores = card('', h('h2', {}, 'Confidence'), h('p', { class: 'hint' }, SCORES + ' ', more('How scores work', 'scores')),
    h('ul', { class: 'scores' }, others.map(p => h('li', {}, h('span', { class: 'nm' }, p.name),
      h('span', { class: 'bar' }, h('i', { style: 'width:' + p.score + '%' })), h('span', { class: 'num' }, p.score),
      h('span', { class: 'tr', 'aria-label': p.trend > 0 ? 'up' : p.trend < 0 ? 'down' : 'no change' }, p.trend > 0 ? '\u25b2' : p.trend < 0 ? '\u25bc' : '\u2013'))),
      me.alive && h('li', { class: 'self' }, h('span', { class: 'nm' }, 'You'), h('span', {}, 'Only others can see yours'))));
  const active = [V.raised, V.active].filter(Boolean).map(x => pane(x.kind, MIRACLES[x.kind].name, h('p', {}, x.text), h('p', { class: 'hint' }, MEANING[x.kind]),
    x.kind === 'vision' && h('p', { class: 'hint' }, 'Detective: look at your case file when nobody can see.')));

  // Real tasks and empty threats look the same
  const demand = t => card('omen', h('div', { class: 'window' }, glass('devil'), h('div', {}, h('h2', {}, 'The Devil demands'), h('p', {}, 'Do this at the table this round, or you die. Say what you like about it, but never show your screen.'))), h('p', {}), h('blockquote', {}, t));
  // Phones count down from when they heard, so their clocks don't have to agree
  if (V.deal && V.deal.left != null && pu.heardDeal !== V) { pu.heardDeal = V; pu.until = Date.now() + V.deal.left; }
  const hx = V.deal, deal = !hx ? null : hx.is === 'suspect' ? pane('warn', 'All eyes are on you', h('p', {}, 'You are the most suspected player. You could die this round.'))
    : hx.is === 'gone' ? pane('devil', 'The deal is taken', h('p', {}, 'Someone at this table will come back once when they die. If they\u2019re a villager, they owe the Devil a task. If they\u2019re mafia, they owe him nothing.'))
    : hx.is === 'messiah' ? pane('messiah', 'You are the Messiah', h('p', {}, 'You can\u2019t take the Devil\u2019s deal. Someone else still can.'))
    : hx.is === 'waiting' ? pane('devil', 'You reached for it', h('p', {}, 'The Devil decides who gets it. He answers in ', secondsLeft(pu.until), ' seconds.'))
    : hx.is === 'holder' ? pane('devil', hx.passed ? 'The deal is yours now' : 'You made the deal', h('p', {}, hx.passed ? 'You tapped too, and whoever was ahead of you died owing the Devil. The Devil will send your task here soon. Do it, and he brings you back once. Refuse, and you die.' : 'The Devil will send your task here after a suspicion vote, this round or next. It could be anything, once or every round. Do it, and the Devil brings you back once. Refuse, and you die. Never show your screen.'))
    : hx.is === 'task' && hx.every ? card('omen', h('div', { class: 'window' }, glass('devil'), h('div', {}, h('h2', {}, 'The Devil demands, every round'), h('p', {}, 'Do this at the table every round. Miss one and you die.'))), h('p', {}), h('blockquote', {}, hx.text),
      h('p', {}, 'Never admit this is the Devil\u2019s deal, or you die. If anyone asks, make up a reason.'), h('p', {}, hx.kept ? 'You have kept it up for ' + plural(hx.kept, 'round') + '. If you are killed now, you come back once.' : 'Keep it up, and if you are killed, you come back once.'))
    : hx.is === 'task' ? demand(hx.text)
    : card('omen', h('div', { class: 'window' }, glass('devil'), h('div', {}, h('h2', {}, 'Make a deal with the Devil?'), h('p', {}, 'Die, and I bring you back once. All I ask is a small task at the table, once or every round. Refuse it, and you die.'))), h('p', {}),
      h('p', {}, h('b', {}, 'If no villager takes it in time, my mafia get it for nothing.'), ' The first to tap gets it. If they die owing me, it passes to whoever tapped next.'),
      btn('Take the deal', 'danger', () => send({ t: 'deal' })), h('p', { class: 'timer' }, secondsLeft(pu.until), ' seconds left'));
  const wears = V.wears ? pane('devil', 'The Devil owes you', h('p', {}, 'The next time you die, you come back a round later. Only you and the Devil know.'))
    : V.rising ? pane('devil', 'You will return', h('p', {}, 'The Devil brings you back after the next suspicion vote, and everyone will see a Resurrection. Tell no one.'))
    : V.byDeal ? pane('devil', 'You are back', h('p', {}, 'Everyone saw a Resurrection. Only the Messiah knows it wasn\u2019t theirs. The Devil owes you nothing now, so next time you stay dead.')) : null;
  const pwr = V.power, power = !pwr ? null : pwr.is === 'son' ? me.alive && pane('son', 'You are the Son of God', h('p', {}, 'The Messiah is dead, and they chose you. Their miracles are yours now, and you keep your own role. Use them during the suspicion vote.'))
    : pwr.is === 'named' ? pane('son', 'Your heir is ' + pwr.name, h('p', {}, pwr.alive ? 'You keep your power while you live, and they don\u2019t know you chose them. If you die, they inherit it. But if they are mafia, the Devil does.' : 'They are dead. If you die, the Devil gets your power.'))
    : pwr.is === 'gave' ? pane('son', pwr.name + ' carries your power', h('p', {}, 'You chose someone from the town. The Devil gets nothing while they live.'))
    : pane('devil', pwr.name + ' was the Messiah', h('p', {}, 'They are dead, and they had named you their heir. Because you are mafia, the Devil has their miracles now.'));
  if (!me.alive) return [top, wears, power, V.stolen && pane('devil', 'The Devil has your miracles', h('p', {}, 'He can use the ones you left, and the table will think you are alive. Can you warn them?')),
    card('ghost', h('div', { class: 'window' }, glass('ghost'), h('div', {}, h('h1', {}, 'You\u2019re a ghost'), h('p', {}, 'Stay silent in the room. Whisper here instead.'))), h('p', {}),
      V.whisper ? h('p', { class: 'sent' }, 'To ' + V.players.find(p => p.id === V.whisper.to).name + ': \u201c' + V.whisper.text + '\u201d ' + (V.players.length >= 9 ? 'Two whispers' : 'One whisper') + ' will get through when this round ends, unless there is a S\u00e9ance. Then they all do.')
        : [h('p', {}, 'Send one whisper a round. It can be true or a lie, and nobody will know it came from you.'), h('h3', {}, 'Who hears it?'), people(others, pu.to, id => { pu.to = id; redraw(); }),
          h('label', { for: 'w' }, 'What do they hear?'),
          h('textarea', { id: 'w', maxlength: 120, rows: 3, value: pu.text || '', oninput: e => { pu.text = e.target.value; document.getElementById('ws').disabled = !(pu.to && pu.text.trim()); } }),
          h('p', {}, 'Or sound exactly like the game:'),
          h('div', { class: 'chips' }, [WARN.heat, WARN.betrayed].map(t => h('button', { type: 'button', class: 'chip', onclick: () => { pu.text = t; redraw(); } }, t))),
          btn('Send whisper', 'primary', () => send({ t: 'whisper', to: pu.to, text: pu.text }), { id: 'ws', disabled: !(pu.to && (pu.text || '').trim()) })]),
    active,
    card('', h('h2', {}, 'Bet on a mafia'), h('p', {}, V.bet ? 'Your bet is in. You can change it until the round ends.' : 'Bet once a round on who is mafia. The best guesser is named when the game ends.'), people(others, V.bet, id => send({ t: 'bet', target: id }))),
    scores];

  const mchip = (k, on, tap, name, desc) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), onclick: tap }, glass(k), h('span', {}, h('b', {}, name), desc));
  const b = V.ballot, role = ROLES[me.role], mi = V.miracle, bk = V.back, pw = V.pawn, dead = V.players.filter(p => !p.alive);
  return [top,
    hx && hx.is === 'open' && deal,   // only 15 seconds, so it goes first
    b && card('vote', h('h1', {}, 'Who is mafia?'), !b.voted && h('p', {}, 'This is secret and throws nobody out. If you\u2019re right your score rises, and if you\u2019re wrong it falls. You can\u2019t change it.'),
      b.voted ? h('p', {}, 'Your vote is in. Only the Devil can see it. Scores move when the next round starts.')
        : [people(others, pu.pick, id => { pu.pick = id; redraw(); }),
          btn('Lock in vote', 'primary', () => send({ t: 'vote', target: pu.pick, ballot: b.id }), { disabled: !pu.pick })]),
    mi && !(mi.choice && mi.choice.kind === 'heir' && !mi.choice.raise) && card('omen', h('h2', {}, 'Your miracle'), !mi.choice && h('p', {}, 'Choose one, or none. Everyone sees what happens, but not who did it. Each works once per game.'),
      mi.choice ? h('p', {}, mi.choice.kind === 'pass' && !mi.choice.raise ? 'You let this round pass.' : 'You chose ' + did(mi.choice) + '. It happens when the vote closes.')
        : [h('div', { class: 'stack' }, mi.offer.map(k => mchip(k, pu.mk === k, () => { pu.mk = pu.mk === k ? null : k; redraw(); }, MIRACLES[k].name, MIRACLES[k].desc)),
            mi.heir && mchip('son', pu.mk === 'heir', () => { pu.mk = pu.mk === 'heir' ? null : 'heir'; pu.mt = null; redraw(); }, 'Son of God', 'Name an heir, in case you die. Your power passes to them, unless they are mafia. Then the Devil gets it. Once per game, instead of a miracle.')),
          pu.mk === 'heir' && [h('h3', {}, 'Who inherits your power?'), people(others, pu.mt, id => { pu.mt = id; redraw(); })],
          mi.raise && [h('h3', {}, 'And raise the dead?'), h('div', { class: 'stack' }, mchip('resurrection', !!pu.rz, () => { pu.rz = !pu.rz; pu.rt = null; redraw(); }, 'Resurrection', MIRACLES.resurrection.desc))],
          pu.rz && [h('h3', {}, 'Who comes back?'), people(dead, pu.rt, id => { pu.rt = id; redraw(); })],
          (mi.offer.length > 0 || mi.heir || mi.raise) && btn(pu.mk === 'heir' && !pu.rz ? 'Name my heir' : 'Perform miracle', 'primary', () => send({ t: 'miracle', kind: pu.mk || 'pass', target: pu.mk === 'heir' ? pu.mt : null, raise: pu.rz ? pu.rt : null }), { disabled: (!pu.mk && !pu.rz) || (pu.mk === 'heir' && !pu.mt) || (pu.rz && (!pu.rt || (pu.mk === 'seance' && dead.length < 2))) }),
          pu.rz && pu.mk === 'seance' && dead.length < 2 && h('p', { class: 'hint' }, 'You can\u2019t raise the only ghost and hold a séance together.'),
          btn('Not this round', 'text', () => send({ t: 'miracle', kind: 'pass' }))]),
    pu.role && V.file && card('', h('h2', {}, icon('detective'), 'Your case file'), h('p', {}, 'At least one of these people is mafia. You don\u2019t know which. This list never lies, but a name cleared by a Vision might.'),
      h('ul', {}, V.file.map(f => h('li', { class: f.alive && !f.cleared ? '' : 'dead' }, h('span', { class: 'nm' }, f.name), f.cleared ? h('small', {}, 'cleared by the Vision') : !f.alive && h('small', {}, 'dead')))), h('p', { class: 'hint' }, 'Your suspicion vote counts twice. Nobody else sees that.')),
    hx && hx.is !== 'open' && deal, V.bluff && demand(V.bluff), power, wears,
    bk && pane(bk.pawn ? 'pawn' : 'resurrection', bk.pawn ? 'You came back as a pawn' : bk.freed ? 'You are free' : 'You came back',
      !bk.pawn ? h('p', {}, bk.freed ? 'Your two rounds are over. The mafia have no hold on you now.' : 'Nobody controls you, and you are on the same side as before.')
        : bk.order ? h('p', {}, 'The mafia have sent an order. Do it at the table this round, or you die again.')
          : h('p', {}, 'You still win with your own side. But if an order from the mafia appears here, follow it or die again. ' + (bk.left > 1 ? 'You are free after next round.' : 'You are free after this round.'))),
    bk && bk.pawn && bk.order && card('', h('h2', {}, 'Your order'), h('blockquote', {}, bk.order), h('p', {}, 'The Devil is watching. ' + (bk.left > 1 ? 'You are a pawn for one more round after this.' : 'Follow this one and you are free.'))),
    pw && card('', h('h2', {}, icon('pawn'), pw.name + ' is your pawn'),
      pw.order ? [h('p', {}, 'This round\u2019s order:'), h('blockquote', {}, pw.order)]
        : !pw.open ? h('p', {}, 'You can send an order once the suspicion vote opens. They won\u2019t know who sent it.')
        : [h('p', {}, 'They must obey or die, and they don\u2019t know who you are. You get one order a round, for two rounds.'),
          h('div', { class: 'chips' }, Object.entries(ORDERS).map(([k, t]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(pu.ok === k), onclick: () => { pu.ok = k; redraw(); } }, t[0]))),
          pu.ok && [h('h3', {}, ORDERS[pu.ok][0] + ' who?'), people(others.concat({ id: me.id, name: me.name }).filter(p => p.id !== pw.id), pu.on, id => { pu.on = id; redraw(); })],
          btn('Send order', 'primary', () => send({ t: 'order', kind: pu.ok, target: pu.on }), { disabled: !pu.ok || !pu.on })]),
    active,
    pu.role ? card('rolecard', glass(me.role), h('div', { class: 'rolename' }, role.name), h('p', {}, role.desc), ROLE_MORE[me.role].map(t => h('p', {}, t)), V.mates.length > 0 && h('p', {}, 'Also mafia: ' + V.mates.join(', ')), btn('Hide my role', '', () => { pu.role = false; redraw(); }))
      : card('', h('h2', {}, 'Your role'), h('p', {}, 'Check that nobody can see your screen. You can say anything about your role, but never show it.'), btn('Show my role', '', () => { pu.role = true; redraw(); })),
    card('', h('h2', {}, 'Whispers'), h('p', { class: 'hint' }, 'Private messages from the Devil and the dead. Any of them could be a lie. Nobody else can see yours.'),
      V.inbox.length ? V.inbox.map(t => h('blockquote', {}, t)) : h('p', {}, V.round === 1 ? 'They arrive between rounds.' : 'Nothing reached you this round.')),
    scores];
}

// ---------- Start ----------
(function () {
  try { localStorage.removeItem('messiah-host'); } catch (e) {}
  const host = store.get('host'), pl = store.get('player');
  const code = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
  if (host && host.phase !== 'lobby' && !code) return startHost(host);
  if (pl && (!code || code === pl.code)) return startPlayer(pl);
  if (pl) store.del('player');
  home();
})();
