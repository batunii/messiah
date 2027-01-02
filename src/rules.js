// ---------- The rulebook. The game's Rules button and the PDF both read from here. ----------
const LINEUPS = {   // tested in thousands of simulated games
  7: { mafia: 2, messiah: 1, detective: 1, doctor: 1, worker: 1, villager: 1 }, 8: { mafia: 2, messiah: 1, detective: 1, doctor: 1, villager: 3 },
  9: { mafia: 2, messiah: 1, detective: 1, doctor: 1, villager: 4 }, 10: { mafia: 3, messiah: 1, detective: 1, doctor: 1, worker: 1, villager: 3 },
  11: { mafia: 3, messiah: 1, detective: 1, doctor: 1, villager: 5 }, 12: { mafia: 3, messiah: 1, detective: 1, doctor: 1, villager: 6 },
  13: { mafia: 4, messiah: 1, detective: 1, doctor: 1, worker: 1, villager: 5 }
};
// Mafia are about 30% of the table at 7, 10 and 13, and 22 to 27% at the other sizes
const WORKER_WHY = 'The sex worker plays at 7, 10 and 13, where the mafia are strongest for the size of the table. At other sizes the town would get too strong, so a villager takes that seat.';
const lineupText = n => LINEUPS[n] && Object.entries(LINEUPS[n]).map(([k, c]) => c === 1 ? ROLES[k].name.toLowerCase().replace('messiah', 'Messiah') : c + ' ' + (k === 'villager' ? 'villagers' : k)).join(', ');
// Under each role's description: how you win, then what people ask next
const ROLE_MORE = {
  mafia: ['You win with the Devil, when mafia equal everyone else alive.', 'You know who the other mafia are. Agree on one victim in silence, with your eyes.'],
  detective: ['You win with the town, when every mafia is out.', 'You can share what you find, but then the mafia know who to kill. Nobody has to believe you.'],
  doctor: ['You win with the town, when every mafia is out.', 'You can protect yourself. You won\u2019t be told if you saved someone.'],
  worker: ['You win with the town, when every mafia is out.', 'Any mafia will do. It doesn\u2019t have to be the one leading the kill.'],
  messiah: ['You win with the town, when every mafia is out.', 'Once per game, you can name an heir. If you die, they get your power, unless they are mafia. Then the Devil does.'],
  villager: ['You win with the town, when every mafia is out.', 'You are the only people who can safely tell the truth, and nobody will believe you.']
};
// What each miracle means for the table
const MEANING = {
  resurrection: 'Was it the Messiah\u2019s miracle, or the Devil faking one? They could be free, mafia, or the mafia\u2019s pawn. Only the Messiah knows if it was theirs.',
  vision: 'Is it a real clue, or did it come from the Devil? If the Devil has stolen the Messiah\u2019s power, all three are innocent.',
  blood: 'Hold two shows of hands, one after the other.',
  holy: 'You won\u2019t be told which. If nobody can be saved, the doctor and the sex worker can\u2019t stop a kill.',
  seance: 'Normally only one or two whispers get through. Ghosts can lie, so choose who to believe.'
};
const SCORES = 'It rises when someone names a mafia, and when a mafia leads a kill. It falls when someone names an innocent, or when many people suspect them. So a high score means a good judge or a busy killer.';

const WAGER = ['God and the Devil have made a bet. The Devil says humans need only a little push to destroy each other. God says they are better than that.',
  'They agreed on terms. The Devil can\u2019t speak to anyone or lay a hand on them. He can only tempt, threaten and deceive from the shadows. So he sent his mafia to live among you. God sent the Messiah, and bet on you.'];
