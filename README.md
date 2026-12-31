# Messiah

A phone companion for in-person Mafia. God runs the game from a tablet, players join by QR code or room code, and the debates and eliminations happen in the room.

**Play:** https://batunii.github.io/messiah/

## How it works

- God assigns every role by hand: mafia, detective, doctor, sex worker, Messiah or villager.
- Everyone secretly votes on who the mafia are. Correct votes raise your confidence score and wrong ones lower it. Mafia also gain from kills. You can see every score except your own.
- Scores change only when God starts the next round.
- Players who die become ghosts. They can send anonymous whispers, true or false, and only some get through.

## The Messiah

The Messiah is on the town's side. Once a round, during the suspicion vote, they can perform one of two offered miracles. It lands when the vote closes, and each works once per game.

- **Resurrection:** a dead player returns. If they're from the town, a coin flip decides whether they come back free or as the mafia's pawn.
- **Vision:** everyone sees three names, and at least one is mafia.
- **Blood moon:** the table votes out two people this round.
- **Holy night:** next night, either nobody can die or nobody can be saved.
- **Séance:** every ghost whisper sent this round gets through.

A pawn keeps their own side but gets orders from the mafia. God tells the game whether each order was followed. Refuse and the pawn dies again; follow two and they're free.

## The deal with the devil

From round 2, the devil offers every phone a deal. The first person to accept takes it: they will come back to life once, but they owe a task. After a suspicion vote in that round or the next, the task appears on their phone. Half the time it is to defend the most suspected player. Otherwise it is something else from `TASKS` in `src/engine.js`, such as claiming to be the Messiah.

God reports whether they did it. If not, they die. If they did, they return once, a round after they next die. If the dealmaker is the most suspected and is told to defend someone, it is a real mafia, though they aren't told so.

## Trying it alone

**Practise alone** on the home screen starts a game with eight bots on one device, with no internet needed. You are God, and you can open any bot's phone and play it by hand. In a real room, **Add a bot player** fills empty seats, so two or three phones are enough to test connections.

## Data

There is no database. The game lives in God's browser tab: it survives a refresh and is erased when the tab closes. PeerJS's free service introduces the phones to the tablet, so everyone needs internet.

## Changing it

`index.html` is generated, so edit the files in `src/`. Scoring numbers are in `RULES` at the top of `src/engine.js`.

```
npm install
npm run build      # rebuild index.html
npm run simulate   # check how much scores reveal about the mafia
npm run screens    # save a picture of every screen to test/shots
npm test           # play full games across simulated phones
```
