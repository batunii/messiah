// ---------- Game rules. No screens or networking in here. ----------
const RULES = {
  start: 50, right: 10, wrong: -5, killMin: 15, killMax: 25, killFailed: 0,
  heatShare: 0.3, heatMinVoters: 2, heatPenalty: 12, noise: 3
};
const ROLES = {
  mafia:     { name: 'Mafia',      desc: 'At night, choose someone to kill with your fellow mafia. By day, blend in. Naming a teammate raises your score, but they may be warned.' },
  detective: { name: 'Detective',  desc: 'At night, point at one player. God tells you whether they are mafia.' },
  doctor:    { name: 'Doctor',     desc: 'At night, choose one player to protect. If the mafia attack them, they survive.' },
  worker:    { name: 'Sex worker', desc: 'At night, visit one player. If they are mafia, the mafia cannot kill anyone that night.' },
  villager:  { name: 'Villager',   desc: 'You have no night power. Debate, read the scores and vote out the mafia.' }
};
const WARN = {
  heat: 'People are turning on you. You could be out next.',
  betrayed: 'One of your own has named you.'
};

const alive = g => g.players.filter(p => p.alive);
const byId = (g, id) => g.players.find(p => p.id === id);
const mafiaLeft = g => alive(g).filter(p => p.role === 'mafia').length;

function winner(g) {
  const m = mafiaLeft(g);
  if (m === 0) return 'town';
  return m >= alive(g).length - m ? 'mafia' : null;
}

function newRound(g) { g.ballots = []; g.open = null; g.night = null; g.votedOut = null; }

function openBallot(g) { g.open = { id: (g.ballotSeq = (g.ballotSeq || 0) + 1), votes: {} }; }
function closeBallot(g) {
  if (g.open && Object.keys(g.open.votes).length) g.ballots.push(g.open);
  g.open = null;
}
function castVote(g, voter, target, ballotId) {
  const v = byId(g, voter), t = byId(g, target);
  if (!g.open || g.open.id !== ballotId || !v || !t || !v.alive || !t.alive || v === t) return false;
  g.open.votes[voter] = target;
  if (alive(g).every(p => g.open.votes[p.id])) closeBallot(g);
  return true;
}

function kill(g, id, how) {
  const p = byId(g, id);
  if (!p || !p.alive) return;
  closeBallot(g);
  p.alive = false; p.diedRound = g.round; p.how = how;
}

// n = { killer, target, doctor, worker } (player ids; doctor and worker may be null)
function resolveNight(g, n) {
  let result = 'killed';
  if (!n.target) result = 'none';
  else if (n.worker && byId(g, n.worker).role === 'mafia') result = 'blocked';
  else if (n.doctor && n.doctor === n.target) result = 'saved';
  g.night = { ...n, result };
  if (result === 'killed') kill(g, n.target, 'killed at night');
  return result;
}

// Distinct voters and average share of the vote against one player this round
function heatOn(g, id) {
  const who = new Set(); let share = 0;
  g.ballots.forEach(b => {
    const voters = Object.keys(b.votes).filter(v => v !== id);
    const against = voters.filter(v => b.votes[v] === id);
    against.forEach(v => who.add(v));
    if (voters.length) share += against.length / voters.length;
  });
  share = g.ballots.length ? share / g.ballots.length : 0;
  return share >= RULES.heatShare && who.size >= RULES.heatMinVoters;
}

function scoreRound(g, rnd = Math.random) {
  const wrong = t => byId(g, t).role !== 'mafia';
  const change = {};
  alive(g).forEach(p => {
    const pts = g.ballots.filter(b => b.votes[p.id]).map(b => {
      if (wrong(b.votes[p.id])) return RULES.wrong;
      const others = Object.keys(b.votes).filter(v => v !== p.id);
      const miss = others.length ? others.filter(v => wrong(b.votes[v])).length / others.length : 0;
      return RULES.right * (1 + miss);
    });
    let d = pts.length ? pts.reduce((a, b) => a + b, 0) / pts.length : 0;
    if (g.night && g.night.killer === p.id && g.night.result !== 'none')
      d = g.night.result === 'killed' ? RULES.killMin + rnd() * (RULES.killMax - RULES.killMin) : RULES.killFailed;
    if (heatOn(g, p.id)) d -= RULES.heatPenalty;
    change[p.id] = d + (rnd() * 2 - 1) * RULES.noise;
  });
  alive(g).forEach(p => {
    const before = p.score;
    p.score = Math.max(0, Math.min(100, Math.round(p.score + change[p.id])));
    p.trend = Math.sign(p.score - before);
  });
}

function shuffle(a, rnd = Math.random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function nextRound(g, rnd = Math.random) {
  closeBallot(g);
  scoreRound(g, rnd);
  g.players.forEach(p => { p.inbox = []; });
  // Warnings from the game: always true
  alive(g).forEach(p => {
    const betrayed = p.role === 'mafia' && g.ballots.some(b =>
      Object.keys(b.votes).some(v => b.votes[v] === p.id && byId(g, v).role === 'mafia'));
    if (betrayed) p.inbox.push(WARN.betrayed);
    else if (heatOn(g, p.id)) p.inbox.push(WARN.heat);
  });
  // Ghost whispers: a limited number get through
  const sent = g.players.filter(p => !p.alive && p.whisper && byId(g, p.whisper.to) && byId(g, p.whisper.to).alive);
  shuffle(sent, rnd).slice(0, g.players.length >= 9 ? 2 : 1).forEach(p => {
    byId(g, p.whisper.to).inbox.push(p.whisper.text);
  });
  g.players.forEach(p => {
    p.inbox = shuffle(p.inbox, rnd);
    if (!p.alive && p.bet) { p.bets = (p.bets || 0) + 1; if (byId(g, p.bet).role === 'mafia') p.betHits = (p.betHits || 0) + 1; }
    p.whisper = null; p.bet = null;
  });
  g.round++;
  newRound(g);
}

// Exactly what one phone is allowed to know. Never includes that player's own score.
function viewFor(g, id) {
  const me = byId(g, id), over = g.phase === 'over', dealt = g.phase !== 'lobby';
  const v = {
    phase: g.phase, round: g.round, winner: over ? g.winner : null,
    me: { id, name: me.name, alive: me.alive, role: dealt ? me.role : null },
    mates: dealt && me.role === 'mafia' ? g.players.filter(p => p.role === 'mafia' && p.id !== id).map(p => p.name) : [],
    players: g.players.map(p => {
      const o = { id: p.id, name: p.name, alive: p.alive };
      if (dealt && p.alive && (p.id !== id || over)) { o.score = p.score; o.trend = p.trend || 0; }
      if (over) { o.role = p.role; o.score = p.score; }
      return o;
    }),
    inbox: me.inbox || []
  };
  if (g.phase === 'play' && me.alive && g.open) v.ballot = { id: g.open.id, voted: g.open.votes[id] || null };
  if (g.phase === 'play' && !me.alive) { v.whisper = me.whisper || null; v.bet = me.bet || null; }
  if (over) v.bestGhost = bestGhost(g);
  return v;
}
function bestGhost(g) {
  const c = g.players.filter(p => p.role !== 'mafia' && p.betHits).sort((a, b) => b.betHits - a.betHits);
  return c.length ? c.filter(p => p.betHits === c[0].betHits).map(p => p.name).join(' and ') : null;
}
if (typeof module !== 'undefined') module.exports = { RULES, WARN, alive, byId, winner, newRound, openBallot, closeBallot, castVote, kill, resolveNight, nextRound, viewFor, heatOn };
