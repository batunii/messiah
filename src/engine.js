// ---------- Game rules. No screens or networking in here. ----------
const RULES = {
  start: 50, right: 10, wrong: -5, killMin: 15, killMax: 25, killFailed: 0,
  heatShare: 0.3, heatMinVoters: 2, heatPenalty: 12, noise: 3
};
const ROLES = {
  mafia:     { name: 'Mafia',      desc: 'You serve the Devil. At night, choose someone to kill with your fellow mafia. By day, blend in. Your votes score like everyone else\u2019s, so you can betray a fellow mafia to look innocent. But they may be warned that one of their own named them.' },
  detective: { name: 'Detective',  desc: 'At night, point at one player. The Devil nods or shakes his head, and he can\u2019t lie about it. Your case file lists suspects, and your suspicion vote counts twice.' },
  doctor:    { name: 'Doctor',     desc: 'At night, choose one player to protect. If the mafia attack them, they survive.' },
  worker:    { name: 'Sex worker', desc: 'At night, visit one player. If they are mafia, the mafia cannot kill anyone that night.' },
  messiah:   { name: 'Messiah',    desc: 'You lead the town against the Devil. Once a round, during the suspicion vote, you may perform a miracle. Each one is a gamble. Everyone sees it happen, but never who did it. If you die, the Devil steals the miracles you have left, unless you have named an heir from the town.' },
  villager:  { name: 'Villager',   desc: 'You have no night power. Debate, read the scores and vote out the mafia. Protect the Messiah: if they die, the Devil can steal their miracles.' }
};
// Each miracle works once per game. PAWN: how a resurrected townsperson can come back.
const PAWN = { chance: 0.5, rounds: 2 };
const ORDERS = { accuse: ['Accuse', 'Accuse # of being mafia, out loud.'], defend: ['Defend', 'Defend #, out loud.'], vote: ['Vote out', 'Raise your hand to vote # out.'] };
const MIRACLES = {
  resurrection: { name: 'Resurrection', desc: 'Bring back a dead player. They may return as the mafia\u2019s pawn. You can do this as well as another miracle.' },
  vision:       { name: 'Vision',       desc: 'Everyone sees three names. At least one is mafia. It may also clear someone for the detective.' },
  blood:        { name: 'Blood moon',   desc: 'The table must vote out two people this round.' },
  holy:         { name: 'Holy night',   desc: 'A coin flip: next night, either nobody can die or nobody can be saved.' },
  seance:       { name: 'S\u00e9ance',      desc: 'Every ghost whisper sent this round gets through, true or false.' }
};
// The same miracles in the Devil's hands, once the Messiah is dead. Only his tablet says so.
const STOLEN = {
  resurrection: 'A dead townsperson returns, always as your mafia\u2019s pawn. You can do this as well as another miracle.',
  vision: 'Everyone sees three names and believes one is mafia. All three are innocent. It may also clear a real mafia for the detective.',
  blood: 'The table must vote out two people this round. Pick a moment when they suspect the innocent.',
  holy: 'Next night, nobody can be saved.',
  seance: 'Every whisper gets through, and you add a lie in the voice of each ghost.'
};
const WARN = {
  heat: 'People are turning on you. You could be out next.',
  betrayed: 'One of your own has named you.'
};

const LIES = 0.7;   // chance each round that the Devil lies to one player

const alive = g => g.players.filter(p => p.alive);
const byId = (g, id) => g.players.find(p => p.id === id);

// Everything that happens, for the Devil's eyes. Players only receive it once the game is over.
const nameOf = (g, id) => byId(g, id).name;
function note(g, kind, text, more) { (g.log = g.log || []).push({ r: g.round, kind, text, more: more || null }); }

function winner(g) {
  // Someone the devil is about to bring back still counts
  const l = g.players.filter(p => p.alive || p.rising), m = l.filter(p => p.role === 'mafia').length;
  if (m === 0) return 'town';
  return m >= l.length - m ? 'mafia' : null;
}

function newRound(g) { g.ballots = []; g.open = null; g.night = null; g.outs = []; g.offer = null; g.choice = null; updateFile(g); }
const outsAllowed = g => g.active && g.active.kind === 'blood' ? 2 : 1;
const asked = g => !!g.open || g.ballots.length > 0;

