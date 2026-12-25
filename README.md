# Dibs

**▶ Play: https://johannesrabauer.github.io/dibs/**

What you leave behind, he takes. And then he uses it on you.

![A crew of hundreds on the flea market street, with the Dealer trotting behind](docs/screenshots/play.webp)

You start as one person with a bottle of champagne. You run up a street by yourself, corks fly by themselves, and everything comes rolling towards you: crates full of people, weapons, garden gnomes, wobbling office chairs. You swap lanes, and so you choose what you shoot open.

You can never open everything. Behind you trots **the Dealer** with his cart, and he picks up whatever gets past you. At the end of the street he turns round and fights you with exactly that: the people you ignored, the toaster you did not want, the gnomes you dodged. Beat him and it is all yours, and everyone from his cart brings two friends.

So every crate is two questions. Do I want it? And may he have it?

## What makes it tick

- **The cart is a bet.** What you leave makes the fight harder and the reward bigger. A gauge shows how the fight would look if he turned round now.
- **Six weapons that play differently**, not just stronger: toast goes through a whole lane, tennis balls bounce into the next one, the leaf blower buys time, the sprinkler hits all lanes but only close up, the vacuum pulls crates to you.
- **Who jams whom.** In a fight each weapon jams one other. Leave him the one yours jams.
- **Six pairs** of weapons do something new together, such as fireballs or a champagne shower.
- **Dibs!** One shout every few seconds opens a crate at once, if it is weak enough. Hit the moment and your voice comes back sooner. In a fight it stops him while he winds up.
- **Junk** is good for one thing: him. A wet mattress smothers his best weapon.
- **Eight streets with one rule each**: a tram that flattens a lane, gusts that move everything over, a power cut, a flea market where some things count double.
- **The last fight** is against your own crew from last time.
- **Twelve goals** that teach tricks and unlock starters, weapons, a street and harder nights.
- **Daily run**, the same for everyone. **Endless** after the ending.
- **Two players** on one device: the front crew chooses, the rest rolls on to the crew behind.

A won night takes about ten minutes. Every street is saved.

## Controls

| | Lane | Dibs! | |
|---|---|---|---|
| Mouse | move | click | |
| Keyboard | A D or ← → | Space, Enter, W or ↑ | Esc pauses, M mutes |
| Touch | drag | tap | |
| Two players, keyboard | A D and ← → | W and ↑ | |
| Two players, touch | drag on your half | tap on your half | |

| Menu | Two players | Phone |
|---|---|---|
| ![Menu](docs/screenshots/menu.webp) | ![Two crews on one street](docs/screenshots/two-players.webp) | ![On a phone](docs/screenshots/phone.webp) |

## Run and test

No build and no packages, just Node 22 or newer.

```
npm start      # http://localhost:4181/dibs/
npm test       # rules, texts, bots, about a minute
npm run sim    # what different plans are worth
```

`public/` is the whole game. The rules in `public/js/rules.js` know nothing of the page: the same seed and the same input always give the same night. `tools/bots.js` plays them with different plans, and the tests make sure that thinking about the Dealer beats every simple rule. `tools/browser.js` plays the real page in Chrome with real mouse, key and touch input. What was tried and changed is in [PLAYTEST.md](PLAYTEST.md).

The game asks no other server for anything and stores its progress only in your browser.

---

## Deutsch

**▶ Spielen: https://johannesrabauer.github.io/dibs/**

Was du liegen lässt, nimmt er mit. Und geht damit auf dich los.

Du fängst allein an, mit einer Flasche Sekt. Du läufst von selbst die Straße hinauf, die Korken fliegen von selbst, und alles rollt dir entgegen: Kisten voller Leute, Waffen, Gartenzwerge, wackelnde Bürostühle. Du wechselst die Spur und entscheidest damit, was du aufschießt.

Alles schaffst du nie. Hinter dir trabt **der Trödler** mit seinem Karren und sammelt ein, was an dir vorbeikommt. Am Ende der Straße dreht er sich um und kämpft mit genau diesen Sachen gegen dich. Schlägst du ihn, gehört alles dir, und jeder vom Karren bringt noch zwei Freunde mit.

Bei jeder Kiste stellen sich also zwei Fragen: Will ich sie? Und darf er sie haben?

- **Spur wechseln:** Maus bewegen, A und D oder ← →, am Handy mit dem Finger ziehen.
- **„Dibs!“ rufen:** Klick, Leertaste oder tippen. Hat eine Kiste einen goldenen Rahmen, geht sie sofort auf. Im Kampf stoppst du den Trödler damit, während er ausholt.
- **Zu zweit** an einem Gerät: Wer vorn läuft, wählt. Der Rest rollt weiter zur Truppe dahinter. Tasten: A, D und W gegen ←, → und ↑.
- Dazu gibt es eine Tagesrunde, schwerere Nächte, zwölf Ziele und nach dem Ende eine endlose Straße.

Eine gewonnene Nacht dauert etwa zehn Minuten. Gespeichert wird am Anfang jeder Straße, nur in deinem Browser. Starten mit `npm start`, testen mit `npm test`.
