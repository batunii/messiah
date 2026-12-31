// ---------- Bot players: fill empty seats so you can test alone or with a few phones ----------
const BOT_NAMES = ['Asha', 'Ben', 'Cara', 'Dev', 'Eve', 'Finn', 'Gus', 'Hana', 'Ivy', 'Jay', 'Kit', 'Lena', 'Milo', 'Nia', 'Omar'];
const any = a => a[Math.floor(Math.random() * a.length)];
function addBot(g, role) {
  const name = BOT_NAMES.find(n => !g.players.some(p => p.name.toLowerCase() === n.toLowerCase()));
  if (name) g.players.push({ id: newId(), secret: newId(), name, bot: true, alive: true, role: role || null, score: RULES.start, trend: 0, inbox: [] });
}
// What one bot would do right now, as the same message a real phone sends. Null if it has nothing to do.
function botMove(g, p) {
  const v = viewFor(g, p.id), living = alive(g), others = living.filter(q => q !== p);
  if (g.phase !== 'play' || !others.length) return null;
  if (!p.alive) {
    if (!asked(g)) return null;
    if (!v.whisper) {
      const to = any(others), about = any(others.filter(q => q !== to)) || to;
      return { t: 'whisper', to: to.id, text: any(['Do not trust ' + about.name + '.', about.name + ' is innocent.', 'Bring me back.', WARN.heat, WARN.betrayed]) };
    }
    return v.bet ? null : { t: 'bet', target: any(others).id };
  }
  if (v.ballot && !v.ballot.voted) {
    const w = others.map(q => p.role === 'mafia' ? (q.role === 'mafia' ? .25 : 1) : q.role === 'mafia' ? 1.7 : 1);
    let r = Math.random() * w.reduce((a, b) => a + b); const i = w.findIndex(x => (r -= x) < 0);
    return { t: 'vote', target: others[Math.max(0, i)].id, ballot: v.ballot.id };
  }
  if (v.miracle && !v.miracle.choice && (v.miracle.offer.length || v.miracle.heir)) {
    if (v.miracle.heir && Math.random() < .15) return { t: 'miracle', kind: 'heir', target: any(others).id };
    if (!v.miracle.offer.length) return { t: 'miracle', kind: 'pass' };
    const kind = Math.random() < .85 ? any(v.miracle.offer) : 'pass', dead = g.players.filter(q => !q.alive);
    return { t: 'miracle', kind, target: kind === 'resurrection' ? any(dead).id : null };
  }
  if (v.deal && v.deal.is === 'open' && Math.random() < .01) return { t: 'deal' };
  if (v.pawn && v.pawn.open && !v.pawn.order) {
    const t = any(living.filter(q => q.role !== 'mafia' && q.id !== v.pawn.id)) || p;
    return { t: 'order', text: any(['Accuse # of being mafia.', 'Raise your hand to vote # out.']).replace('#', t.name) };
  }
  return null;
}
function botNight(g) {
  const A = alive(g), id = l => l.length ? any(l).id : null, has = r => A.some(p => p.role === r);
  if (!A.some(p => p.role === 'mafia')) return { killer: null, target: null };
  return { killer: id(A.filter(p => p.role === 'mafia')), target: id(A.filter(p => p.role !== 'mafia')), doctor: has('doctor') ? id(A) : null,
    worker: has('worker') ? id(A.filter(p => p.role !== 'worker')) : null, detective: has('detective') ? id(A.filter(p => p.role !== 'detective')) : null };
}
function botHands(g) {   // whoever the last suspicion votes point at
  const n = {}; g.ballots.forEach(b => Object.values(b.votes).forEach(t => { if (byId(g, t).alive) n[t] = (n[t] || 0) + 1; }));
  const top = Math.max(0, ...Object.values(n)), l = Object.keys(n).filter(k => n[k] === top);
  return l.length ? any(l) : any(alive(g)).id;
}