const BOOK = [
  { id: 'wager', art: 'devil', title: 'The wager', body: WAGER },
  { id: 'goal', art: 'dawn', title: 'How to win', body: [
    'The mafia play for the Devil. The Messiah and everyone else play for the town. Everyone gets a secret role on their phone. The talking, accusing and voting out happen at the table.',
    { items: [['The town wins', 'when every mafia is out. God wins the bet.'], ['The Devil wins', 'when there are as many mafia alive as everyone else. Humans did the rest.'], ['Someone due to come back', 'still counts as alive for this.']] }] },
  { id: 'laws', art: 'messiah', title: 'The four laws', body: [
    { items: [['Never show your phone.', 'You can claim anything about your role or your messages. You can\u2019t prove it.'],
      ['The Devil lies.', 'He can\u2019t speak, so he works through your phone. The messages he sends may be false.'],
      ['Protect the Messiah.', 'If they die, the Devil can steal their miracles, and nobody at the table is told.'],
      ['The dead stay silent.', 'Ghosts can only speak through their phones.']] }] },
  { id: 'round', art: 'vote', title: 'How a round goes', body: [
    { steps: [['Night.', 'Everyone closes their eyes. The Devil wakes the mafia, the doctor, the sex worker and the detective in turn.'],
      ['Morning.', 'Every screen shows who died, or that nobody did. It never says why.'],
      ['Suspicion vote.', 'On your phone, name who you think is mafia. This is secret and throws nobody out. The Messiah acts now too.'],
      ['Debate.', 'Out loud, for as long as it takes. The Devil may ask for more suspicion votes.'],
      ['Show of hands.', 'The table votes someone out. If it\u2019s a tie, vote again or let everyone live. Their role stays secret until the game ends.'],
      ['Next round.', 'Scores change, whispers arrive, and debts to the Devil and the mafia are settled.']] }] },
  { id: 'scores', art: 'score', title: 'Confidence scores', body: [
    'Everyone starts at 50, on a scale of 0 to 100. You see every score except your own, so you need other people to tell you yours. They may lie.',
    { items: [['You name a mafia:', '+10 to +20. The fewer others who got it right, the more you gain.'], ['You name an innocent:', '\u22125.'],
      ['You are mafia and lead a kill:', '+15 to +25, instead of points for your vote. If the kill fails, 0.'],
      ['You are under suspicion:', '\u221212, when two or more people name you and they make up about a third of the vote.'], ['Luck:', 'up to 3 points either way, to hide the pattern.']] },
    'If there are several votes in a round, your points are averaged. Scores only move when the next round starts.'] },
  { id: 'detective', art: 'detective', title: 'The detective\u2019s case file', body: [
    'The detective has a private list of suspects, and at least one of them is mafia. It has 3 names with up to 7 players, 4 with 8 to 11, and 5 with 12 or more. A new list opens when its mafia are gone or too few names are left alive.',
    'The detective\u2019s suspicion vote also counts twice. The table isn\u2019t told.'] },
  { id: 'miracles', art: 'messiah', title: 'Miracles', body: [
    'During the suspicion vote, the Messiah may perform one miracle from a choice of two. It lands on every screen when the vote closes. Nobody is told who did it. Each works once per game. Resurrection is extra: the Messiah can use it in the same round as another miracle.',
    { items: [['Resurrection:', 'a dead player returns with their old role. If they\u2019re from the town, a coin flip decides whether they come back free or as the mafia\u2019s pawn. A mafia comes back as mafia.'],
      ['Vision:', 'everyone sees three names, and at least one is mafia. If the detective still has 4 or more names, it also clears an innocent from their list. Only in games with 8 or more players and 2 or more mafia.'],
      ['Blood moon:', 'the table votes out two people this round.'],
      ['Holy night:', 'a coin flip. Next night, either nobody can die, or nobody can be saved.'],
      ['S\u00e9ance:', 'every ghost whisper sent this round gets through.']] }] },
  { id: 'son', art: 'son', title: 'The Son of God', body: [
    'Once per game, instead of a miracle, the Messiah can name someone alive as their heir. Nothing changes while the Messiah lives. They keep their power, and nobody is told, not even the heir. If the Messiah dies:',
    { items: [['The heir is from the town:', 'they become the Son of God. They keep their own role and gain the miracles.'], ['The heir is mafia, or already dead:', 'the Devil gets the miracles.']] }] },
  { id: 'deal', art: 'devil', title: 'The Devil\u2019s deal', body: [
    'Once per game, at the start of round 2 or 3, the Devil can offer every phone a deal: come back from the dead once. At least 5 people must be alive. You have about 15 seconds.',
    { items: [['The first villager to tap gets it,', 'even if a mafia was faster. Anyone in the town counts as a villager here. The Messiah and the mafia\u2019s pawn can\u2019t have it.'],
      ['They owe a task.', 'After a suspicion vote that round or the next, the Devil sends them something to do at the table. It can be anything except showing a phone. Do it, and the Devil owes them a return. Refuse, and they die.'],
      ['The task may be every round.', 'Then it\u2019s a secret. They repeat it each round and make up a reason. If they miss one, or admit it\u2019s the deal, they die. While they keep it up, they come back if killed.'],
      ['If they die without doing it,', 'the deal and the debt pass to the next villager who tapped, then the one after. Up to three are remembered.'],
      ['If no villager taps, or none is left,', 'the fastest mafia gets it with no task. If no mafia tapped, a random one does.'],
      ['Every phone says \u201cThe deal is taken\u201d at the same moment.', 'Nobody is told who has it.'],
      ['Coming back:', 'after the suspicion vote in the round after they die. It works once. Every screen calls it a Resurrection, and only the Messiah knows it wasn\u2019t theirs.'],
      ['There can be two Resurrections in a game:', 'one from the Messiah and one from this deal, even in the same round. If you only see one, it could be either.']] },
    'The Devil may also make demands of people who never took the deal. He won\u2019t say if he means it.'] },
  { id: 'dead', art: 'ghost', title: 'Ghosts', body: [
    'When you die, you become a ghost. Stay silent at the table, but keep playing on your phone.',
    { items: [['Whisper.', 'Each round, send one message to someone alive. It can be true or a lie, and they won\u2019t know who sent it. One gets through each round, or two if the game started with 9 or more players.'],
      ['Bet.', 'Each round, bet on who is mafia. The best guesser is named when the game ends.']] },
    'You don\u2019t get to see anyone\u2019s role.'] },
  { id: 'pawn', art: 'pawn', title: 'Pawns', body: [
    'A pawn came back from the dead, but the mafia hold their leash for two rounds. They keep their role and still win with the town.',
    { items: [['The mafia send one order a round,', 'so two in all. They can only tell the pawn to accuse someone, defend someone, or vote someone out. The pawn isn\u2019t told who the mafia are.'],
      ['Obey,', 'and you live. After two rounds you are free, even if an order never came.'], ['Refuse,', 'and you die again when the round ends.']] }] },
  { id: 'stolen', art: 'blood', title: 'If the Messiah dies', body: [
    'Unless they named an heir from the town, the Devil steals every miracle that\u2019s left and may use one each round. They look exactly the same on your screens, but they always do harm.',
    { items: [['Resurrection', 'always makes a pawn, and never brings back the Messiah.'], ['Vision', 'names three innocents, and clears a real mafia for the detective.'],
      ['Holy night', 'means nobody can be saved.'], ['S\u00e9ance', 'adds a lie in the voice of each ghost.'], ['Blood moon', 'is the same, but the Devil picks the moment.']] }] }
];
// Shown only on the Devil's tablet, and on the Devil's page of the PDF
const DEVIL_BOOK = { id: 'running', art: 'devil', title: 'Running the game', body: [
  'You are the Devil. You have bet God that humans will destroy each other, and you want your mafia to win. You see everything on your tablet and tell the game what happened at the table. Keep the page open and the screen out of sight.',
  { steps: [['Assign the roles', 'yourself, then tap Send roles to phones. Let everyone read theirs in private.'],
    ['Run the night out loud,', 'then record what happened. Call every role each night, even if that person is dead, so nobody can tell who is gone.'],
    ['Offer your deal', 'in round 2 or 3, before the suspicion vote. Explain it first if you need to. You only get to offer it once, and you can choose not to.'],
    ['Open the suspicion vote.', 'It closes when everyone has voted and the Messiah has decided.'],
    ['Set the task.', 'If a villager took your deal, write them anything to do at the table, that round or the next. Ask for it once, or every round in secret. Keep it possible, never ask to see a phone, and don\u2019t give away real roles.'],
    ['Watch the debate.', 'If someone owes the Devil a task or the mafia an order, you\u2019ll see it. Tap whether they did it. The game decides what happens next.'],
    ['Count the hands', 'and eliminate whoever the table chose.'],
    ['Tap Next round.', 'Scores change, whispers arrive, and debts to you are settled.']] },
  { items: [['You can\u2019t speak.', 'That was the deal with God. Call the night, ask for votes, explain the rules, and say nothing else: no hints, no arguing, no taking sides.'],
    ['You work through the game.', 'The temptations, threats, false warnings and stolen miracles do your talking.'],
    ['You can\u2019t cheat.', 'Nod truthfully to the detective, and tell the game what really happened.'],
    ['Empty threats:', 'the game sometimes sends a demand to someone who never took the deal. Nothing happens if they refuse. Don\u2019t give it away.'],
    ['False warnings:', 'some of the private messages between rounds are lies too. Your tablet tells you which.'],
    ['If someone reveals a deal:', 'let it be, unless it\u2019s the holder of a secret task. Then tap Gave the secret away.'],
    ['Made a mistake?', 'Tap Undo last step.']] }] };
// Read aloud before offering the deal, if the table needs it
const DEAL_SAY = '\u201cThe Devil will offer you all a deal. You have 15 seconds to take it. Take it, and you come back from the dead once. But you will owe him a task at this table, once or every round, and if you refuse it, you die. Only one person gets the deal. The first villager to tap comes first. If that person dies without paying, it passes to whoever tapped next. If no villager wants it, a mafia gets it for free. Nobody will be told who has it.\u201d';
// What to say at night. Each role is called even when it's gone.
const NIGHT = [
  ['mafia', '\u201cEveryone, close your eyes. Mafia, open yours and choose a victim. Mafia, close your eyes.\u201d'],
  ['doctor', '\u201cDoctor, open your eyes. Who will you protect? Close your eyes.\u201d'],
  ['worker', '\u201cSex worker, open your eyes. Who will you visit? Close your eyes.\u201d'],
  ['detective', '\u201cDetective, open your eyes. Who do you suspect?\u201d Nod for mafia, or shake your head. \u201cClose your eyes.\u201d']
];
