# Run Guy

A 3D runner for phone and browser. You start in the Stone Age, and every gate you choose makes you older or younger: caveman, Egyptian, Roman, knight, pirate, steam engineer, today, future. No engine, no build, no downloads: plain JavaScript and WebGL 2.

![A level on a wide screen](docs/screenshots/run.webp)

<img src="docs/screenshots/phone.webp" width="200" alt="Running on a phone"> <img src="docs/screenshots/boss.webp" width="200" alt="Boss fight on a phone">

- **Your number is everything.** Gates raise or lower it. Rivals with a lower number fall over, higher ones hit you.
- **Eight ages, eight abilities.** The Roman shield takes a hit, the steam engineer runs through walls, the pirate, today and the future shoot rivals down.
- **A boss ends every level.** Leave the red area, then you strike by yourself. After four rounds he gets angry. Every third one is a mammoth or a dinosaur.
- **Endless levels** built at random, longer, faster and harder each time: about a minute for the first, over two for level 20. Later ones bring rolling boulders, spikes that come and go, and crowned captains. Coins buy upgrades and seven characters.
- **Two players** on one device: same track, one gate for one player, shoulder to shoulder. Best of three.

Controls: tap the left or right half of the screen to move one lane, hold to keep going, or use the arrow keys or A and D. Two players: A and D against the arrow keys, or two fields each on a phone.

![Two players side by side](docs/screenshots/two-players.webp)

```
npm start       # http://localhost:4181/dibs/
npm test
npm run sim     # how often each way of playing wins
```

`public/js/rules.js` is the whole game without a picture, `gl.js` the 3D engine, `figures.js` the characters, `scene.js` the camera and effects, `main.js` the screens.

## Deutsch

Ein 3D-Laufspiel für Handy und Browser. Du startest in der Steinzeit, und jedes Tor macht dich weiter oder wirft dich zurück, bis in die Zukunft. Wer eine kleinere Zahl hat als du, fällt um. Wer eine größere hat, trifft dich. Am Ende jedes Levels wartet ein Boss: raus aus der roten Fläche, dann schlägst du von selbst.

Steuerung: links oder rechts tippen wechselt eine Spur, halten läuft weiter, am Rechner Pfeiltasten oder A und D. Zu zweit lauft ihr auf derselben Strecke: A und D gegen die Pfeiltasten, am Handy hat jeder zwei Felder.
