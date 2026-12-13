// engine.js — the turn engine: walking the inked route, gear answering
// hazards, the commission completed, the pass thawing behind you, and
// death ending the run with its outcome named. No DOM in here; the
// renderer and the smoke test both drive this same code.

import { MAP_W, MAP_H, REGIONS, GEAR, HERO } from './config.js';
import { generateAtlas, regionAt, regionRect } from './atlas.js';
import { buildOptions, SPECIES } from './encounters.js';
import { Rng } from './rng.js';

const WALKABLE = new Set(['.', ',', ';', '*', '=', '-']);

export function createGame(seed) {
  const atlas = generateAtlas(seed);
  const tarnRect = regionRect(REGIONS[2]);
  // Photograph the tarn before the thaw, so the return screen can show
  // the chart as drawn beside the pass as it now is.
  const snapshotBefore = [];
  for (let y = tarnRect.y0; y <= tarnRect.y1; y++) {
    snapshotBefore.push(atlas.tiles[y].slice(tarnRect.x0, tarnRect.x1 + 1).join(''));
  }
  return {
    seed,
    atlas,
    tiles: atlas.tiles,
    rng: new Rng(seed * 40503 + 12345),
    x: atlas.start.x,
    y: atlas.start.y,
    hp: HERO.maxHp,
    maxHp: HERO.maxHp,
    salt: HERO.startSalt,
    gear: [],
    takenGear: new Set(),
    takenSalt: new Set(),
    clueKnown: false,
    turn: 0,
    stormIn: 110,
    stormLeft: 0,
    phase: 'title', // title | play | encounter | dead | won
    encounter: null,
    questDone: false,
    returning: false,
    cause: null,
    lastRegion: 1,
    iceSteps: 0,
    restStreak: 0,
    log: ['The mountain calls. Ink your route to the Ninth Bell — then draw it again coming home.'],
    stats: { encounters: 0, choices: {} },
    snapshotBefore,
    tarnRect,
  };
}

export const tileAt = (game, x, y) =>
  x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? '^' : game.tiles[y][x];
export const regionOf = (game, x = game.x, y = game.y) => regionAt(x, y);
export const hasGear = (game, id) => game.gear.includes(id);

export function creatureAt(game, x, y) {
  return game.atlas.creatures.find(
    (c) => c.x === x && c.y === y && game.turn >= c.yieldedUntil,
  ) || null;
}

export function passable(game, x, y) {
  const t = tileAt(game, x, y);
  if (WALKABLE.has(t)) return true;
  if (t === ':') return hasGear(game, 'kite'); // gorge air, kite only
  return false;
}

function log(game, line) {
  if (game.log[game.log.length - 1] === line) return;
  game.log.push(line);
  if (game.log.length > 6) game.log.shift();
}

function damage(game, amount, cause) {
  if (amount <= 0 || game.phase === 'dead') return;
  game.hp -= amount;
  game.cause = cause;
  if (game.hp <= 0) {
    game.hp = 0;
    game.phase = 'dead';
    game.encounter = null;
    log(game, cause);
  }
}

export function startRun(game) {
  if (game.phase === 'title') game.phase = 'play';
}

function advanceTurns(game, count) {
  for (let i = 0; i < count && game.phase !== 'dead'; i++) {
    game.turn++;
    if (game.stormLeft > 0) {
      game.stormLeft--;
      const exposed = regionOf(game).n >= 5 || tileAt(game, game.x, game.y) === '=';
      if (exposed && game.turn % 3 === 0) {
        damage(game, 1, 'The storm found her in the open, above the treeline.');
      }
      if (game.stormLeft === 0) {
        game.stormIn = 110;
        log(game, 'The storm breaks. The pass exhales.');
      }
    } else if (--game.stormIn <= 0) {
      game.stormLeft = 25;
      log(game, 'The storm arrives. High ground will cost blood now.');
    }
    wanderCreatures(game);
  }
}

function wanderCreatures(game) {
  for (const c of game.atlas.creatures) {
    if (game.turn < c.yieldedUntil) continue;
    if (!game.rng.chance(0.35)) continue;
    const [dx, dy] = game.rng.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    const nx = c.x + dx, ny = c.y + dy;
    if (nx === game.x && ny === game.y) continue;
    if (!WALKABLE.has(tileAt(game, nx, ny))) continue;
    if (creatureAt(game, nx, ny)) continue;
    if (regionAt(nx, ny).n !== regionAt(c.x, c.y).n) continue;
    c.x = nx; c.y = ny;
  }
}

function openEncounter(game, creature) {
  game.phase = 'encounter';
  game.encounter = { creature, options: buildOptions(game, creature) };
  game.stats.encounters++;
}

