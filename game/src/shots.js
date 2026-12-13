// shots.js — screenshot staging that plays the real game. An autopilot
// walks the inked route with the same step/choose calls a player's
// keypresses make, collects the gear, answers encounters with the best
// answer for the gear carried, and stops where each screenshot needs it.
// No state is faked: if the engine cannot get there, the shot fails.

import {
  createGame, startRun, step, waitTurn, chooseOption, findPath, tileAt, regionOf,
} from './engine.js';

function chooseBest(game) {
  const options = game.encounter.options;
  let best = 0;
  options.forEach((o, i) => { if (o.score > options[best].score) best = i; });
  chooseOption(game, best);
}

export function walkTo(game, tx, ty, maxSteps = 3000, stopOnEncounter = false) {
  for (let i = 0; i < maxSteps; i++) {
    if (game.x === tx && game.y === ty && game.phase !== 'encounter') return true;
    if (game.phase === 'dead') return false;
    if (game.phase === 'won') return game.x === tx && game.y === ty;
    if (game.phase === 'encounter') {
      if (stopOnEncounter) return false;
      chooseBest(game);
      continue;
    }
    // A careful chart-runner rests before the pass makes the decision.
    const onIce = tileAt(game, game.x, game.y) === '=' && regionOf(game).n === 3;
    if (game.hp <= 9 && !onIce) { waitTurn(game, true); continue; }
    const path = findPath(game, tx, ty);
    if (!path || path.length === 0) return game.x === tx && game.y === ty;
    const next = path[0];
    const before = `${game.x},${game.y}`;
    step(game, Math.sign(next.x - game.x), Math.sign(next.y - game.y));
    if (`${game.x},${game.y}` === before && game.phase === 'play') {
      // Blocked by something the path did not foresee (a veer, a slide):
      // wait a turn and re-plan rather than grinding against rock.
      waitTurn(game, false);
    }
  }
  return game.x === tx && game.y === ty;
}

function collect(game, spot) {
  return walkTo(game, spot.x, spot.y);
}

// Walk at the nearest creature of a species until the meeting opens,
// then answer it with the best answer for the gear carried. Used to
// stage a death that has actually met the pass on the way.
function seekCreature(game, species) {
  for (let i = 0; i < 80 && game.phase !== 'encounter' && game.phase !== 'dead'; i++) {
    const near = game.atlas.creatures
      .filter((c) => c.species === species && game.turn >= c.yieldedUntil)
      .sort((a, b) => Math.hypot(a.x - game.x, a.y - game.y) -
        Math.hypot(b.x - game.x, b.y - game.y))[0];
    if (!near) return false;
    walkTo(game, near.x, near.y, 150, true);
  }
  if (game.phase !== 'encounter') return false;
  chooseBest(game);
  return true;
}

// The full expedition, played honestly: clue, gear in order, commission,
// then home over the changed pass. Used by the return shot and the test.
export function playExpedition(game, stopAtFord = false) {
  startRun(game);
  collect(game, game.atlas.clue);
  collect(game, game.atlas.gearSpots.bell);
  collect(game, game.atlas.saltSpots[0]);
  collect(game, game.atlas.gearSpots.axe);
  collect(game, game.atlas.gearSpots.kite);
  collect(game, game.atlas.gearSpots.compass);
  walkTo(game, game.atlas.target.x, game.atlas.target.y);
  if (game.phase === 'encounter') chooseBest(game); // the Toll-Beast
  if (!game.questDone) return false;
  if (stopAtFord) {
    const fordY = game.tarnRect.y1 - 2;
    // Come home as far as the drowned ice road, and stop where the
    // meltwater and the new ford are both on screen.
    return walkTo(game, game.atlas.tarnCenter.x + 5, fordY);
  }
  return walkTo(game, game.atlas.home.x, game.atlas.home.y);
}

export function stageShot(name, seed) {
  const game = createGame(seed);
  if (name === 'cover' || name === 'start') return game;

  if (name === 'encounter') {
    startRun(game);
    collect(game, game.atlas.clue);
    collect(game, game.atlas.gearSpots.bell);
    collect(game, game.atlas.saltSpots[0]);
    // Walk at the herd until the meeting opens — bell in hand, no axe
    // yet, so the menu shows exactly how gear prices the answers.
    for (let i = 0; i < 40 && game.phase !== 'encounter'; i++) {
      const goat = game.atlas.creatures.find((c) => c.species === 'goat');
      walkTo(game, goat.x, goat.y, 60, true);
    }
    return game;
  }

  if (name === 'return') {
    playExpedition(game, true);
    return game;
  }

  if (name === 'end') {
    // An honest death after a full expedition: she meets the pass on
    // the way out — goats, bridge fox, salt-marmot, cairn fox, each
    // answered with the best answer her gear allows — finishes the
    // commission, and then the return journey ends her: caught in the
    // Whiteout Flats, she lets the storm cycles do what they do to a
    // chart-runner in the open above the treeline.
    startRun(game);
    collect(game, game.atlas.clue);
    collect(game, game.atlas.gearSpots.bell);
    collect(game, game.atlas.saltSpots[0]);
    seekCreature(game, 'goat');
    collect(game, game.atlas.gearSpots.axe);
    collect(game, game.atlas.gearSpots.kite);
    collect(game, game.atlas.gearSpots.compass);
    seekCreature(game, 'fox');
    seekCreature(game, 'marmot');
    seekCreature(game, 'fox');
    walkTo(game, game.atlas.target.x, game.atlas.target.y);
    if (game.phase === 'encounter') chooseBest(game); // the Toll-Beast
    const flats = game.atlas.centers[4];
    walkTo(game, flats.x, flats.y);
    for (let i = 0; i < 1500 && game.phase !== 'dead'; i++) waitTurn(game, false);
    return game;
  }

  return game;
}
