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
// God's game lives in this tab only: it survives a refresh and is erased when the tab closes.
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
  if (f.kind === 'town') return ['The mafia is finished', 'The town wins.'];
  if (f.kind === 'mafia') return ['The mafia has won', 'The town is outnumbered.'];
  return [f.big || 'Mafia still remains', f.line || 'The game goes on.'];
}
let flashTimer;
function showFlash(f) {
  const [big, small] = flashText(f), el = document.getElementById('flash');
  clearTimeout(flashTimer);
  el.className = 'show ' + (f.kind === 'town' ? 'town' : '');
  el.replaceChildren(h('div', { class: 'stamp' }, big), h('p', {}, small), h('span', {}, 'Tap to continue'));
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  flashTimer = setTimeout(hideFlash, 6000);
}
function hideFlash() { document.getElementById('flash').className = ''; }
document.getElementById('flash').addEventListener('click', hideFlash);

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
    h('section', { class: 'card' },
      h('h1', {}, 'Take a seat'),
      h('label', { for: 'code' }, 'Room code'),
      h('input', { id: 'code', class: 'code-in', maxlength: 5, autocapitalize: 'characters', autocomplete: 'off', value: code }),
      h('label', { for: 'name' }, 'Your name'),
      h('input', { id: 'name', maxlength: 20, autocomplete: 'off', onkeydown: e => { if (e.key === 'Enter') join(); } }),
      h('p', { id: 'err', class: 'err', role: 'alert' }, msg || ''),
      btn('Join game', 'primary', join)),
    !code && h('section', { class: 'card quiet' },
      h('h2', {}, 'Running the game?'),
      h('p', {}, 'God opens the room on a tablet and keeps this page open until the game ends.'),
      saved && btn('Return to room ' + saved.code, 'primary', () => startHost(saved)),
      btn('Open a new room', '', () => startHost(null))));
}

// ---------- God ----------
let G = null, ui = {}, conns = new Map(), undo = null, hostPeer = null, askTimer = null;
function freshGame(code) { return { code, phase: 'lobby', round: 1, players: [], ballots: [], open: null, night: null, outs: [], used: [], flashes: 0, askEvery: 0 }; }
const saveHost = () => store.set('host', G);

