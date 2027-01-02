# Messiah

A phone companion for in-person Mafia. The Devil runs the game from a tablet, players join by QR code or room code, and the debates and eliminations happen in the room.

**Play:** https://batunii.github.io/messiah/

## How it works

- The Devil assigns every role by hand: mafia, detective, doctor, sex worker, Messiah or villager.
- Everyone secretly votes on who the mafia are. Correct votes raise your confidence score and wrong ones lower it. Mafia also gain from kills. You can see every score except your own.
- Scores change only when the Devil starts the next round.
- Players who die become ghosts. They can send anonymous whispers, true or false, and only some get through.

## The Messiah

The Messiah is on the town's side. Once a round, during the suspicion vote, they can perform one of two offered miracles, and once per game they can also raise the dead in the same round. It lands when the vote closes, and each works once per game.

- **Resurrection:** a dead player returns. If they're from the town, a coin flip decides whether they come back free or as the mafia's pawn.
- **Vision:** everyone sees three names, and at least one is mafia. Only in games dealt with 8 or more players and 2 or more mafia.
- **Blood moon:** the table votes out two people this round.
- **Holy night:** next night, either nobody can die or nobody can be saved.
- **Séance:** every ghost whisper sent this round gets through.

A pawn keeps their own side but gets orders from the mafia. The Devil tells the game whether each order was followed. Refuse and the pawn dies again; after two rounds they're free. The mafia can only order them to accuse, defend or vote out someone, once a round.

**If the Messiah dies without an heir from the town,** the Devil steals the miracles that are left and picks one each round. They look the same to the table but always do harm: Resurrection always makes a pawn and never raises the Messiah, Vision names three innocents, Holy night means nobody can be saved, and Séance adds a lie in each ghost's voice. Blood moon is unchanged, but the Devil picks the moment.

**Son of God:** once per game, instead of a miracle, the Messiah can name an heir. Nothing changes and nobody is told until the Messiah dies. Then an heir from the town keeps their role and gains the miracles. If the heir is mafia or already dead, the Devil gets them.

## The detective

The detective has a private case file: 3 names with up to 7 players, 4 with 8 to 11, and 5 with 12 or more. At least one is mafia. A new file opens when that stops being true or too few of them are left alive. While at least 4 names are left, a Vision crosses off an innocent one. A Vision from the Devil crosses off a mafia, and looks the same. Their suspicion vote also counts twice, which only the Devil and the detective know.

## The Devil

Whoever holds the tablet plays the Devil. He has bet God that humans will destroy each other. He sees every secret, but the bet doesn't let him speak or act directly: beyond calling the night and asking for votes, he stays silent and works through the game's temptations, threats and lies. He must be truthful with the detective at night and when he reports to the game. His warnings are sometimes true and sometimes lies, but whatever a miracle reveals is always true.

Once per game, at the start of round 2 or 3, he can offer every phone a deal for 15 seconds: come back to life once. He picks the moment, before that round's suspicion vote, and the rulebook has a short explanation he can read out first.

- **The first townsperson to tap** gets it and owes a task, which appears after a suspicion vote in that round or the next. The Devil writes the task himself, or picks an idea from a list, and reports whether they did it. It can be a one-off, or a secret task they repeat every round and may never explain. Someone keeping up a repeated task comes back if they're killed. If not, they die.
- **If no townsperson taps in time,** the first mafia who tapped gets it, or a random one if none did. They owe no task.
- **The Messiah** can tap, but is privately told it isn't for them.

A mafia who taps sees the same screen as a townsperson. Up to three townspeople are remembered, in the order they tapped. If the holder dies without doing the task, the deal and the debt pass to the next one. When none is left, a mafia gets it for free.

Someone who returns through the deal comes back when the suspicion vote closes, and every screen calls it a Resurrection. Because the Messiah can perform Resurrection on top of another miracle, seeing both in one round proves nothing. A game can have up to two Resurrections, one from the Messiah (or the Devil, if he stole it) and one from the deal.

Taps stay hidden until the time is up. Otherwise the timing would give away which side has the deal, and so the side of anyone who comes back.

Phones only ever say that the deal is taken. The Devil also sends one empty threat that looks exactly like a real task. Task ideas and threats are in `TASKS` and `BLUFFS` in `src/engine.js`.

## Trying it alone

**Practise alone** on the home screen starts a game with eight bots on one device, with no internet needed. You are the Devil, and you can open any bot's phone and play it by hand. In a real room, **Add a bot player** fills empty seats, so two or three phones are enough to test connections.

## Data

There is no database. The game lives in the Devil's browser tab: it survives a refresh and is erased when the tab closes. PeerJS's free service introduces the phones to the tablet, so everyone needs internet.

## Changing it

The rules live in `src/rules.js`. The in-game Rules page and `rulebook.pdf` are both made from it, so run `npm run pdf` after changing them.

`index.html` is generated, so edit the files in `src/`. Scoring numbers are in `RULES` at the top of `src/engine.js`.

```
npm install
npm run build      # rebuild index.html
npm run simulate   # check how much scores reveal about the mafia
npm run screens    # save a picture of every screen to test/shots
npm test           # play full games across simulated phones
```