export function step(game, dx, dy) {
  if (game.phase !== 'play') return { moved: false };
  // Whiteout veering: without a compass, north is a rumour.
  if (regionOf(game).n === 5 && !hasGear(game, 'compass') && game.rng.chance(0.25)) {
    [dx, dy] = [dy, dx];
    log(game, 'The whiteout veers you sideways. A compass would end this.');
  }
  const nx = game.x + dx, ny = game.y + dy;
  const creature = creatureAt(game, nx, ny);
  if (creature) {
    openEncounter(game, creature);
    return { moved: false, encounter: true };
  }
  const t = tileAt(game, nx, ny);
  if (!passable(game, nx, ny)) {
    if (t === ':') log(game, 'Gorge air. Without a signal kite, only the plank bridge crosses.');
    else if (t === '~') log(game, 'Meltwater, fast and black. The ice road is gone; find the ford.');
    else if (t === 'T') log(game, 'A listening pine. It does not move for chart-runners.');
    else log(game, 'Rock. The route goes around, as routes do.');
    return { moved: false };
  }
  game.x = nx; game.y = ny;
  game.restStreak = 0;
  let cost = 1;
  if (t === ':') { cost = 2; log(game, 'The kite takes your weight over the gorge.'); }
  if (t === '-') { cost = 2; log(game, 'The ford: knee-deep, numbing, passable.'); }

  // The Frozen Tarn answers the ice axe, or the lack of one.
  if (t === '=' && regionOf(game).n === 3) {
    if (hasGear(game, 'axe')) {
      if (game.rng.chance(0.2)) log(game, 'Axe planted, step, axe planted. The tarn holds.');
    } else {
      game.iceSteps++;
      const sx = game.x + dx, sy = game.y + dy;
      if (passable(game, sx, sy) && !creatureAt(game, sx, sy)) {
        game.x = sx; game.y = sy;
        log(game, 'Bare boots on ice — you slide a stride beyond your intention.');
      }
      if (game.iceSteps % 2 === 0) {
        damage(game, 1, 'The Frozen Tarn took her warmth, one slide at a time.');
        log(game, 'The cold bites through your boots. (−1 HP; an ice axe prevents this)');
      }
    }
  }

  advanceTurns(game, cost);
  if (game.phase === 'dead') return { moved: true };
  arrive(game);
  return { moved: true };
}

function arrive(game) {
  const { atlas } = game;
  for (const id of Object.keys(atlas.gearSpots)) {
    const s = atlas.gearSpots[id];
    if (s.x === game.x && s.y === game.y && !game.takenGear.has(id)) {
      game.takenGear.add(id);
      game.gear.push(id);
      log(game, `Taken: the ${GEAR[id].name.toLowerCase()}. ${GEAR[id].gates}`);
    }
  }
  atlas.saltSpots.forEach((s, i) => {
    if (s.x === game.x && s.y === game.y && !game.takenSalt.has(i)) {
      game.takenSalt.add(i);
      game.salt++;
      log(game, 'A pouch of salt. On this pass, that is currency.');
    }
  });
  if (atlas.clue.x === game.x && atlas.clue.y === game.y && !game.clueKnown) {
    game.clueKnown = true;
    log(game, `The true clue: ${atlas.clue.text}`);
  }
  const region = regionOf(game);
  if (region.n !== game.lastRegion) {
    game.lastRegion = region.n;
    log(game, `Region ${region.n} of 9 — ${region.name}. ${region.blurb}`);
  }
  if (!game.questDone && atlas.target.x === game.x && atlas.target.y === game.y) {
    if (atlas.quest.id === 'beast') {
      openEncounter(game, { id: 99, species: 'beast', x: game.x, y: game.y, yieldedUntil: -1 });
    } else {
      completeQuest(game);
    }
    return;
  }
  if (game.questDone && atlas.home.x === game.x && atlas.home.y === game.y) {
    game.phase = 'won';
    log(game, 'Inkwell Hollow. The chart is drawn twice, and both drawings are true.');
  }
}

export function waitTurn(game, rest = false) {
  if (game.phase !== 'play') return;
  if (tileAt(game, game.x, game.y) === '=' && regionOf(game).n === 3 && !hasGear(game, 'axe')) {
    damage(game, 1, 'The Frozen Tarn took her warmth while she stood still.');
    log(game, 'Standing on bare ice, the cold climbs your legs. (−1 HP)');
  }
  if (rest) {
    game.restStreak++;
    if (game.restStreak % 2 === 0 && game.hp < game.maxHp) {
      game.hp++;
      log(game, 'You rest, mend, and watch the weather decide. (+1 HP)');
    }
  }
  advanceTurns(game, 1);
}