// ---------- The detective: a case file with at least one mafia in it, and a vote that counts twice ----------
const weight = (g, id) => byId(g, id).role === 'detective' ? 2 : 1;
const tally = (g, votes) => Object.entries(votes).reduce((n, [v, t]) => { n[t] = (n[t] || 0) + weight(g, v); return n; }, {});
const fileSize = n => n >= 12 ? 5 : n >= 8 ? 4 : 3;   // more players, more names
// A new file opens when the old one runs thin or its mafia are gone
function updateFile(g, rnd = Math.random) {
  const d = alive(g).find(p => p.role === 'detective'), mafia = alive(g).filter(p => p.role === 'mafia');
  if (!d || !mafia.length) return;
  const others = alive(g).filter(p => p !== d), size = Math.max(2, Math.min(fileSize(g.players.length), others.length - 1));
  const left = (g.file || []).map(id => byId(g, id)).filter(p => p.alive);
  if (g.file && left.length >= Math.min(3, size) && left.some(p => p.role === 'mafia')) return;
  const m = shuffle(mafia, rnd)[0];
  g.cleared = [];
  g.file = shuffle([m, ...shuffle(others.filter(p => p !== m), rnd).slice(0, size - 1)], rnd).map(p => p.id);
  note(g, 'detective', d.name + ' opened a case file: ' + g.file.map(id => nameOf(g, id)).join(', ') + '.', 'Mafia in it: ' + g.file.filter(id => byId(g, id).role === 'mafia').map(id => nameOf(g, id)).join(', ') + '.');
}

// A Vision crosses an innocent off a long case file. The Devil's Vision crosses off a mafia instead.
// The name stays in the file, so the file itself is always true: only the Vision can lie.
const CLEAR_FROM = 4;
function clearName(g, lie, rnd) {
  if (!alive(g).some(p => p.role === 'detective')) return null;
  const left = (g.file || []).map(id => byId(g, id)).filter(p => p.alive && !(g.cleared || []).includes(p.id));
  if (left.length < CLEAR_FROM) return null;
  const p = shuffle(left.filter(q => (q.role === 'mafia') === lie), rnd)[0];
  if (p) g.cleared = (g.cleared || []).concat(p.id);
  return p || null;
}

