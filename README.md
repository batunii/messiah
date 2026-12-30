# Messiah

A phone companion for in-person Mafia. God runs the game from a tablet, players join by QR code or room code, and the debates and eliminations happen in the room.

**Play:** https://batunii.github.io/messiah/

## How it works

- God assigns every role by hand: mafia, detective, doctor, sex worker or villager.
- Everyone secretly votes on who the mafia are. Correct votes raise your confidence score and wrong ones lower it. Mafia also gain from kills. You can see every score except your own.
- Scores change only when God starts the next round.
- Players who die become ghosts. They can send anonymous whispers, true or false, and only some get through.

## Data

There is no database. The game lives in God's browser tab: it survives a refresh and is erased when the tab closes. PeerJS's free service introduces the phones to the tablet, so everyone needs internet.

## Changing it

`index.html` is generated, so edit the files in `src/`. Scoring numbers are in `RULES` at the top of `src/engine.js`.

```
npm install
npm run build      # rebuild index.html
npm run simulate   # check how much scores reveal about the mafia
npm test           # play a full game across simulated phones
```
