// smoke.mjs — headless proof the expedition works: run with
//   node test/smoke.mjs
// Drives the real engine (no DOM) across many seeds and checks the
// brief's promises: nine connected regions, one true-clued commission
// per seed, gear gating danger, gear-priced encounter answers, a pass
// that changes on the way back, and death ending the run.

import { createGame, startRun, step, waitTurn, chooseOption, findPath, passable } from '../game/src/engine.js';
import { buildOptions } from '../game/src/encounters.js';
import { stageShot, playExpedition, walkTo } from '../game/src/shots.js';
import { intentForKey } from '../game/src/input.js';
import { GEAR } from '../game/src/config.js';

let passed = 0, failed = 0;
function check(name, ok, extra = '') {
  if (ok) { passed++; console.log(`  ok  ${name}`); }
  else { failed++; console.log(`FAIL  ${name} ${extra}`); }
}

const SEEDS = [1, 2, 3, 5, 7, 11, 13, 21, 42, 99];

console.log('— atlas: nine regions, connected, deterministic —');
for (const seed of SEEDS) {
  const a = createGame(seed);
  const b = createGame(seed);
  const sameTiles = JSON.stringify(a.tiles) === JSON.stringify(b.tiles);
  startRun(a);
  const toTarget = findPath(a, a.atlas.target.x, a.atlas.target.y);
  const gearReachable = Object.values(a.atlas.gearSpots)
    .every((s) => findPath(a, s.x, s.y));
  check(`seed ${seed}: deterministic, target + all gear reachable`,
    sameTiles && !!toTarget && gearReachable,
    `same=${sameTiles} target=${!!toTarget} gear=${gearReachable}`);
  check(`seed ${seed}: clue tells the truth`,
    a.atlas.clue.text.includes(a.atlas.targetRegion.name) &&
    a.atlas.clue.text.includes(GEAR[a.atlas.keyGear].name.toLowerCase()));
}

console.log('— gear gates danger —');
{
  const g = createGame(7);
  startRun(g);
  // Gorge air refuses bare feet and accepts the kite.
  const gorgeTile = { x: g.atlas.bridge.x + 4, y: g.atlas.bridge.y };
  check('gorge air impassable without kite', !passable(g, gorgeTile.x, gorgeTile.y));
  g.gear.push('kite');
  check('gorge air passable with kite', passable(g, gorgeTile.x, gorgeTile.y));
}
{
  // Ice without an axe slides and bites; with an axe it does neither.
  const bare = createGame(7);
  startRun(bare);
  bare.gear.push('bell');
  walkTo(bare, bare.atlas.tarnCenter.x - 4, bare.atlas.tarnCenter.y);
  const hpBefore = bare.hp;
  walkTo(bare, bare.atlas.tarnCenter.x + 4, bare.atlas.tarnCenter.y);
  check('crossing the tarn bare-booted costs HP or turns', bare.hp < hpBefore || bare.phase === 'dead',
    `hp ${hpBefore} -> ${bare.hp}`);
  const axed = createGame(7);
  startRun(axed);
  axed.gear.push('bell', 'axe');
  walkTo(axed, axed.atlas.tarnCenter.x - 4, axed.atlas.tarnCenter.y);
  const hpAxed = axed.hp;
  walkTo(axed, axed.atlas.tarnCenter.x + 4, axed.atlas.tarnCenter.y);
  check('crossing the tarn with the axe costs no HP', axed.hp === hpAxed,
    `hp ${hpAxed} -> ${axed.hp}`);
}

console.log('— ordinary encounters are priced by gear —');
{
  const goat = { id: 1, species: 'goat', x: 0, y: 0, yieldedUntil: -1 };
  const base = { hp: 24, maxHp: 24, salt: 2, stormIn: 90, gear: [] };
  const noGear = buildOptions({ ...base }, goat);
  const withBell = buildOptions({ ...base, gear: ['bell'] }, goat);
  const withAxe = buildOptions({ ...base, gear: ['axe'], salt: 0 }, goat);
  const hurtNoSalt = buildOptions({ ...base, hp: 4, salt: 0 }, goat);
  const bestOf = (opts) => opts.find((o) => o.best)?.id;
  check('five answers, exactly one tagged best',
    noGear.length === 5 && noGear.filter((o) => o.best).length === 1);
  check('with the bell, ringing it is best', bestOf(withBell) === 'bell');
  check('without gear, salt beats bare-handed force', bestOf(noGear) === 'salt');
  check('axe and no salt: forcing past becomes best', bestOf(withAxe) === 'shove');
  check('hurt and saltless: waiting beats bleeding', bestOf(hurtNoSalt) === 'wait');
  check('shove price drops 5 HP -> 1 HP with the axe',
    noGear.find((o) => o.id === 'shove').cost.hp === 5 &&
    withAxe.find((o) => o.id === 'shove').cost.hp === 1);
}

console.log('— the full expedition, and the changed return —');
for (const seed of SEEDS) {
  const g = createGame(seed);
  const home = playExpedition(g);
  check(`seed ${seed}: commission done and Sella came home (${g.atlas.quest.id}, ${g.turn} turns, HP ${g.hp})`,
    home && g.phase === 'won' && g.questDone,
    `phase=${g.phase} questDone=${g.questDone} hp=${g.hp}`);
  const iceLeft = g.atlas.iceTiles.some((t) => g.tiles[t.y][t.x] === '=');
  const fordY = g.tarnRect.y1 - 2;
  const fordOpen = g.tiles[fordY][g.atlas.tarnCenter.x] === '-';
  const wolves = g.atlas.creatures.filter((c) => c.species === 'wolf').length;
  check(`seed ${seed}: pass changed — ice drowned, ford open, wolves down`,
    !iceLeft && fordOpen && wolves === 2);
}

console.log('— death ends the run, outcome named —');
{
  const g = stageShot('end', 7);
  check('end shot reaches death by storm in the whiteout, after several encounters',
    g.phase === 'dead' && /storm/.test(g.cause || '') && g.stats.encounters >= 3 && g.questDone,
    `phase=${g.phase} cause=${g.cause} encounters=${g.stats.encounters} questDone=${g.questDone}`);
  const before = g.turn;
  step(g, 1, 0);
  check('the dead do not walk', g.turn === before);
}

console.log('— screenshot staging reaches its screens —');
{
  check('cover is the title plate', stageShot('cover', 7).phase === 'title');
  const enc = stageShot('encounter', 7);
  check('encounter shot opens the goat menu with five priced answers',
    enc.phase === 'encounter' && enc.encounter.creature.species === 'goat' &&
    enc.encounter.options.length === 5 && enc.gear.includes('bell') && !enc.gear.includes('axe'),
    `phase=${enc.phase} gear=${enc.gear}`);
  const ret = stageShot('return', 7);
  check('return shot stands on the changed pass',
    ret.returning && ret.questDone && ret.phase === 'play',
    `phase=${ret.phase} returning=${ret.returning}`);
}

console.log('— input mapping —');
check('arrows/WASD/vim, wait, rest, digits, enter',
  intentForKey('ArrowUp').dy === -1 && intentForKey('d').dx === 1 &&
  intentForKey('.').type === 'wait' && intentForKey('R').type === 'rest' &&
  intentForKey('3').index === 2 && intentForKey('Enter').type === 'confirm' &&
  intentForKey('q') === null);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
