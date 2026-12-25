# Dibs: brief

> **Out of date:** the game was changed into Run Guy, a 3D evolution runner. See README.md. This brief describes the earlier game, Dibs.

A crowd runner for the browser, for one or two players, in German and English.

## The reference

The user wants the game from those well-known mobile ads, made real: you are a small guy running up a road by himself. Enemies pour towards you from the top. You switch lanes and shoot at whatever is in your lane, and by choosing a lane you choose what to shoot: the crowd, a crate that gives you more people, or a crate that gives you a better weapon. Crates carry a number that every hit counts down. Keep exactly that instant appeal: numbers ticking down, crates bursting, a handful of people growing into a crowd, a pea-shooter growing into something absurd. No downloads, no fake choices. Do not copy names, art or layouts from any existing game.

## The twist: what you leave behind, he takes

Behind you trots **the Dealer**, a rag-and-bone man with a handcart. Everything you do not shoot open rolls past you, and he picks it up. He is always visible at the bottom of the road, and his cart, his helpers and his weapons visibly grow with what you left him. At the end of every street he overtakes you, turns round, and **you fight him with exactly the things you gave him**. Beat him and you take back everything on his cart.

So every crate is two decisions at once: do I want this, and do I want *him* to have it?
- There is never time to open everything. Two good things come side by side, or a good thing comes beside a dangerous crowd.
- Leaving something is not simply bad. What he carries becomes your loot, with a bonus, if you can beat him. Players who trust themselves feed him on purpose: more danger now, a bigger haul afterwards. That is the central gamble of the game.
- Some things are junk: a wet mattress, a yapping dog, a crate of hiccups. Open them by accident and you are stuck with them for the street. Leave them and he is. Making him pick up the junk that spoils his best weapon is what good players do.
- His weapons follow the same rules as yours, with a clear weakness each, so you can plan: leave him the one your own kit beats.
- The player must see all this without reading. A crate that passes you flies visibly onto his cart, and before the fight there is a short, funny parade of what he has, marked as coming from you.

This rule must be felt within the first minute: in the first short street he gets one thing you left, uses it on you, loses, and you get it back.

## World

Bulky-waste night (Sperrmüll) in a picture-book town. People have put their old things out on the street, everybody wants them, and some of the things have come alive and are stampeding down the road: garden gnomes, furious toasters, a wardrobe that swallows shots, vacuum cleaners, a herd of office chairs. Your weapons are found objects: champagne corks, a toaster firing toast, a tennis-ball machine, a leaf blower that pushes instead of hitting, a sprinkler. Slapstick, never gore: things fall apart into parts, people get dizzy and sit down. "Dibs" is what your crew shouts when a crate bursts. German title stays "Dibs", with a German tagline that explains it.

These are starting points. Improve on them if playing shows something better, but keep the twist.

## Decisions must be real

In the ads the choice is fake: one side is obviously better. Here it must not be.
- People and weapons need each other. More people means more shots but a wider crowd that is easier to hit. Different weapons suit different streets.
- Offer choices whose best answer depends on what you have, what he has, and what is coming next. Show the next stretch of road early enough to plan.
- Weapons should change *how* you play (pushing, bouncing between lanes, piercing, short range but huge), not only do more damage. Combinations should produce surprises.
- Special people (a few, each with one clear trick) are worth more than plus ten.
- Bots must prove it: always opening the biggest crate, always taking people, always taking weapons, opening everything, and leaving everything must each lose clearly to a player who thinks about the Dealer. Balance until that is true.

## Progression

**Within a run.** A run is a night of about six streets, roughly 8 to 12 minutes for someone who wins, with a different rule per street, a Dealer fight at the end of each, and a proper ending. Then an endless mode for whoever wants more. A beginner should reach the second Dealer fight on the first try or soon after. Numbers may grow absurdly large, but the player should always understand why. Save at each street, so a closed tab costs nothing.

**The last fight is you.** He also kept what you had when your last run ended. In the last street he brings out your own previous crew: same people, same weapons, same combination. Beating your old self is the measure of progress. A sensible stand-in is needed for the first run, and make sure losing badly on purpose does not become the best plan.

**Across runs.** Unlocks change play: new things that turn up on the street, new starters who begin differently, new streets. Goals teach the tricks of the Dealer. Harder nights for experts, one rule at a time. A daily run that is the same for everyone. No grind, no permanent plus five percent, no currency for its own sake, no waiting.

## Two players: you take, I get the rest

Two crews on one road on one device. The one in front chooses first, and what they leave rolls on to the one behind. After every stretch they swap places. At the end the two crews fight with what they collected. The rule from the main game, now between two people: take the best thing, or avoid giving the other one what they need. Best of three. Also try a version together against the Dealer, and keep it only if it is fun.

## Built for the browser first

This is where the game differs from its sisters: **desktop is the main platform**, phones must be fully playable.
- Use the wide screen: the road in the middle in slight perspective with a long view ahead, the town alive on both sides, your crew's kit on one side and the Dealer's cart on the other, so both are always in view. It must look like a proper browser game at 1440x900 and 1920x1080 and still hold up on ultrawide, not like a phone screen with bars at the sides.
- Mouse and keyboard are equally good. Moving the mouse chooses the lane, or A/D and the arrows. Shooting is automatic. Give the player one more active decision with a click or Space, something with skill in it, for example shouting "Dibs!" to make the whole crew throw at once. Try variants and keep the one that is most fun. Full keyboard control of menus and choices, and Esc pauses.
- On phones portrait is the natural shape: drag to change lanes, tap for the second action, the side panels shrink to a strip.
- 60 frames a second on an ordinary laptop with several hundred figures and shots on screen: draw figures once and reuse them, and measure it. Fall back gracefully on weak phones.

