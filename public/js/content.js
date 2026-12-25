// Everything that can turn up on the road. Numbers only, no drawing and no texts.

/** pow: damage per person and second. beats: the weapon this one jams in a fight. */
export const WEAPONS = {
  cork: { pow: 2, rate: 7, speed: 36, range: 32, beats: 'vac' },
  toast: { pow: 1.75, rate: 1.8, speed: 27, range: 32, pierce: 5, beats: 'cork' },
  tennis: { pow: 1.45, rate: 3.2, speed: 31, range: 32, bounce: 2, beats: 'blow' },
  blow: { pow: 1.05, rate: 5, range: 23, area: 'lane', beats: 'spray' },
  spray: { pow: 3.1, rate: 5, range: 12.5, area: 'all', beats: 'toast' },
  vac: { pow: 1.55, rate: 6, speed: 34, range: 26, beats: 'tennis' },
  // Found later. Outside the ring: they jam nothing and nothing jams them.
  party: { pow: 2.3, rate: 0.55, speed: 22, range: 32, blast: 5.5, beats: null },
  umbrella: { pow: 1.3, rate: 7, speed: 36, range: 28, shield: 1, beats: null },
};
export const RING = ['cork', 'vac', 'tennis', 'blow', 'spray', 'toast'];
export const beatenBy = (id) => RING.find((w) => WEAPONS[w].beats === id) || null;
export const LEVEL = 1.32;

/** Two weapons that do something new together. */
export const COMBOS = {
  storm: ['blow', 'spray'],      // water reaches twice as far
  fireball: ['toast', 'tennis'], // balls go through and still bounce
  skewer: ['toast', 'vac'],      // toast gets stronger with everything it goes through
  shower: ['cork', 'spray'],     // every cork splashes the lanes beside it
  pingpong: ['cork', 'tennis'],  // corks bounce as well
  revolving: ['blow', 'vac'],    // crates come, creatures go
};
export const comboOf = (weapons) => Object.keys(COMBOS).filter((c) => COMBOS[c].every((w) => weapons.some((x) => x.id === w)));

export const SPECIALS = ['granny', 'kid', 'smith', 'porter', 'thief', 'twins'];
export const JUNK = ['mattress', 'dog', 'hiccup'];

/** hp and bite are shares of one member; speed is added to the rolling road. */
export const FOES = {
  gnome: { r: 0.13, speed: 1.6, home: 0.12 },
  chair: { r: 0.2, speed: 4.2, swerve: 1 },
  toaster: { r: 0.17, speed: 1, boom: 1, home: 0.1 },
  wardrobe: { r: 0.42, speed: -1.2, big: 1 },
  raccoon: { r: 0.18, speed: 0, tow: 1 },
};

export const STREETS = {
  garden: { foes: ['gnome'], speed: 5.8 },
  tram: { foes: ['gnome', 'chair'], speed: 6.4 },
  works: { foes: ['gnome', 'wardrobe'], speed: 6.2 },
  market: { foes: ['gnome', 'raccoon'], speed: 6.4 },
  dark: { foes: ['toaster', 'gnome'], speed: 6 },
  wind: { foes: ['chair', 'toaster'], speed: 6.2 },
  hill: { foes: ['chair', 'wardrobe'], speed: 7.6 },
  home: { foes: ['gnome', 'chair', 'toaster', 'wardrobe', 'raccoon'], speed: 6.6 },
};
export const START_POOL = ['tram', 'works', 'market', 'dark', 'wind'];
export const LAST = 6;

/** What a normal crew looks like at the start of street 1 to 6: people and damage per person. */
export const PEOPLE = [5, 45, 190, 750, 3000, 12000];
export const MIGHT = [2, 2.8, 4.4, 6.6, 9.5, 13];
/** The Dealer's own helpers, as a share of a normal crew at the start of that street. */
export const HELPERS = [0.3, 0.32, 0.42, 0.5, 0.58, 0.64];

export const STARTERS = {
  cork: { weapon: 'cork', people: 1 },
  granny: { weapon: 'cork', people: 1, special: 'granny' },
  kid: { weapon: 'tennis', people: 1, special: 'kid' },
  porter: { weapon: 'blow', people: 1, special: 'porter' },
  gardener: { weapon: 'spray', people: 3 },
  magpie: { weapon: 'vac', people: 1, special: 'thief' },
};
export const NIGHTS = 5; // harder nights, one more rule each
/** Where the words for the odds change: easy, even, risky, mad. */
export const ZONES = [0.45, 0.75, 1.1];