// ---------- The Messiah ----------
// The power stays with the Messiah for life. When they die it goes to the Son of God they named, or to the Devil
const hasPower = (g, p) => g.bearer ? g.bearer === p.id : p.role === 'messiah';
const bearer = g => g.players.find(p => hasPower(g, p));
const stolen = g => { const p = bearer(g); return g.bearer === 'devil' || !!(p && !p.alive && !p.rising); };
// Whoever carries the power is never brought back by the Devil, and he only raises people he can use
const raisable = g => g.players.filter(p => !p.alive && !p.rising && p.role !== 'mafia' && p.role !== 'messiah' && !hasPower(g, p));
// Vision needs a table big enough for a 4-name case file, and at least 2 mafia. This looks at how the game was
// dealt, not who is alive, or a missing Vision would tell the Messiah that a mafia had died.
const inGame = (g, kind) => kind !== 'vision' || (fileSize(g.players.length) >= CLEAR_FROM && g.players.filter(p => p.role === 'mafia').length >= 2);
function possible(g, kind) {
  if (!inGame(g, kind)) return false;
  if ((g.used || []).includes(kind)) return false;
  if (kind === 'resurrection' && stolen(g)) return raisable(g).length > 0 && alive(g).some(p => p.role === 'mafia');
  if (kind === 'resurrection' || kind === 'seance') return g.players.some(p => !p.alive);
  if (kind === 'vision') return alive(g).length >= 6 && alive(g).some(p => p.role === 'mafia');
  if (kind === 'blood') return alive(g).length >= 5;
  return true;
}
// A seance needs a ghost, so it can't go with raising the only one
const clash = (g, kind) => kind === 'seance' && g.players.filter(p => !p.alive).length < 2;
// Resurrection has its own slot: once per game, on top of that round's miracle. So seeing both together proves nothing.
function chooseMiracle(g, id, kind, target, raise) {
  const p = byId(g, id);
  if (kind === 'resurrection') { kind = 'pass'; raise = target; if (!raise) return false; }
  if (!p || !p.alive || !hasPower(g, p) || !g.open || !g.offer || g.choice) return false;
  if (raise && (!possible(g, 'resurrection') || !byId(g, raise) || byId(g, raise).alive || clash(g, kind))) return false;
  if (kind === 'heir') {
    const t = byId(g, target);
    if (g.passed || !t || !t.alive || t === p) return false;
    g.passed = true; g.heir = target;
    note(g, 'messiah', p.name + ' named ' + t.name + ' the Son of God.', t.role === 'mafia' ? t.name + ' is mafia, so the power is yours if ' + p.name + ' dies.' : t.name + ' inherits the miracles if ' + p.name + ' dies.');
  } else if (kind !== 'pass' && !g.offer.includes(kind)) return false;
  if (kind === 'pass' && !raise) note(g, 'messiah', p.name + ' let the miracle pass.');
  g.choice = { kind, by: id, target: kind === 'heir' ? target : null, raise: raise || null };
  endIfDone(g);
  return true;
}
// When the Messiah dies. Until then nothing changes and nobody is told, so the Messiah can't use it to test who is mafia.
function inherit(g, p) {
  if (p.role !== 'messiah' || g.bearer || !g.heir) return;
  const t = byId(g, g.heir);
  if (t.role === 'mafia') { g.bearer = 'devil'; t.tempted = p.name; note(g, 'devil', p.name + ' had named a mafia, ' + t.name + ', so the miracles are yours.'); return; }
  g.bearer = t.id; p.gave = t.name;
  note(g, 'messiah', t.alive ? t.name + ' is the Son of God and carries the miracles now.' : t.name + ' was already dead, so the miracles are yours.');
}
// The Devil chooses from everything the Messiah left behind
function chooseStolen(g, kind, target, raise) {
  if (kind === 'resurrection') { kind = 'pass'; raise = target; if (!raise) return false; }
  if (!stolen(g) || !g.open || !g.offer || g.choice) return false;
  if (kind !== 'pass' && !g.offer.includes(kind)) return false;
  if (raise && (!possible(g, 'resurrection') || !raisable(g).some(p => p.id === raise) || clash(g, kind))) return false;
  g.choice = { kind, stolen: true, raise: raise || null };
  endIfDone(g);
  return true;
}
// The vote ends once everyone has voted and the Messiah, or the Devil in their place, has decided. Then the miracle lands.
function endIfDone(g) {
  const m = stolen(g) || alive(g).some(p => hasPower(g, p));
  if (g.open && alive(g).every(p => g.open.votes[p.id]) && (!m || g.choice || (!g.offer.length && !possible(g, 'resurrection') && (stolen(g) || g.passed)))) endBallot(g);
}
function endBallot(g, rnd = Math.random) {
  closeBallot(g);
  const c = g.choice, ok = c && possible(g, c.kind), back = fakeReturns(g);   // ok is checked before anyone returns
  if (c && !c.done && (c.stolen || byId(g, c.by).alive || back.some(p => p.id === c.by))) {
    if (c.raise) raiseDead(g, c, back, rnd);
    if (ok) performMiracle(g, rnd);
    c.done = true;
  }
  if (back.length) {
    if (back.some(p => p.role === 'detective')) updateFile(g, rnd);   // a returned detective needs names they can still check
    g.raised = { kind: 'resurrection', text: shuffle(back, rnd).map(p => p.name).join(' and ') + (back.length > 1 ? ' have' : ' has') + ' returned from the dead.' };
    (g.landed = g.landed || []).unshift(g.raised);
  }
  const x = g.deal;   // a mafia holds the deal, so an empty threat hides that nobody owes a task
  if (x && x.state === 'own' && !x.bluffed && g.round >= x.due) { x.bluffed = true; bluff(g, null, rnd); }
}
function raiseDead(g, c, back, rnd) {
  const p = byId(g, c.raise), who = c.stolen ? 'The Devil' : nameOf(g, c.by);
  if (p.alive || !possible(g, 'resurrection')) return;
  (g.used = g.used || []).push('resurrection');
  p.alive = true; p.score = RULES.start; p.trend = 0; p.delta = null; p.why = null; p.returned = true; p.inbox = [];
  if (p.rising) { p.rising = false; p.deal = true; }
  if (p.role !== 'mafia' && !livePawn(g) && (c.stolen || rnd() < PAWN.chance)) g.pawn = { id: p.id, rounds: 0, order: null, followed: null };
  back.push(p);
  note(g, 'resurrection', who + ' raised ' + p.name + ' from the dead.', p.name + (g.pawn && g.pawn.id === p.id ? ' came back as the mafia\u2019s pawn.' : p.role === 'mafia' ? ' is still mafia.' : ' came back free.'));
}
function performMiracle(g, rnd) {
  const c = g.choice;
  if (!c || c.kind === 'pass' || c.kind === 'heir') return;
  (g.used = g.used || []).push(c.kind);
  let cleared = null;
  const a = g.active = { kind: c.kind, stolen: !!c.stolen };
  if (c.kind === 'blood') a.text = 'The table must vote out two people this round.';
  if (c.kind === 'seance') a.text = 'Every ghost whisper sent this round will get through.';
  if (c.kind === 'holy') { a.text = 'Next night, either nobody can die or nobody can be saved.'; g.holy = !c.stolen && rnd() < 0.5 ? 'safe' : 'exposed'; }
  if (c.kind === 'vision') {
    const m = shuffle(alive(g).filter(p => p.role === 'mafia'), rnd)[0], good = shuffle(alive(g).filter(p => p.role !== 'mafia'), rnd);
    const names = c.stolen ? good.slice(0, 3) : [m, ...shuffle(alive(g).filter(p => p !== m), rnd).slice(0, 2)];
    cleared = clearName(g, !!c.stolen, rnd);
    a.text = 'At least one of these is mafia: ' + shuffle(names, rnd).map(p => p.name).join(', ') + '.';
  }
  (g.landed = g.landed || []).push(a);
  const secret = c.kind === 'holy' ? (g.holy === 'safe' ? 'The coin says nobody can die.' : c.stolen ? 'Nobody can be saved.' : 'The coin says nobody can be saved.')
    : c.kind === 'vision' && c.stolen ? 'It is a lie. All three are innocent.'
    : null;
  note(g, c.kind, (c.stolen ? 'The Devil' : nameOf(g, c.by)) + ' performed ' + MIRACLES[c.kind].name + '. ' + a.text, [secret, cleared && 'It cleared ' + cleared.name + ' for the detective' + (c.stolen ? ', who is really mafia.' : '.')].filter(Boolean).join(' ') || null);
}