function startHost(saved) {
  G = saved || freshGame(newCode());
  if (!G.outs) G.outs = [];
  ui = { net: 'Opening the room\u2026' }; undo = null;
  keepAwake(); drawHost(); openHostPeer(0);
  clearInterval(askTimer);
  askTimer = setInterval(() => {
    if (!G || G.phase !== 'play' || !G.askEvery || G.open || ui.mode) return;
    if (Date.now() - (G.lastAsk || 0) >= G.askEvery * 60000) ask();
  }, 5000);
}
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
      if (G.phase !== 'lobby') return c.send({ t: 'no', why: 'This game has already started. Ask God to let you in next game.' });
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
  if (G.phase !== 'play') return;
  if (m.t === 'vote') castVote(G, p.id, m.target, m.ballot);
  if (m.t === 'miracle') chooseMiracle(G, p.id, m.kind, m.target);
  if (m.t === 'order') giveOrder(G, p.id, m.text);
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
function flashAll(line, big) {
  const w = winner(G);
  if (w) { G.winner = w; G.phase = 'over'; G.open = null; }
  G.flash = { n: ++G.flashes, room: G.code, kind: w || 'remains', line, big };
  showFlash(G.flash);
}
function land() {   // a miracle just happened
  if (!G.landed) return;
  G.landed = false;
  flashAll(G.active.text + ' Mafia still remains.', MIRACLES[G.active.kind].name);
}
const remember = () => { undo = JSON.stringify(G); };
function undoLast() {
  const f = G.flashes; G = JSON.parse(undo); G.flashes = f; undo = null; ui.mode = null; hideFlash(); G.flash = null; sync();
}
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
  paint(net, h('div', { class: 'desk' }, drawTable(), drawControls()));
}
function drawLobby() {
  const n = G.players.length, maf = G.players.filter(p => p.role === 'mafia').length, un = G.players.filter(p => !p.role).length;
  const why = n < 4 ? 'You need at least 4 players.' : un ? plural(un, 'player') + ' still need' + (un === 1 ? 's' : '') + ' a role.' :
    !maf ? 'Someone has to be mafia.' : maf * 2 >= n ? 'Too many mafia. They must be fewer than half the table.' : '';
  return h('div', { class: 'desk' },
    h('section', { class: 'card room' }, h('h2', {}, 'Room code'), h('div', { class: 'code' }, G.code), qrBox(),
      h('p', {}, 'Scan this, or open the same site and type the code.'),
      btn(ui.copied ? 'Link copied' : 'Copy join link', '', () => navigator.clipboard && navigator.clipboard.writeText(joinUrl()).then(() => { ui.copied = 1; drawHost(); })),
      btn('Close the room', 'text', endRoom)),
    h('section', { class: 'card wide' },
      h('h2', {}, 'Assign roles ', h('small', {}, plural(n, 'player'))),
      !n && h('p', {}, 'Players appear here as they join.'),
      G.players.map(p => h('div', { class: 'assign' },
        h('div', { class: 'who' }, h('b', {}, p.name), !conns.has(p.id) && h('small', {}, 'offline'),
          h('button', { type: 'button', class: 'x', 'aria-label': 'Remove ' + p.name, onclick: () => { const c = conns.get(p.id); if (c) { c.send({ t: 'no', why: 'God removed you from the room.' }); conns.delete(p.id); } G.players = G.players.filter(x => x !== p); sync(); } }, '\u00d7')),
        h('div', { class: 'chips' }, Object.entries(ROLES).map(([k, r]) => h('button', { type: 'button', class: 'chip ' + k, 'aria-pressed': String(p.role === k), onclick: () => { if (k === 'messiah') G.players.forEach(q => { if (q.role === k) q.role = null; }); p.role = k; saveHost(); drawHost(); } }, r.name))))),
      h('p', { class: 'hint' }, why),
      btn('Send roles to phones', 'primary', () => { G.phase = 'play'; G.round = 1; newRound(G); G.lastAsk = Date.now(); sync(); }, { disabled: !!why })));
}
function drawTable() {
  return h('section', { class: 'card wide' },
    h('h2', {}, 'Round ' + G.round, ' ', h('small', {}, alive(G).length + ' alive'),
      btn(ui.hide ? 'Show roles' : 'Hide roles', 'mini', () => { ui.hide = !ui.hide; drawHost(); })),
    h('ul', { class: 'table' }, G.players.map(p => h('li', { class: p.alive ? '' : 'dead' },
      h('span', { class: 'nm' }, p.name, !conns.has(p.id) && h('small', {}, ' offline')),
      !ui.hide && h('span', { class: 'role ' + p.role }, ROLES[p.role].name, livePawn(G) && G.pawn.id === p.id && ' (pawn)'),
      p.alive ? h('span', { class: 'num' }, p.score) : h('span', { class: 'num' }, 'ghost')))),
    h('p', { class: 'hint' }, 'Scores update when you start the next round.'));
}
function drawControls() {
  const A = alive(G), roleAlive = r => A.some(p => p.role === r), card = (...k) => h('section', { class: 'card' }, ...k);
  if (ui.mode === 'night') {
    const maf = A.filter(p => p.role === 'mafia'), n = ui.n;
    if (n.killer === undefined && maf.length === 1) n.killer = maf[0].id;
    const ready = n.killer && n.target !== undefined && n.target !== '' && (!roleAlive('doctor') || n.doctor !== undefined) && (!roleAlive('worker') || n.worker !== undefined);
    return card(h('h2', {}, 'What happened tonight'),
      pickRow('Which mafia led the kill?', 'killer', maf),
      pickRow('Who did they attack?', 'target', A.filter(p => p.role !== 'mafia'), 'Nobody'),
      roleAlive('doctor') && pickRow('Who did the doctor protect?', 'doctor', A, 'Nobody'),
      roleAlive('worker') && pickRow('Who did the sex worker visit?', 'worker', A.filter(p => p.role !== 'worker'), 'Nobody'),
      btn('Record the night', 'primary', () => {
        remember(); const r = resolveNight(G, { doctor: null, worker: null, ...n }); ui.mode = null;
        flashAll(r === 'killed' ? byId(G, n.target).name + ' was killed in the night.' : 'Nobody died last night.'); sync();
      }, { disabled: !ready }),
      btn('Cancel', 'text', () => { ui.mode = null; drawHost(); }));
  }
  if (ui.mode === 'out') return card(h('h2', {}, 'Who did the table vote out?'),
    h('div', { class: 'chips' }, A.map(p => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(ui.out === p.id), onclick: () => { ui.out = p.id; drawHost(); } }, p.name))),
    btn(ui.out ? 'Eliminate ' + byId(G, ui.out).name : 'Choose a player', 'primary', () => {
      remember(); G.outs.push(ui.out); kill(G, ui.out, 'voted out'); ui.mode = null; flashAll(byId(G, ui.out).name + ' was voted out.'); sync();
    }, { disabled: !ui.out }),
    btn('Cancel', 'text', () => { ui.mode = null; drawHost(); }));
  const results = { killed: 'The mafia killed ', saved: 'The doctor saved ', blocked: 'The sex worker stopped the kill on ', none: 'The mafia attacked nobody', holy: 'Holy night protected ' };
  const voted = G.open && Object.keys(G.open.votes).length, asked = G.ballots.length, w = livePawn(G), left = outsAllowed(G) - G.outs.length;
  return card(h('h2', {}, 'Tell the game what happened'),
    G.active && h('blockquote', {}, h('b', {}, MIRACLES[G.active.kind].name + '. '), G.active.text),
    h('div', { class: 'step' }, h('h3', {}, 'Night'),
      G.night ? h('p', {}, results[G.night.result] + (G.night.result === 'none' ? '' : byId(G, G.night.target).name) + '.', G.night.exposed && ' Holy night meant nobody could be saved.', h('small', {}, ' Only you can see this.'))
        : btn('Record the night', '', () => { ui.mode = 'night'; ui.n = {}; drawHost(); })),
    h('div', { class: 'step' }, h('h3', {}, 'Suspicion vote'),
      G.open ? [h('p', {}, voted + ' of ' + A.length + ' have voted.' + (voted === A.length ? ' The Messiah is deciding.' : '')), btn('Close the vote', '', () => { endBallot(G); sync(); })]
        : [asked > 0 && h('p', {}, 'Asked ' + plural(asked, 'time') + ' this round.'), btn(asked ? 'Ask everyone again' : 'Ask everyone who the mafia is', '', ask)],
      h('div', { class: 'chips tiny' }, h('span', {}, 'Ask automatically'), [[0, 'Off'], [3, '3 min'], [5, '5 min'], [10, '10 min']].map(([m, l]) =>
        h('button', { type: 'button', class: 'chip', 'aria-pressed': String(G.askEvery === m), onclick: () => { G.askEvery = m; G.lastAsk = Date.now(); saveHost(); drawHost(); } }, l)))),
    h('div', { class: 'step' }, h('h3', {}, 'Show of hands'),
      G.outs.map(id => h('p', {}, byId(G, id).name + ' was voted out.')),
      left > 0 && btn(G.outs.length ? 'Eliminate a second person' : 'Eliminate someone', '', () => { ui.mode = 'out'; ui.out = null; drawHost(); })),
    w && h('div', { class: 'step' }, h('h3', {}, 'The pawn: ' + byId(G, w.id).name),
      w.order ? [h('blockquote', {}, w.order), h('p', {}, 'Did they follow this order?'),
        h('div', { class: 'chips big' }, [[true, 'Followed'], [false, 'Not followed']].map(([v, l]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(w.followed === v), onclick: () => { w.followed = v; saveHost(); drawHost(); } }, l))),
        h('p', { class: 'hint' }, 'The game acts on your answer when the next round starts. Until then you can change it.')]
        : h('p', {}, asked || voted !== null ? 'Waiting for the mafia to send an order.' : 'The mafia can send an order once you ask for a suspicion vote.')),
    btn('Next round', 'primary', () => { remember(); const r = nextRound(G); G.lastAsk = Date.now();
      flashAll([r.fallen && r.fallen.name + ' has died again.', 'Round ' + G.round + ' begins. Scores have changed.'].filter(Boolean).join(' ')); sync();
    }, { disabled: (!asked && !voted) || orderPending(G) }),
    orderPending(G) && h('p', { class: 'hint' }, 'First, say whether the pawn followed the order.'),
    !asked && !voted && h('p', { class: 'hint' }, 'Hold at least one suspicion vote first. Without it, only the killer\u2019s score would move much.'),
    undo && btn('Undo last step', 'text', undoLast),
    btn(ui.sure ? 'Tap again to end for everyone' : 'End game', 'text', () => { if (ui.sure) return endRoom(); ui.sure = 1; drawHost(); setTimeout(() => { ui.sure = 0; drawHost(); }, 4000); }));
}
function finalList(players) {
  return h('ul', { class: 'table' }, players.map(p => h('li', { class: p.alive ? '' : 'dead' },
    h('span', { class: 'nm' }, p.name), h('span', { class: 'role ' + p.role }, ROLES[p.role].name), h('span', { class: 'num' }, p.score))));
}
function drawOverHost() {
  const b = bestGhost(G);
  return h('section', { class: 'card' }, h('h1', {}, G.winner === 'town' ? 'The town wins' : 'The mafia wins'), finalList(G.players),
    b && h('p', {}, 'Sharpest ghost: ' + b),
    btn('Play again with the same people', 'primary', () => {
      const g = freshGame(G.code); g.flashes = G.flashes; g.askEvery = G.askEvery;
      g.players = G.players.map(p => ({ id: p.id, secret: p.secret, name: p.name, alive: true, role: null, score: RULES.start, trend: 0, inbox: [] }));
      G = g; undo = null; ui = {}; sync();
    }),
    undo && btn('Undo last step', 'text', undoLast), btn('Close the room', 'text', endRoom));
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
window.addEventListener('beforeunload', e => { if (G && G.phase === 'play') { e.preventDefault(); e.returnValue = ''; } });

// ---------- Player ----------
let heard = 0;   // last time God's tablet was heard from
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
      if (m.t === 'end') { quit('God closed the room.'); return; }
      if (m.t !== 'view') return;
      clearTimeout(retry); link = c; pu.missing = 0; pu.slow = false;
      if (!V || V.round !== m.view.round || V.phase !== m.view.phase) { pu.pick = null; pu.to = null; pu.text = ''; pu.role = false; pu.mk = pu.mt = pu.on = null; pu.ot = ''; }
      if (!V || (V.ballot || {}).id !== (m.view.ballot || {}).id) { pu.pick = null; if (m.view.ballot && !m.view.ballot.voted && navigator.vibrate) navigator.vibrate(150); }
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
      if (!V && !store.get('player')) return quit('No room with that code. Check it with God.');
      pu.missing = pu.missing || Date.now();
      if (Date.now() - pu.missing > (window.MESSIAH_GONE || 120000)) return quit('God has left, so this game is over.');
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
  const bar = !link && h('div', { class: 'notice' }, V || pu.missing ? 'Lost God\u2019s tablet. Reconnecting\u2026' : 'Finding the room\u2026',
    pu.slow && ' If this keeps happening, try switching between Wi-Fi and mobile data.');
  const leave = btn(pu.sure ? 'Tap again to leave' : 'Leave', 'text', () => { if (!pu.sure) { pu.sure = 1; return drawPlayer(); } send({ t: 'leave' }); quit(); });
  if (!V) return paint(bar, leave);
  const me = V.me, others = V.players.filter(p => p.alive && p.id !== me.id);
  if (V.phase === 'lobby') return paint(bar, h('section', { class: 'card' }, h('h1', {}, 'You\u2019re in, ' + me.name), h('p', {}, 'God is handing out roles. Keep this page open.'),
    h('ul', { class: 'table' }, V.players.map(p => h('li', {}, h('span', { class: 'nm' }, p.name)))), leave));
  if (V.phase === 'over') return paint(bar, h('section', { class: 'card' }, h('h1', {}, V.winner === 'town' ? 'The town wins' : 'The mafia wins'), finalList(V.players),
    V.bestGhost && h('p', {}, 'Sharpest ghost: ' + V.bestGhost), leave));

  const scores = h('section', { class: 'card' }, h('h2', {}, 'Confidence'),
    h('ul', { class: 'scores' }, others.map(p => h('li', {}, h('span', { class: 'nm' }, p.name),
      h('span', { class: 'bar' }, h('i', { style: 'width:' + p.score + '%' })), h('span', { class: 'num' }, p.score),
      h('span', { class: 'tr', 'aria-label': p.trend > 0 ? 'up' : p.trend < 0 ? 'down' : 'no change' }, p.trend > 0 ? '\u25b2' : p.trend < 0 ? '\u25bc' : '\u2013'))),
      me.alive && h('li', { class: 'self' }, h('span', { class: 'nm' }, me.name + ' (you)'), h('span', {}, 'Only others can see this'))));

  if (!me.alive) {
    const phr = [WARN.heat, WARN.betrayed];
    return paint(bar,
      h('section', { class: 'card ghost' }, h('h1', {}, 'You\u2019re a ghost'), h('p', {}, 'Stay silent in the room. Here, you can whisper. It can be true or a lie, and nobody will know it came from you.'),
        V.whisper ? h('p', { class: 'sent' }, 'To ' + V.players.find(p => p.id === V.whisper.to).name + ': \u201c' + V.whisper.text + '\u201d Only some whispers get through at the end of each round.')
          : [h('h3', {}, 'Who hears it?'), people(others, pu.to, id => { pu.to = id; drawPlayer(); }),
            h('label', { for: 'w' }, 'What do they hear?'),
            h('textarea', { id: 'w', maxlength: 120, rows: 3, value: pu.text || '', oninput: e => { pu.text = e.target.value; document.getElementById('ws').disabled = !(pu.to && pu.text.trim()); } }),
            h('p', { class: 'hint' }, 'Or sound exactly like the game:'),
            h('div', { class: 'chips' }, phr.map(t => h('button', { type: 'button', class: 'chip', onclick: () => { pu.text = t; drawPlayer(); } }, t))),
            btn('Send whisper', 'primary', () => send({ t: 'whisper', to: pu.to, text: pu.text }), { id: 'ws', disabled: !(pu.to && (pu.text || '').trim()) })]),
      h('section', { class: 'card' }, h('h2', {}, 'Bet on a mafia'), h('p', {}, V.bet ? 'Your bet is in. You can change it until the round ends.' : 'The best guesser is named when the game ends.'), people(others, V.bet, id => send({ t: 'bet', target: id }))),
      scores);
  }
  const b = V.ballot, role = ROLES[me.role], mi = V.miracle, bk = V.back, pw = V.pawn;
  const dead = V.players.filter(p => !p.alive);
  paint(bar,
    V.active && h('section', { class: 'card omen' }, h('h2', {}, MIRACLES[V.active.kind].name), h('p', {}, V.active.text)),
    bk && h('section', { class: 'card' }, h('h2', {}, bk.pawn ? 'You came back as a pawn' : bk.freed ? 'You are free' : 'You came back'),
      !bk.pawn ? h('p', {}, bk.freed ? 'You followed your orders. The mafia have no hold on you now.' : 'Nobody controls you, and you are on the same side as before.')
        : bk.order ? [h('p', {}, 'The mafia order you to:'), h('blockquote', {}, bk.order), h('p', {}, 'Do it at the table this round, or you die again. God is watching. ' + (bk.left > 1 ? 'Follow ' + bk.left + ' orders to be free.' : 'Follow this one and you are free.'))]
          : h('p', {}, 'You still win with your own side. But when an order from the mafia appears here, follow it or die again. ' + plural(bk.left, 'order') + ' and you are free.')),
    b && h('section', { class: 'card vote' }, h('h1', {}, 'Who is mafia?'),
      b.voted ? h('p', {}, 'Your vote is in. Nobody at the table can see it.')
        : [people(others, pu.pick, id => { pu.pick = id; drawPlayer(); }),
          btn('Lock in vote', 'primary', () => send({ t: 'vote', target: pu.pick, ballot: b.id }), { disabled: !pu.pick })]),
    mi && h('section', { class: 'card omen' }, h('h2', {}, 'Your miracle'),
      mi.choice ? h('p', {}, mi.choice.kind === 'pass' ? 'You let this round pass.' : MIRACLES[mi.choice.kind].name + ' happens when the vote closes.')
        : [h('div', { class: 'stack' }, mi.offer.map(k => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(pu.mk === k), onclick: () => { pu.mk = k; drawPlayer(); } }, h('b', {}, MIRACLES[k].name), h('br'), MIRACLES[k].desc))),
          pu.mk === 'resurrection' && [h('h3', {}, 'Who comes back?'), people(dead, pu.mt, id => { pu.mt = id; drawPlayer(); })],
          mi.offer.length > 0 && btn('Perform miracle', 'primary', () => send({ t: 'miracle', kind: pu.mk, target: pu.mt }), { disabled: !pu.mk || (pu.mk === 'resurrection' && !pu.mt) }),
          btn('Not this round', 'text', () => send({ t: 'miracle', kind: 'pass' }))]),
    pw && h('section', { class: 'card' }, h('h2', {}, pw.name + ' is your pawn'),
      pw.order ? [h('p', {}, 'This round\u2019s order:'), h('blockquote', {}, pw.order)]
        : !pw.open ? h('p', {}, 'You can send an order once the suspicion vote opens. They won\u2019t know who sent it.')
        : [h('p', {}, 'Order something God can see at the table. Only one order is sent each round.'), people(others.concat({ id: me.id, name: me.name }).filter(p => p.id !== pw.id), pu.on, id => { pu.on = id; drawPlayer(); }),
          pu.on && h('div', { class: 'chips' }, ['Accuse # of being mafia.', 'Defend # out loud.', 'Raise your hand to vote # out.'].map(t => t.replace('#', V.players.find(p => p.id === pu.on).name)).map(t => h('button', { type: 'button', class: 'chip', onclick: () => { pu.ot = t; drawPlayer(); } }, t))),
          h('label', { for: 'o' }, 'Order'),
          h('textarea', { id: 'o', maxlength: 120, rows: 2, value: pu.ot || '', oninput: e => { pu.ot = e.target.value; document.getElementById('os').disabled = !pu.ot.trim(); } }),
          btn('Send order', 'primary', () => send({ t: 'order', text: pu.ot }), { id: 'os', disabled: !(pu.ot || '').trim() })]),
    h('section', { class: 'card file' }, h('h2', {}, 'Round ' + V.round),
      pu.role ? [h('div', { class: 'rolename' }, role.name), h('p', {}, role.desc), V.mates.length > 0 && h('p', {}, 'Also mafia: ' + V.mates.join(', ')), btn('Hide my role', '', () => { pu.role = false; drawPlayer(); })]
        : btn('Show my role', '', () => { pu.role = true; drawPlayer(); })),
    h('section', { class: 'card' }, h('h2', {}, 'Whispers'),
      V.inbox.length ? V.inbox.map(t => h('blockquote', {}, t)) : h('p', {}, V.round === 1 ? 'Messages may appear here between rounds. Some will be lies.' : 'Nothing reached you this round.')),
    scores);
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
