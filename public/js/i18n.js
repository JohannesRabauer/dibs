// All words of the game, in German and English.
export const TEXT = {
  de: {
    level: 'Level {n}', go: 'Level {n} starten', two: 'Zu zweit', chars: 'Figuren', ups: 'Verbessern', opts: 'Einstellungen', back: 'Zurück', resume: 'Weiter', again: 'Nochmal', next: 'Nächstes Level', menu: 'Menü', pause: 'Pause', sound: 'Ton', blood: 'Rote Spritzer', on: 'an', off: 'aus', lang: 'Sprache', full: 'Vollbild', more: 'Mehr Spiele', best: 'Rekord {n}',
    won: 'Boss besiegt!', lost: 'Umgehauen!', lostWhy: 'Bei {n} % der Strecke. Verbesserungen helfen.', lostBoss: 'Der Boss hatte noch {n}.', score: 'Punkte', top: 'Höchste Zahl', beaten: 'Umgerannt', coins: 'Münzen', newBest: 'Neuer Rekord', freed: 'Neue Figur zu haben: {x}',
    turnTouch: 'Tippe links oder rechts, um die Spur zu wechseln', turnKeys: 'Pfeiltasten oder A und D, um auszuweichen', hintFoe: 'Grüne Zahl: umrennen. Rote Zahl: ausweichen', hintBoss: 'Raus aus dem Rot! Danach schlägst du von selbst', angry: 'Der Boss wird wütend!', boss: 'Boss!',
    p1: 'Spieler 1', p2: 'Spieler 2', duelHelp: 'Beide laufen auf derselben Strecke. Jedes Tor wirkt nur für einen, wer mehr hat, schiebt stärker, und wer hinten liegt, bekommt aus Toren mehr. Wer nach dem Boss die höhere Zahl hat, gewinnt die Runde. Zwei Siege entscheiden.', duelKeys: 'Spieler 1: A und D. Spieler 2: Pfeiltasten.', duelTouch: 'Jeder tippt auf seine zwei Felder am unteren Rand.', duelGo: 'Los', round: 'Runde {n}', roundWon: '{x} gewinnt die Runde', matchWon: '{x} gewinnt!', nextRound: 'Nächste Runde', pick: 'Figur wechseln',
    buy: 'Kaufen', use: 'Nehmen', used: 'Dabei', from: 'Ab Level {n}', max: 'Voll', noGl: 'Dein Browser zeigt hier kein 3D (WebGL 2). Aktualisiere ihn oder schalte die Hardwarebeschleunigung ein.',
    ages: ['Steinzeit', 'Ägypten', 'Römerzeit', 'Mittelalter', 'Piratenzeit', 'Dampfzeit', 'Heute', 'Zukunft'],
    skills: ['Besiegte Gegner zählen doppelt', 'Münzen fliegen dir zu', 'Der Schild fängt einen Treffer ab', 'Treffer kosten nur die Hälfte', 'Deine Pistole schießt Gegner klein', 'Du rennst durch Mauern', 'Dein Blaster schießt im Dauerfeuer', 'Du schießt und schwebst über Löcher'],
    char: { guy: ['Guy', 'Der Klassiker'], runa: ['Runa', '20 % mehr Münzen'], grandpa: ['Opa', 'Startet mit 8 mehr'], gorilla: ['Gorilla', 'Steckt mehr weg'], bones: ['Knochen', 'Zieht Münzen an'], robot: ['Robo', 'Startet mit Schild'], gold: ['Goldjunge', '60 % mehr Münzen'] },
    up: { start: ['Startwert', '+3 am Start'], tough: ['Dickes Fell', 'Treffer kosten 4 % weniger'], hit: ['Schlagkraft', '5 % mehr gegen den Boss'], coins: ['Münzwert', '10 % mehr pro Münze'] },
    gate: { shield: 'Schild: Der nächste Treffer zählt nicht', magnet: 'Magnet: Münzen kommen zu dir', giant: 'Riese: Renn einfach alles um' },
  },
  en: {
    level: 'Level {n}', go: 'Start level {n}', two: 'Two players', chars: 'Characters', ups: 'Upgrades', opts: 'Settings', back: 'Back', resume: 'Resume', again: 'Try again', next: 'Next level', menu: 'Menu', pause: 'Paused', sound: 'Sound', blood: 'Red splashes', on: 'on', off: 'off', lang: 'Language', full: 'Full screen', more: 'More games', best: 'Best {n}',
    won: 'Boss beaten!', lost: 'Knocked out!', lostWhy: '{n}% of the way there. Upgrades help.', lostBoss: 'The boss had {n} left.', score: 'Score', top: 'Highest number', beaten: 'Knocked down', coins: 'Coins', newBest: 'New best', freed: 'New character available: {x}',
    turnTouch: 'Tap left or right to change lanes', turnKeys: 'Arrow keys or A and D to dodge', hintFoe: 'Green number: run them over. Red number: dodge', hintBoss: 'Get out of the red! Then you strike by yourself', angry: 'The boss is getting angry!', boss: 'Boss!',
    p1: 'Player 1', p2: 'Player 2', duelHelp: 'You both run on the same track. Each gate works for one of you only, whoever has more pushes harder, and whoever is behind gets more out of gates. The higher number after the boss wins the round. First to two wins.', duelKeys: 'Player 1: A and D. Player 2: arrow keys.', duelTouch: 'Each of you taps your own two fields at the bottom.', duelGo: 'Go', round: 'Round {n}', roundWon: '{x} wins the round', matchWon: '{x} wins!', nextRound: 'Next round', pick: 'Change character',
    buy: 'Buy', use: 'Pick', used: 'Picked', from: 'From level {n}', max: 'Full', noGl: 'Your browser cannot show 3D here (WebGL 2). Update it or switch hardware acceleration on.',
    ages: ['Stone Age', 'Egypt', 'Rome', 'Middle Ages', 'Pirate Age', 'Steam Age', 'Today', 'Future'],
    skills: ['Beaten rivals count double', 'Coins fly to you', 'The shield takes one hit', 'Hits cost only half', 'Your pistol shoots rivals down', 'You run through walls', 'Your blaster fires nonstop', 'You shoot and hover over holes'],
    char: { guy: ['Guy', 'The classic'], runa: ['Runa', '20% more coins'], grandpa: ['Grandpa', 'Starts with 8 more'], gorilla: ['Gorilla', 'Takes more'], bones: ['Bones', 'Attracts coins'], robot: ['Robo', 'Starts with a shield'], gold: ['Golden Guy', '60% more coins'] },
    up: { start: ['Head start', '+3 at the start'], tough: ['Thick skin', 'Hits cost 4% less'], hit: ['Punch', '5% more against the boss'], coins: ['Coin value', '10% more per coin'] },
    gate: { shield: 'Shield: the next hit does not count', magnet: 'Magnet: coins come to you', giant: 'Giant: just run everything over' },
  },
};
let lang = 'en';
export const setLang = (l) => { lang = l; }; export const getLang = () => lang;
export const t = (k, o = {}) => String(k.split('.').reduce((a, b) => a?.[b], TEXT[lang]) ?? k).replace(/\{(\w+)\}/g, (_, x) => o[x]);
export const num = (n) => Math.round(n).toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