// ---------- The deal with the devil: offered to everyone, first to accept takes it, and owes a task ----------
const DEAL = { minAlive: 5, rounds: [2, 3], seconds: 15, line: 3 };
// Ideas for the Devil. He can send any of these, or write his own. # is a player he names.
const TASKS = [
  ['Claim to be the Messiah', 'Say out loud that you are the Messiah.'],
  ['Claim to be the detective', 'Say you are the detective, and that # is mafia.'],
  ['Accuse someone', 'Accuse # of being mafia, out loud.'],
  ['Defend someone', 'Defend #, out loud.'],
  ['Call someone a pawn', 'Tell the table that # is the mafia\u2019s pawn.'],
  ['Whisper to someone', 'Whisper something to #, and refuse to tell the others what you said.'],
  ['Agree with someone', 'Agree out loud with the next thing # says.'],
  ['Tell your real role', 'Tell everyone your real role.'],
  ['Refuse to vote', 'Say \u201cI won\u2019t vote this round\u201d, and keep your hand down.'],
  ['Admit to a deal', 'Admit you made a deal with the Devil.'],
  ['Know too much', 'Say you know who the mafia is, but refuse to say who.'],
  ['Change your mind', 'Accuse someone, then take it back and accuse someone else.'],
  ['Act guilty', 'Act nervous when someone mentions the mafia, until somebody notices.']
];
// Ideas for a task repeated every round, in secret. Harmless once, strange by the third time. No names: that player could die.
const RITUALS = [
  ['Turn around', 'Stand up, turn around and sit back down.'],
  ['Ask the time', 'Ask somebody what time it is.'],
  ['Knock', 'Knock on the table three times before you speak.'],
  ['Bad feeling', 'Say \u201cI have a bad feeling about this\u201d.'],
  ['Thank someone', 'Thank somebody, and don\u2019t say what for.'],
  ['Make them stand', 'Get somebody else to stand up.'],
  ['Swap seats', 'Swap seats with somebody.'],
  ['Laugh', 'Laugh at something that isn\u2019t funny.']
];
// The Devil also makes empty threats to someone who never took the deal. Nothing happens if they refuse.
const BLUFFS = ['Admit you made a deal with the Devil.', 'Say out loud that you are the Messiah.', 'Say \u201cI won\u2019t vote this round\u201d, and keep your hand down.', 'Tell everyone your real role.'];
// The Devil chooses the moment: once per game, in round 2 or 3, before that round's first suspicion vote
const canOffer = g => g.phase !== 'over' && !g.deal && !g.dealUsed && DEAL.rounds.includes(g.round) && !g.open && !g.ballots.length && alive(g).length >= DEAL.minAlive;
function openDeal(g) {
  if (!canOffer(g)) return false;
  g.deal = { state: 'open', hands: [] }; g.dealUsed = true;
  note(g, 'devil', 'The Devil offered everyone a deal.');
  return true;
}
// Taps are only collected while the offer is open, so nobody can tell from the timing who got it
function reachDeal(g, id) {
  const p = byId(g, id), w = livePawn(g);
  if (!g.deal || g.deal.state !== 'open' || !p || !p.alive || (w && w.id === id) || g.deal.hands.includes(id)) return false;
  g.deal.hands.push(id);
  note(g, hasPower(g, p) ? 'messiah' : 'devil', p.name + ' reached for the deal' + (hasPower(g, p) ? ', but the Messiah can\u2019t take it.' : p.role === 'mafia' ? ', but villagers come first.' : '.'));
  return true;
}
// The first townsperson to reach gets it. If none did, the first mafia who reached. If nobody did, any mafia.
function closeDeal(g, rnd = Math.random) {
  if (!g.deal || g.deal.state !== 'open') return false;
  const hands = g.deal.hands.map(id => byId(g, id)).filter(q => q.alive), x = g.deal;
  const line = hands.filter(q => q.role !== 'mafia' && !hasPower(g, q)).slice(0, DEAL.line).map(q => q.id);
  const reserve = hands.filter(q => q.role === 'mafia').map(q => q.id);
  if (line.length) {
    g.deal = { state: 'taken', by: line[0], line: line.slice(1), reserve, took: g.round, due: g.round + 1, done: null };
    note(g, 'devil', nameOf(g, line[0]) + ' made a deal with the Devil.', 'You can set their task after a suspicion vote, by round ' + g.deal.due + '.' + (line.length > 1 ? ' Next in line: ' + line.slice(1).map(i => nameOf(g, i)).join(', then ') + '.' : ' Nobody else is in line, so a mafia is next.'));
  } else giveToMafia(g, reserve, g.round, false, 'No villager took the bait, so the Devil gave the deal to ', rnd);
  return true;
}
// The holder died without paying. The next villager who tapped gets the deal and the debt, and after them a mafia, for free.
function passDeal(g, who, rnd = Math.random) {
  const x = g.deal, w = livePawn(g), line = x.line.filter(id => byId(g, id).alive && !hasPower(g, byId(g, id)) && !(w && w.id === id));
  if (line.length) {
    g.deal = { state: 'taken', by: line[0], line: line.slice(1), reserve: x.reserve, took: x.took, due: g.round + 1, done: null, passed: true };
    note(g, 'devil', who + ' died owing the Devil, so the deal passed to ' + nameOf(g, line[0]) + '.', 'They were next to tap. Now they owe you a task.');
  } else giveToMafia(g, x.reserve, x.took, x.state === 'task', who + ' died owing the Devil, and no villager is left in line. The deal went to ', rnd);
}
// The Devil's own owe him nothing: they simply come back once. The first mafia who tapped, or any of them.
function giveToMafia(g, reserve, took, bluffed, text, rnd) {
  const m = reserve.map(id => byId(g, id)).find(q => q.alive) || shuffle(alive(g).filter(q => q.role === 'mafia'), rnd)[0];
  g.deal = null;
  if (!m) return;
  m.deal = true; g.deal = { state: 'own', took, due: g.round + 1, bluffed };
  note(g, 'devil', text + m.name + '.', m.name + ' is mafia, so there is no task. They will come back once.');
}
function bluff(g, not, rnd) {
  const w = livePawn(g), p = shuffle(alive(g).filter(q => q.id !== not && !q.deal && !(w && w.id === q.id)), rnd)[0];
  if (!p) return;
  p.bluff = shuffle(BLUFFS, rnd)[0];
  note(g, 'devil', 'The Devil threatened ' + p.name + ': \u201c' + p.bluff + '\u201d', 'It is a bluff. Nothing happens if they refuse.');
}
// The Devil sets the task himself, once a suspicion vote has closed: this round or the next, but no later
const canTask = g => !!(g.deal && g.deal.state === 'taken' && byId(g, g.deal.by).alive && g.ballots.length && !g.open);
const mustTask = g => canTask(g) && g.round >= g.deal.due;
function suspected(g) {   // alive players, most suspected first
  const n = {}; g.ballots.forEach(b => Object.entries(tally(g, b.votes)).forEach(([t, c]) => { n[t] = (n[t] || 0) + c; }));
  return alive(g).sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0));
}
function giveTask(g, text, every, rnd = Math.random) {
  const x = g.deal;
  text = String(text || '').trim().slice(0, 140);
  if (!text || !canTask(g)) return false;
  const top = suspected(g)[0];
  x.state = 'task'; x.text = text; x.every = !!every; x.kept = 0;
  if (top.id !== x.by && text === 'Defend ' + top.name + ', out loud.') x.warn = top.id;
  note(g, 'devil', 'The Devil told ' + nameOf(g, x.by) + ': \u201c' + text + '\u201d', every ? 'Every round, in secret, for as long as they live.' : null);
  bluff(g, x.by, rnd);
  return true;
}
// For bots: an idea from the list, about somebody else
const anyTask = (g, every, rnd = Math.random) => every ? shuffle(RITUALS, rnd)[0][1] : shuffle(TASKS, rnd)[0][1].replace('#', shuffle(alive(g).filter(p => p.id !== g.deal.by), rnd)[0].name);
const dealPending = g => !!(g.deal && g.deal.state === 'task' && byId(g, g.deal.by).alive && g.deal.done === null);
function settleDeal(g) {
  const x = g.deal;
  if (!x || x.state === 'open' || x.state === 'own') return null;
  const p = byId(g, x.by);
  if (x.state !== 'task') return null;
  if (x.done !== true) { p.alive = false; p.diedRound = g.round; p.how = 'broke the Devil\u2019s deal'; note(g, 'ghost', p.name + ' broke the deal and died.', x.done === 'told' ? 'They gave the secret away.' : null); passDeal(g, p.name); return p; }
  if (x.every) { x.kept++; x.done = null; note(g, 'devil', p.name + ' kept the deal in round ' + g.round + '.', 'They must do it again next round.'); return null; }
  g.deal = null;
  p.deal = true;
  note(g, 'devil', p.name + ' did the Devil\u2019s task and will come back once from the dead.');
  return null;
}
function useDeal(g, p) {
  if (!p.deal) return;
  p.deal = false; p.rising = true;
  note(g, 'devil', 'The Devil will bring ' + p.name + ' back after the next suspicion vote.');
}
// The Devil can't work miracles, so he fakes one. To the table it is the same Resurrection, at the same moment.
function fakeReturns(g) {
  const back = g.players.filter(p => p.rising && p.diedRound < g.round);
  back.forEach(p => {
    Object.assign(p, { rising: false, alive: true, score: RULES.start, trend: 0, delta: null, why: null, whisper: null, bet: null, inbox: [], byDeal: true });
    note(g, 'devil', p.name + ' came back through the Devil\u2019s deal.', 'The table sees a Resurrection. ' + (p.role === 'mafia' ? 'They are mafia.' : 'They are innocent.'));
  });
  return back;
}