export function chooseOption(game, index) {
  if (game.phase !== 'encounter' || !game.encounter) return null;
  const { creature, options } = game.encounter;
  const option = options[index];
  if (!option || !option.available) return null;
  const sp = SPECIES[creature.species];
  game.stats.choices[option.id] = (game.stats.choices[option.id] || 0) + 1;
  game.salt -= option.cost.salt;
  if (option.heal && game.hp < game.maxHp) game.hp++;
  game.encounter = null;
  game.phase = 'play';
  if (option.cost.hp > 0) {
    damage(game, option.cost.hp,
      `${sp.plural[0].toUpperCase()}${sp.plural.slice(1)} finished what the pass started.`);
  }
  if (game.phase === 'dead') return option;
  advanceTurns(game, option.cost.turns);
  if (game.phase === 'dead') return option;

  if (option.passes) {
    // The creature yields: it steps off the route and stays yielded a
    // while, so the answer you chose visibly changes the map.
    creature.yieldedUntil = game.turn + 50;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1]]) {
      const nx = creature.x + dx, ny = creature.y + dy;
      if (WALKABLE.has(tileAt(game, nx, ny)) && !(nx === game.x && ny === game.y)
          && !creatureAt(game, nx, ny)) {
        creature.x = nx; creature.y = ny;
        break;
      }
    }
    const verb = {
      bell: 'led aside by the bell', salt: 'paid in salt',
      shove: 'forced past', wait: 'waited out',
    }[option.id];
    log(game, `${sp.plural} — ${verb}. The way is open.`);
    if (creature.species === 'beast') completeQuest(game);
  } else {
    log(game, `You slip away from ${sp.plural}. The pass stays barred.`);
  }
  return option;
}

// The commission is done — and the pass answers by changing. The tarn
// thaws, the ice road drowns, a ford opens at the south shore, wolves
// come down to the pines, and the chart in your satchel is wrong.
export function completeQuest(game) {
  if (game.questDone) return;
  game.questDone = true;
  game.returning = true;
  const { atlas } = game;
  for (const t of atlas.iceTiles) game.tiles[t.y][t.x] = '~';
  const fordY = game.tarnRect.y1 - 2;
  for (let x = atlas.tarnCenter.x - 2; x <= atlas.tarnCenter.x + 2; x++) {
    game.tiles[fordY][x] = '-';
  }
  for (let x = game.tarnRect.x0 + 1; x < atlas.tarnCenter.x - 2; x++) {
    if (!WALKABLE.has(game.tiles[fordY][x])) game.tiles[fordY][x] = '.';
  }
  for (let x = atlas.tarnCenter.x + 3; x < game.tarnRect.x1; x++) {
    if (!WALKABLE.has(game.tiles[fordY][x])) game.tiles[fordY][x] = '.';
  }
  // New tenants for the changed pass.
  const pine = atlas.centers[5];
  atlas.creatures.push(
    { id: 50, species: 'wolf', x: pine.x + 3, y: pine.y, yieldedUntil: -1 },
    { id: 51, species: 'wolf', x: pine.x - 3, y: pine.y + 1, yieldedUntil: -1 },
  );
  log(game, `${atlas.quest.done} Now draw the pass again — coming home.`);
  log(game, 'THE PASS HAS CHANGED: the tarn has thawed, the ice road is drowned, a ford runs at the south shore, and wolves hunt the pines.');
}

export const RETURN_CHANGES = [
  'Ice road drowned (~); ford (-) at south.',
  'Wolves in the pines — redraw the chart.',
];

// Breadth-first route over tiles the engine would let Sella enter.
// Creatures are treated as passable: meeting one is an encounter, not
// a wall. Used by the screenshot autopilot and the smoke test.
export function findPath(game, tx, ty) {
  const prev = new Map();
  const seen = new Set([`${game.x},${game.y}`]);
  const queue = [{ x: game.x, y: game.y }];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === tx && cur.y === ty) {
      const path = [];
      let node = cur;
      while (node && !(node.x === game.x && node.y === game.y)) {
        path.unshift(node);
        node = prev.get(`${node.x},${node.y}`);
      }
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      const k = `${nx},${ny}`;
      if (seen.has(k) || !passable(game, nx, ny)) continue;
      seen.add(k);
      prev.set(k, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

export function outcomeLine(game) {
  const q = game.atlas.quest;
  if (game.phase === 'won') return `${q.done} And Sella came home to Inkwell Hollow.`;
  if (game.questDone) return `${q.done} But the return journey ended her.`;
  return q.failed;
}