## Main risks

- **It turns into watching numbers.** If a player can look away for five seconds without harm, add a decision there.
- **Unreadable crowds.** At 200 figures it must still be clear at a glance what threatens you, which crate is which, and how strong each side is. Symbols and shapes, never colour alone.
- **Snowballing.** One early mistake must not decide the run silently, and one early success must not make the rest boring. The Dealer is the natural balance: beating him with a weak crew brings a lot back.
- **Unfair deaths.** Every stretch must be survivable for a sensible player, whatever they carry. Prove it with tests over many seeds.

## Requirements for every game in this series

**Languages.** German and English, complete: every menu, hint, result, button, aria-label, page title and copied result text. Pick the language from `navigator.language` (German for `de*`, otherwise English), with a visible DE/EN switch that is remembered. Keep all strings in one file with the same keys for both languages, and test that the keys match. German uses informal "du", real umlauts and natural phrasing, not word-for-word translation. German text is longer: check it fits on a phone.

**Devices.** Desktop browser first, phone fully playable. Touch, mouse and keyboard all work. Test 1440x900, 1920x1080, 1280x720 and 2560x1080, then 390x844 and 360x640 portrait and 844x390 landscape. No sideways scrolling, no page scroll or zoom while playing, touch targets at least 44 px, respect safe areas.

**Two players.** On one shared device, no server and no accounts. It must work both with two people touching one phone or tablet and with one keyboard on desktop. Single player stays the main mode.

**Feel.** Rules clear within 10 seconds of playing, taught inside the first run rather than by a wall of text. Instant restart. When you lose, it is clear why. Hard to master: skill must beat luck. Best scores kept in localStorage, and the game still runs when storage is blocked.

**Tech.** Plain HTML, CSS and JavaScript modules, no build step and no runtime dependencies, no requests to other servers (no web fonts, no CDN, no tracking). Graphics drawn in code, sound synthesised with WebAudio, with a mute button. Rules live in their own module without DOM access, use a seeded random generator and a fixed time step, so play is identical at 60 and 144 Hz. Runs from any static server, including from a subfolder.

**Look.** The game belongs to a series of ten sister games and shares their frame: follow `STYLE.md`. `public/series.css` and `public/js/series.js` are the shared kit, already in place and identical in every repository: use them, never edit them. The sister games are cloned next to this folder (`../swapfall`, `../time-loan`, `../matador` and so on) and are worth reading for how they use the kit. Read only, do not change them. `openMoreGames('dibs', lang)` lists the ten others; this game is not in their list yet, and that is intended.

**Accessibility.** Respect `prefers-reduced-motion`, no harsh flashing, never rely on colour alone.

**Tests.** `node --test` for the rules and the translations. Also write simple bots of different skill, and use them to tune: a stronger bot clearly outscores a weaker one, and no bot gets far with a dull fixed strategy. Keep the whole test run under about a minute.

## Publishing

The user asked for each game to be published on GitHub Pages by GitHub Actions. Pages is already enabled for this repository, and `.github/workflows/pages.yml` is in place: on a push to `main` it runs `npm test`, and only if that passes it publishes the folder `public/`.
- Everything the browser needs lives in `public/`, with `public/index.html` as the start page. Nothing else gets published, and the site is open to anyone with the link, so keep notes, bots and tests outside it.
- Tests live in `tests/`, and `package.json` has a `test` script running `node --test`.
- The game is served from the subfolder `/dibs/`, so all paths are relative.
- The first push that contains `public/` starts the pipeline, so push only once the game is playable.
- Address: https://johannesrabauer.github.io/dibs/

## Fun comes first

The user cares most about gameplay: is it really fun, is the progression right, can you play it through, do look and feel hold up? Working and tested is not enough.

**Play it yourself.** Bots prove balance, not fun. Play many full runs in a real browser with real input, in every mode, and write down where it is dull, confusing, unfair or sluggish. Play first as someone who has never seen it, then as someone who wants the record. Fix the worst thing, play again, and repeat until a round turns up nothing serious.

**Progression within a run.** A small success in the first 10 seconds. After that something new roughly every 20 to 40 seconds (a new kind of creature, object, rule or place), each introduced safely before it gets dangerous. Tension rises in waves with short breathers, not in a straight line.

**Progression across runs.** A reason to come back on run 5 and on run 50: goals that teach better play, things to unlock that change how you play and not just colours, a daily challenge that is the same for everyone. No guilt mechanics, no waiting timers, no grind.

**Feel.** Every input answers at once in picture and sound. Big moments get a short freeze, a bit of shake and a rising sound; small ones stay small. Restart takes under a second. The end screen shows what you nearly had.

**Add cool things.** Once the core is fun, add two to four features that deepen the twist. Leave out anything that is only more content.

Record what you found and changed in a short `PLAYTEST.md`.

## Done means

- Playable start to finish in one-player and two-player mode, in both languages, checked in a real browser at the sizes above with no console errors
- Tests pass
- You played it through yourself in every mode, and the last round of play turned up nothing serious
- `README.md` in English with a German section: what it is, how to play, controls, how to run and test it, with screenshots of real play in `docs/screenshots` (one desktop picture large, then menu, two players and phone)
- The pipeline has run green and the published page loads and plays
- Committed in sensible steps and pushed to `main` of this repository

Not included unless the user asks: making the repository public (it stays private), a licence, accounts, online play, ads.

Local test server: use port 4181, bound to 127.0.0.1.