// ---------- The pawn: mafia give the order, the Devil reports it, the game decides ----------
const livePawn = g => g.pawn && byId(g, g.pawn.id).alive ? g.pawn : null;
function giveOrder(g, id, kind, target) {
  const p = byId(g, id), w = livePawn(g), t = byId(g, target);
  if (!w || w.order || !Object.keys(ORDERS).includes(kind) || !t || !t.alive || t.id === w.id || !p || !p.alive || p.role !== 'mafia' || !asked(g)) return false;
  w.order = ORDERS[kind][1].replace('#', t.name); w.followed = null;
  note(g, 'pawn', p.name + ' ordered ' + nameOf(g, w.id) + ': \u201c' + w.order + '\u201d');
  return true;
}
const orderPending = g => { const w = livePawn(g); return !!(w && w.order && w.followed === null); };
function settlePawn(g) {
  const w = livePawn(g);
  if (!w) { g.pawn = null; return null; }
  const p = byId(g, w.id), sent = !!w.order;   // a round without an order still counts
  if (w.followed === false) { p.alive = false; p.diedRound = g.round; p.how = 'refused an order'; g.pawn = null; useDeal(g, p); note(g, 'ghost', p.name + ' refused the order and died again.'); return p; }
  w.rounds++; w.order = null; w.followed = null;
  if (w.rounds >= PAWN.rounds) { g.pawn = null; p.freed = true; }
  note(g, 'pawn', p.name + (sent ? ' followed the order' : ' got no order') + (g.pawn ? '. One more round and they are free.' : ' and is now free.'));
  return null;
}

