// Plays thousands of random games at each table size and checks the rules hold in every round.
const E = require('../src/engine.js'), assert = require('assert'), R = Math.random;
const pick = a => a[Math.floor(R() * a.length)];
const wp = (a, w) => { let r = R() * w.reduce((x, y) => x + y); for (let i = 0; i < a.length; i++) if ((r -= w[i]) < 0) return a[i]; return a[a.length - 1]; };
const N = +process.argv[2] || 4000;
if (process.env.DEAL === '0') E.DEAL.minAlive = 99;
const TRY = JSON.parse(process.argv[3] || '{}'); Object.assign(E.PAWN, TRY);
function deal(n, m, worker, messiah) {
  const roles = [...Array(m).fill('mafia'), 'doctor', 'detective', worker ? 'worker' : 'villager', ...(messiah ? ['messiah'] : [])];
  while (roles.length < n) roles.push('villager');
  const g = { phase: 'play', round: 1, players: roles.map((role, i) => ({ id: 'p' + i, name: 'P' + i, role, alive: true, score: 50, inbox: [] })) };
  E.newRound(g); return g;
}
function check(g) {
  g.players.forEach(p => {
    assert(Number.isFinite(p.score) && p.score >= 0 && p.score <= 100);
    const v = E.viewFor(g, p.id);
    assert(v.players.every(q => !('role' in q)), 'role leaked');
    assert(!('score' in v.players.find(q => q.id === p.id)), 'own score leaked');
    assert(p.role === 'mafia' || !v.mates.length);
  });
}
function play(g, s, trust) {
  let w = null; const al = () => E.alive(g), has = r => al().find(p => p.role === r), known = new Set();
  while (true) {
    const maf = al().filter(p => p.role === 'mafia'), town = al().filter(p => p.role !== 'mafia');
    const res = E.resolveNight(g, { killer: maf.length ? pick(maf).id : null, target: maf.length ? pick(town).id : null, doctor: has('doctor') ? pick(al()).id : null,
      worker: has('worker') ? pick(al().filter(p => p.role !== 'worker')).id : null });
    s.nights++; s[res] = (s[res] || 0) + 1;
    if (has('detective')) { const L = process.env.FILE === '0' ? [] : (g.file || []).map(x => E.byId(g, x)).filter(x => x.alive && !known.has(x.id)); const t = L.length ? pick(L) : pick(al().filter(p => p.role !== 'detective')); if (t.role === 'mafia') known.add(t.id); }
    if (w = E.winner(g)) break;
    for (let b = 0; b < 2; b++) {
      E.openBallot(g); const id = g.open.id;
      al().forEach(p => { const o = al().filter(q => q !== p);
        E.castVote(g, p.id, wp(o, o.map(q => (p.role === 'mafia' ? (q.role === 'mafia' ? .25 : 1)
          : p.role === 'detective' && known.has(q.id) ? 30 : p.role === 'detective' && process.env.FILE !== '0' && (g.file || []).includes(q.id) ? 4 : (q.role === 'mafia' ? 1.6 + .2 * (g.round - 1) : 1) * Math.exp(trust * (q.score - 50) / 15)))).id, id); });
      const due = g.players.some(p => p.rising && p.diedRound < g.round), can = E.possible(g, 'resurrection');
      const me = g.open && al().find(p => E.hasPower(g, p));   // not open if the only holder just came back
      if (g.open && !g.choice && (me || E.stolen(g))) {
        const S = E.stolen(g), use = !S || process.env.STEAL !== '0', pool = S ? E.raisable(g) : g.players.filter(p => !p.alive);
        const heir = !S && !g.passed && R() < +(process.env.HEIR || .15), k = heir ? 'heir' : use && g.offer.length && R() < .8 ? pick(g.offer) : 'pass';
        const raise = use && can && pool.length && !E.clash(g, k) && R() < .6 ? pick(pool).id : null;
        assert(!g.offer.includes('resurrection'));
        assert(S ? E.chooseStolen(g, k, null, raise) : E.chooseMiracle(g, me.id, k, heir ? pick(al().filter(p => p !== me)).id : null, raise));
        if (heir) s.heir = (s.heir || 0) + 1;
        if (k !== 'pass' && !heir) { s.mir[k] = (s.mir[k] || 0) + 1; assert(g.active.kind === k); if (S) s.stole = (s.stole || 0) + 1; }
        if (S && k === 'vision') assert(!g.players.some(p => p.role === 'mafia' && g.active.text.includes(p.name + ',') | g.active.text.includes(p.name + '.')));
        if (S && k === 'holy') assert(g.holy === 'exposed');
        if (raise) { s.mir.resurrection = (s.mir.resurrection || 0) + 1; if (g.pawn && g.pawn.id === raise) s.pawns++; assert(E.byId(g, raise).alive && g.raised.text.includes(E.byId(g, raise).name)); if (due) s.held = (s.held || 0) + 1; }
        if (!E.winner(g)) check(g); assert(g.players.every(p => { const v = E.viewFor(g, p.id); return !/stolen|byDeal/.test(JSON.stringify([v.active, v.raised])); }));
      }
      assert(!g.open); if (due) { s.back = (s.back || 0) + 1; assert(!g.players.some(p => p.rising && p.diedRound < g.round)); } g.landed = false;
      if (w = E.winner(g)) break;
    }
    if (w) break;
    let sus = null;
    if (E.canTask(g) && (E.mustTask(g) || R() < .5)) { const ev = R() < +(process.env.EVERY || .5); assert(E.giveTask(g, E.anyTask(g, ev), ev)); }
    if (E.dealPending(g)) { s.task = (s.task || 0) + 1; g.deal.done = R() < (g.deal.every ? .9 : .8); if (g.deal.done && g.deal.warn) sus = g.deal.warn; }
    let forced = null;
    if (E.livePawn(g)) {
      const t = pick(al().filter(p => p.role !== 'mafia' && p.id !== g.pawn.id));
      if (t) { assert(E.giveOrder(g, al().find(p => p.role === 'mafia').id, 'vote', t.id)); assert(E.orderPending(g)); g.pawn.followed = R() < .75; if (g.pawn.followed) forced = t.id; s.orders++; }
    }
    if (process.env.FILE !== '0' && has('detective')) { const f = g.file.map(x => E.byId(g, x)); assert((f.length >= 2 || g.raised) && !f.includes(has('detective'))); }
    const c = {}; if (forced) c[forced] = 1; if (sus) c[sus] = -2; g.ballots.forEach(b => Object.entries(b.votes).forEach(([a, v]) => c[v] = (c[v] || 0) + (process.env.FILE !== '0' && E.byId(g, a).role === 'detective' ? 2 : 1)));
    for (let k = E.outsAllowed(g); k > 0 && !w; k--) {
      const live = Object.keys(c).filter(x => E.byId(g, x).alive); if (!live.length) break;
      const mx = Math.max(...live.map(x => c[x])), out = pick(live.filter(x => c[x] === mx));
      g.outs.push(out); E.kill(g, out); w = E.winner(g);
    }
    if (w) break;
    const ghosts = g.players.filter(p => !p.alive);
    ghosts.forEach(p => { p.whisper = { to: pick(al()).id, text: 'boo' }; p.bet = pick(al()).id; });
    const r = g.round, worn = g.players.filter(p => p.deal).length, seance = g.active && g.active.kind === 'seance', nx = E.nextRound(g);
    s.refused += nx.fallen.filter(p => p.how === 'refused an order').length; s.broke = (s.broke || 0) + nx.fallen.filter(p => /deal/.test(p.how)).length;
    if (!process.env.WHEN ? E.canOffer(g) && (g.round === 3 || R() < .5) : g.round === +process.env.WHEN && E.canOffer(g)) { assert(E.openDeal(g));   // brave townspeople and mafia race for it; sometimes nobody moves
      al().filter(p => E.hasPower(g, p) || p.role === 'mafia').forEach(p => { if (R() < .5) E.reachDeal(g, p.id); });
      const t = al().filter(p => !E.hasPower(g, p) && p.role !== 'mafia' && !(E.livePawn(g) && g.pawn.id === p.id)), bold = R() < +(process.env.BRAVE || .7) && t.length;
      if (bold) for (const q of E.shuffle(t).slice(0, 1 + Math.floor(R() * 3))) assert(E.reachDeal(g, q.id));
      E.closeDeal(g); assert(g.deal.state === (bold ? 'taken' : 'own'));
      s.deal = (s.deal || 0) + 1;
    }
    s.mdeal = (s.mdeal || 0) + (g.deal && g.deal.state === 'own' ? 1 : 0); s.won = (s.won || 0) + (g.players.filter(p => p.deal).length > worn);
    if (w = E.winner(g)) break;
    check(g);
    const boo = g.players.reduce((x, p) => x + p.inbox.filter(t => t === 'boo').length, 0);
    assert(nx.fallen.length || boo === (seance ? ghosts.length : Math.min(ghosts.length, g.players.length >= 9 ? 2 : 1))); s.sent += ghosts.length; s.got += boo;
    s.warn += al().filter(p => p.inbox.some(t => t !== 'boo')).length; s.between++;
    const M = al().filter(p => p.role === 'mafia'), T = al().filter(p => p.role !== 'mafia'); let a = 0;
    M.forEach(x => T.forEach(y => a += x.score > y.score ? 1 : x.score === y.score ? .5 : 0));
    const k = Math.min(r, 4); (s.auc[k] = s.auc[k] || [0, 0])[0] += a / M.length / T.length; s.auc[k][1]++;
    const top = Math.max(...al().map(p => p.score)), tops = al().filter(p => p.score === top); s.top += tops.filter(p => p.role === 'mafia').length / tops.length; s.base += M.length / al().length;
  }
  if ((g.log || []).some(e => /deal passed to/.test(e.text))) s.passed = (s.passed || 0) + 1; if ((g.log || []).some(e => /The deal went to/.test(e.text))) s.exh = (s.exh || 0) + 1;
  s.games++; if (w === 'town') s.town++; s.rounds += g.round; s.one += g.round === 1;
}
const pc = (a, b) => b ? Math.round(100 * a / b) + '%' : '-';
function run(n, m, worker = true, trust = 0, messiah = true) {
  const s = { games: 0, town: 0, rounds: 0, one: 0, nights: 0, killed: 0, saved: 0, blocked: 0, none: 0, sent: 0, got: 0, warn: 0, between: 0, top: 0, base: 0, auc: {}, mir: {}, pawns: 0, orders: 0, refused: 0 };
  for (let i = 0; i < N; i++) play(deal(n, m, worker, messiah), s, trust);
  console.log([`${n}p/${m}m`, worker ? 'SW' : 'noSW', messiah ? 'MESSIAH' : 'plain', 'trust ' + trust, 'town ' + pc(s.town, s.games), 'rounds ' + (s.rounds / s.games).toFixed(1), '1-round ' + pc(s.one, s.games), 'saved ' + pc(s.saved, s.nights), 'blocked ' + pc(s.blocked, s.nights),
    'whispers through ' + pc(s.got, s.sent), 'warned/round ' + (s.warn / s.between).toFixed(1), 'top is mafia ' + pc(s.top, s.between) + ' vs ' + pc(s.base, s.between), 'tell ' + Object.entries(s.auc).map(([k, a]) => k + ':' + pc(...a)).join(' '), ...(messiah ? ['miracles/game ' + (Object.values(s.mir).reduce((a, b) => a + b, 0) / s.games).toFixed(2), JSON.stringify(Object.fromEntries(Object.entries(s.mir).map(([k, v]) => [k, pc(v, s.games)]))), 'heirs ' + pc(s.heir || 0, s.games) + ' stolen/game ' + ((s.stole || 0) / s.games).toFixed(2), 'pawns ' + pc(s.pawns, s.games), 'refused ' + s.refused, 'deal offered ' + pc(s.deal || 0, s.games) + ' task ' + pc(s.task || 0, s.games) + ' died of it ' + pc(s.broke, s.games) + ' won ' + pc(s.won, s.games) + ' passed on ' + pc(s.passed || 0, s.games) + ' reached mafia ' + pc(s.exh || 0, s.games) + ' returns ' + pc(s.back || 0, s.games) + ' both at once ' + pc(s.held || 0, s.games)] : [])].join(' | '));
}
for (const [n, m] of [[7, 2], [8, 2], [9, 2], [10, 3], [12, 3], [15, 4]]) { run(n, m, true, 0, false); run(n, m); }
