// config.js — the atlas plate's fixed facts: nine regions, four pieces of
// gear, three possible commissions, and the ink-and-parchment palette.
// Everything that varies by seed lives in atlas.js; nothing here does.

export const MAP_W = 75;
export const MAP_H = 39;
export const REGION_W = 25;
export const REGION_H = 13;

// The nine regions snake across a 3x3 atlas sheet: bottom row west to east,
// middle row back west, top row east again to the Ninth Bell. `col`/`row`
// are sheet coordinates (row 0 is the top of the sheet).
export const REGIONS = [
  { n: 1, col: 0, row: 2, name: 'Inkwell Hollow', biome: 'meadow',
    blurb: 'Where every chart of the pass begins, and most end.' },
  { n: 2, col: 1, row: 2, name: 'Goat-Toll Switchbacks', biome: 'scree',
    blurb: 'The herd collects its toll in salt, patience, or blood.' },
  { n: 3, col: 2, row: 2, name: 'The Frozen Tarn', biome: 'ice',
    blurb: 'A lake that holds your weight only while it stays cold.' },
  { n: 4, col: 2, row: 1, name: 'Windknot Gorge', biome: 'gorge',
    blurb: 'One plank bridge, and a wind that ties itself in knots.' },
  { n: 5, col: 1, row: 1, name: 'Whiteout Flats', biome: 'whiteout',
    blurb: 'No horizon, no shadow. Only north, if you brought it.' },
  { n: 6, col: 0, row: 1, name: 'The Listening Pines', biome: 'pines',
    blurb: 'Marmots here steal anything that smells of salt.' },
  { n: 7, col: 0, row: 0, name: 'Bellweather Steps', biome: 'steps',
    blurb: 'Stone stairs cut by someone who expected to return.' },
  { n: 8, col: 1, row: 0, name: 'Cairn of Small Hours', biome: 'cairn',
    blurb: 'A cairn for every hour the pass kept somebody.' },
  { n: 9, col: 2, row: 0, name: 'The Ninth Bell', biome: 'summit',
    blurb: 'The last bell on the pass. It rings for whoever arrives.' },
];

// Gear is the game's argument: each piece gates one danger and rewrites
// the best answer to an ordinary encounter. `region` is where it waits,
// always before the hazard it answers.
export const GEAR = {
  bell: {
    id: 'bell', glyph: 'b', name: 'Goat-Bell', region: 1,
    gates: 'Leads toll-goats aside for free; foxes keep their distance.',
  },
  axe: {
    id: 'axe', glyph: 'a', name: 'Ice Axe', region: 2,
    gates: 'Safe footing on the Frozen Tarn; shoving past beasts costs 1 HP, not 5.',
  },
  kite: {
    id: 'kite', glyph: 'k', name: 'Signal Kite', region: 3,
    gates: 'Cross Windknot Gorge anywhere — the kite takes your weight.',
  },
  compass: {
    id: 'compass', glyph: 'c', name: 'Brass Compass', region: 4,
    gates: 'True north in the Whiteout Flats: full sight, no veering.',
  },
};
export const GEAR_ORDER = ['bell', 'axe', 'kite', 'compass'];

// One commission per seed. The clue in Inkwell Hollow always tells the
// truth about which one, where it waits, and what to carry.
export const QUESTS = [
  {
    id: 'relic', glyph: '&', verb: 'Recover',
    target: 'the Brass Meridian',
    title: 'Recover the Brass Meridian',
    done: 'The Brass Meridian is in your satchel.',
    failed: 'The Brass Meridian still waits in the cold.',
  },
  {
    id: 'curse', glyph: 'O', verb: 'Break',
    target: 'the Whiteout Curse',
    title: 'Break the Whiteout Curse',
    done: 'The curse-stone is split; the flats can see again.',
    failed: 'The Whiteout Curse still blinds the flats.',
  },
  {
    id: 'beast', glyph: 'B', verb: 'Drive out',
    target: 'the Toll-Beast',
    title: 'Drive out the Toll-Beast',
    done: 'The Toll-Beast has fled the high pass.',
    failed: 'The Toll-Beast still collects its toll.',
  },
];

export const HERO = {
  name: 'Sella',
  role: 'chart-runner of the Ninth Bell pass',
  maxHp: 24,
  startSalt: 1,
};

// Printed-atlas palette: parchment, iron-gall ink, one red for the route,
// one teal for Sella, one gold for the commission. Nothing else shouts.
export const INK = {
  paper: '#f2e7cf',
  paperDeep: '#e7d8b4',
  panel: '#f8f1de',
  ink: '#26313b',
  inkSoft: '#5a6570',
  rule: '#8a7a55',
  route: '#b3392e',
  hero: '#0f766e',
  gold: '#9a6b12',
  goldBright: '#c9920e',
  danger: '#a12622',
  good: '#2e6b34',
  ice: '#7fa8b8',
  water: '#2f6f8f',
  fog: '#e9e4d8',
};

export const TILE_LEGEND = [
  ['@', 'Sella, chart-runner'],
  ['.', 'the inked route'],
  ['# ^', 'rock and peak'],
  ['T', 'listening pine'],
  ['=', 'ice / plank bridge'],
  [':', 'gorge air (kite only)'],
  ['~ -', 'meltwater / ford'],
  ['!', 'the true clue'],
  ['b a k c', 'bell · axe · kite · compass'],
  ['g f m w', 'goat · fox · marmot · wolf'],
];