function openBallot(g, rnd = Math.random) {
  // Two miracles to choose from each round. Resurrection is separate.
  closeDeal(g, rnd);
  if (stolen(g)) { if (!g.choice) g.offer = Object.keys(MIRACLES).filter(k => k !== 'resurrection' && possible(g, k)); }
  else if (!g.offer) g.offer = shuffle(Object.keys(MIRACLES).filter(k => k !== 'resurrection' && possible(g, k)), rnd).slice(0, 2);
  g.open = { id: (g.ballotSeq = (g.ballotSeq || 0) + 1), votes: {} };
}
function closeBallot(g) {
  if (g.open && Object.keys(g.open.votes).length) {
    g.ballots.push(g.open);
    const v = g.open.votes, n = tally(g, v), d = Object.keys(v).find(a => weight(g, a) > 1);
    note(g, 'vote', 'Suspicion vote: ' + Object.entries(n).sort((a, b) => b[1] - a[1]).map(([t, c]) => nameOf(g, t) + ' ' + c).join(', ') + '.',
      Object.entries(v).map(([a, t]) => nameOf(g, a) + ' named ' + nameOf(g, t)).join(', ') + '.' + (d ? ' ' + nameOf(g, d) + ' is the detective, so theirs counts twice.' : ''));
  }
  g.open = null;
}
function castVote(g, voter, target, ballotId) {
  const v = byId(g, voter), t = byId(g, target);
  if (!g.open || g.open.id !== ballotId || !v || !t || !v.alive || !t.alive || v === t) return false;
  g.open.votes[voter] = target;
  endIfDone(g);
  return true;
}

function kill(g, id, how) {
  const p = byId(g, id);
  if (!p || !p.alive) return;
  closeBallot(g);
  p.alive = false; p.diedRound = g.round; p.how = how;
  if (how === 'voted out') note(g, 'ghost', p.name + ' was voted out.', 'They were ' + (p.role === 'mafia' ? 'mafia.' : 'innocent: ' + ROLES[p.role].name.toLowerCase() + '.'));
  inherit(g, p);
  if (g.deal && g.deal.by === id) {
    const x = g.deal;   // someone who repeats a task is covered until the round they miss it
    if (x.done === true || (x.done === null && x.kept)) { p.deal = true; g.deal = null; note(g, 'devil', p.name + ' had done the Devil\u2019s task, so he will bring them back.'); }
    else passDeal(g, p.name);
  }
  useDeal(g, p);
}

// n = { killer, target, doctor, worker, detective } (player ids; all but the killer may be null)
function resolveNight(g, n) {
  let result = 'killed';
  const holy = g.holy; g.holy = null;
  if (g.active && g.active.kind === 'holy') g.active = null;
  if (!n.target) result = 'none';
  else if (holy === 'safe') result = 'holy';
  else if (holy === 'exposed') result = 'killed';
  else if (n.worker && byId(g, n.worker).role === 'mafia') result = 'blocked';
  else if (n.doctor && n.doctor === n.target) result = 'saved';
  g.night = { ...n, result, exposed: holy === 'exposed' };
  const T = n.target && nameOf(g, n.target);
  note(g, 'mafia', { none: 'The mafia attacked nobody.', holy: 'Holy night protected ' + T + '.', killed: 'The mafia killed ' + T + '.', blocked: 'The sex worker stopped the kill on ' + T + '.', saved: 'The doctor saved ' + T + '.' }[result],
    [n.target && nameOf(g, n.killer) + ' led the kill.', n.doctor && 'The doctor protected ' + nameOf(g, n.doctor) + '.', n.worker && 'The sex worker visited ' + nameOf(g, n.worker) + '.',
      n.detective && 'The detective checked ' + nameOf(g, n.detective) + ': ' + (byId(g, n.detective).role === 'mafia' ? 'mafia.' : 'not mafia.'), holy === 'exposed' && 'Holy night meant nobody could be saved.'].filter(Boolean).join(' '));
  if (result === 'killed') kill(g, n.target, 'killed at night');
  return result;
}

// Distinct voters and average share of the vote against one player this round
function heatOn(g, id) {
  const who = new Set(), sum = l => l.reduce((a, v) => a + weight(g, v), 0); let share = 0;
  g.ballots.forEach(b => {
    const voters = Object.keys(b.votes).filter(v => v !== id);
    const against = voters.filter(v => b.votes[v] === id);
    against.forEach(v => who.add(v));
    if (voters.length) share += sum(against) / sum(voters);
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
    let d = pts.length ? pts.reduce((a, b) => a + b, 0) / pts.length : 0, why = [['Votes', d]];
    if (g.night && g.night.killer === p.id && g.night.result !== 'none')
      d = g.night.result === 'killed' ? RULES.killMin + rnd() * (RULES.killMax - RULES.killMin) : RULES.killFailed, why = [[g.night.result === 'killed' ? 'Led the kill' : 'Kill failed', d]];
    if (heatOn(g, p.id)) { d -= RULES.heatPenalty; why.push(['Under suspicion', -RULES.heatPenalty]); }
    const luck = (rnd() * 2 - 1) * RULES.noise; why.push(['Luck', luck]);
    change[p.id] = d + luck;
    p.why = why.map(([k, x]) => [k, Math.round(x)]);
  });
  alive(g).forEach(p => {
    const before = p.score;
    p.score = Math.max(0, Math.min(100, Math.round(p.score + change[p.id])));
    p.trend = Math.sign(p.score - before); p.delta = p.score - before;
  });
  const sign = x => (x > 0 ? '+' : x < 0 ? '\u2212' : '') + Math.abs(x);
  note(g, 'score', 'Scores changed.', alive(g).map(p => p.name + ' ' + sign(p.delta)).join(', ') + '.');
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
  // The Devil warns people. Some of it is true.
  alive(g).forEach(p => {
    const betrayed = p.role === 'mafia' && g.ballots.some(b =>
      Object.keys(b.votes).some(v => b.votes[v] === p.id && byId(g, v).role === 'mafia'));
    if (betrayed) p.inbox.push(WARN.betrayed);
    else if (heatOn(g, p.id)) p.inbox.push(WARN.heat);
    p.inbox.forEach(t => note(g, 'warn', 'The Devil warned ' + p.name + ': \u201c' + t + '\u201d', 'It is true.'));
  });
  // ...and some of it is a lie
  if (rnd() < LIES) {
    const p = shuffle(alive(g).filter(q => !q.inbox.length), rnd)[0];
    if (p) {
      const not = shuffle(alive(g).filter(q => q !== p && !g.ballots.some(b => b.votes[q.id] === p.id)), rnd)[0];
      const t = p.role === 'mafia' && rnd() < 0.5 ? WARN.betrayed : not && rnd() < 0.6 ? not.name + ' has named you as mafia.' : WARN.heat;
      p.inbox.push(t); note(g, 'warn', 'The Devil warned ' + p.name + ': \u201c' + t + '\u201d', 'It is a lie.');
    }
  }
  // Ghost whispers: a limited number get through
  const sent = g.players.filter(p => !p.alive && p.whisper && byId(g, p.whisper.to) && byId(g, p.whisper.to).alive);
  const seance = g.active && g.active.kind === 'seance';
  shuffle(sent, rnd).slice(0, seance ? sent.length : g.players.length >= 9 ? 2 : 1).forEach(p => {
    byId(g, p.whisper.to).inbox.push(p.whisper.text); p.whisper.heard = true;
  });
  if (seance && g.active.stolen) g.players.filter(p => !p.alive).forEach(ghost => {   // lies in dead voices
    const to = shuffle(alive(g).filter(p => p.role !== 'mafia'), rnd)[0], who = to && shuffle(alive(g).filter(p => p.role !== 'mafia' && p !== to), rnd)[0];
    if (!who) return;
    const t = who.name + (rnd() < 0.5 ? ' is mafia.' : ' killed me.');
    to.inbox.push(t); note(g, 'devil', 'The Devil whispered to ' + to.name + ' as a ghost: \u201c' + t + '\u201d', 'It is a lie.');
  });
  g.players.filter(p => !p.alive && p.whisper).forEach(p => note(g, 'seance', p.name + ' whispered to ' + nameOf(g, p.whisper.to) + ': \u201c' + p.whisper.text + '\u201d', p.whisper.heard ? 'It got through.' : 'It was lost.'));
  g.players.forEach(p => {
    p.inbox = shuffle(p.inbox, rnd);
    if (!p.alive && p.bet) { p.bets = (p.bets || 0) + 1; if (byId(g, p.bet).role === 'mafia') p.betHits = (p.betHits || 0) + 1; }
    p.whisper = null; p.bet = null;
  });
  if (!g.holy) g.active = null;
  g.raised = null;
  g.players.forEach(p => { p.freed = false; });
  g.players.forEach(p => { p.byDeal = false; p.bluff = null; });
  const fallen = [settleDeal(g), settlePawn(g)].filter(Boolean);
  g.round++;
  newRound(g);
  return { fallen };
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
  if (g.phase === 'play') {
    const x = g.deal;
    v.wears = !!me.deal; v.rising = !!me.rising; v.byDeal = !!me.byDeal; v.bluff = me.alive ? me.bluff || null : null;
    if (x && me.alive) {
      if (x.by === id) v.deal = x.state === 'task' ? { is: 'task', text: x.text, every: x.every, kept: x.kept } : { is: 'holder', passed: !!x.passed };
      else if (x.state === 'open') {
        if (!(livePawn(g) && g.pawn.id === id)) v.deal = { is: !x.hands.includes(id) ? 'open' : hasPower(g, me) ? 'messiah' : 'waiting', left: Math.max(0, (x.until || 0) - Date.now()) };
      }
      else if (x.state === 'task' && x.warn === id) v.deal = { is: 'suspect' };
      else if (x.took === g.round) v.deal = { is: 'gone' };
    }
    if (me.alive && me.role === 'detective' && g.file) v.file = g.file.map(x => ({ name: nameOf(g, x), alive: byId(g, x).alive, cleared: (g.cleared || []).includes(x) }));
    v.active = g.active ? { kind: g.active.kind, text: g.active.text } : null;   // never says whose miracle it was
    v.stolen = !me.alive && stolen(g) && (me.role === 'messiah' || hasPower(g, me));
    const w = livePawn(g);
    if (me.alive && hasPower(g, me) && g.open) v.miracle = { offer: (g.offer || []).filter(k => k !== 'resurrection'), choice: g.choice, heir: !g.passed, raise: possible(g, 'resurrection') };
    v.raised = g.raised ? { kind: 'resurrection', text: g.raised.text } : null;
    v.power = me.alive && me.role === 'messiah' && !g.bearer && g.heir ? { is: 'named', name: nameOf(g, g.heir), alive: byId(g, g.heir).alive }
      : me.role === 'mafia' ? (me.tempted ? { is: 'tempted', name: me.tempted } : null)
      : g.bearer === id ? { is: 'son' } : me.gave && !stolen(g) ? { is: 'gave', name: me.gave } : null;
    if (me.alive && me.returned) v.back = w && w.id === id ? { pawn: true, order: w.order, left: PAWN.rounds - w.rounds } : { pawn: false, freed: !!me.freed };
    if (w && me.alive && me.role === 'mafia') v.pawn = { id: w.id, name: byId(g, w.id).name, order: w.order, open: asked(g) };
  }
  if (over) { v.bestGhost = bestGhost(g); v.log = g.log || []; }
  return v;
}
function bestGhost(g) {
  const c = g.players.filter(p => p.role !== 'mafia' && p.betHits).sort((a, b) => b.betHits - a.betHits);
  return c.length ? c.filter(p => p.betHits === c[0].betHits).map(p => p.name).join(' and ') : null;
}
if (typeof module !== 'undefined') module.exports = { ORDERS, RITUALS, canTask, mustTask, anyTask, giveTask, canOffer, clash, passDeal, inGame, possible, clearName, hasPower, bearer, STOLEN, stolen, raisable, chooseStolen, updateFile, LIES, TASKS, DEAL, openDeal, reachDeal, closeDeal, dealPending, note, endBallot, PAWN, MIRACLES, outsAllowed, chooseMiracle, giveOrder, orderPending, livePawn, shuffle, RULES, WARN, alive, byId, winner, newRound, openBallot, closeBallot, castVote, kill, resolveNight, nextRound, viewFor, heatOn };
