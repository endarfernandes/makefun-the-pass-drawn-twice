// encounters.js — ordinary meetings, decided by gear. A goat herd, a fox
// on the bridge, a marmot with designs on your salt: none of them is a
// boss, and every one offers five answers whose prices are computed live
// from what Sella carries, how hurt she is, and how close the storm is.
// The best answer changes with the gear — that is the whole game.

export const SPECIES = {
  goat: {
    glyph: 'g', plural: 'the toll-goats',
    headline: 'THE TOLL-GOATS WILL NOT MOVE',
    line: 'Three goats, one switchback, no room to squeeze past. They have done this before.',
    bell: 'Lead them aside like their own herder.',
    salt: 'The toll, eaten on the spot.',
    shove: 'Horns, hooves, and your ribs.',
    wait: 'Rest while the herd drifts off.',
  },
  fox: {
    glyph: 'f', plural: 'the bridge fox',
    headline: 'A FOX OWNS THIS BRIDGE',
    line: 'It sits exactly where your feet need to go, and it knows what salt smells like.',
    bell: 'Foxes hate a herder arriving.',
    salt: 'A fair price for a bridge.',
    shove: 'Take the bite that comes with it.',
    wait: 'Foxes bore easily; storms do not.',
  },
  marmot: {
    glyph: 'm', plural: 'the salt-marmot',
    headline: 'A MARMOT HAS SMELLED YOUR SALT',
    line: 'It is already sitting on your satchel strap. Negotiation has begun.',
    bell: 'Marmots find bells uninteresting.',
    salt: 'It takes a second pouch if you have one.',
    shove: 'Shake it off and walk on.',
    wait: 'It will not lose interest quickly.',
  },
  wolf: {
    glyph: 'w', plural: 'a meltwater wolf',
    headline: 'A WOLF, DOWN FROM THE THAW',
    line: 'The changed pass has new tenants, and this one is hungry.',
    bell: 'Walk like a herder with dogs nearby.',
    salt: 'Salt downwind; slip past the sneezing.',
    shove: 'Whatever is in your hands will do.',
    wait: 'Let it decide you are not worth it.',
  },
  beast: {
    glyph: 'B', plural: 'the Toll-Beast',
    headline: 'THE TOLL-BEAST COLLECTS IN PERSON',
    line: 'Bigger than the goats, older than the bridge. This is the commission.',
    bell: 'Even the Toll-Beast remembers being led.',
    salt: 'It will consider the offer, and you.',
    shove: 'Here, now, by force.',
    wait: 'It always names a price.',
  },
};

// Prices in HP by species: [with ice axe, bare-handed]. The axe is the
// difference between a bruise and a mauling, which is why it waits in
// region 2, before everything that bites.
const SHOVE_HP = {
  goat: [1, 5], fox: [2, 6], marmot: [0, 3], wolf: [3, 8], beast: [4, 10],
};
const BELL_TURNS = { goat: 2, fox: 3, marmot: 6, wolf: 4, beast: 5 };
const WAIT_TURNS = { goat: 8, fox: 6, marmot: 10, wolf: 9, beast: 12 };

export function buildOptions(game, creature) {
  const sp = SPECIES[creature.species];
  const has = (id) => game.gear.includes(id);
  const stormSoon = game.stormIn <= 12;
  const options = [];

  options.push({
    id: 'bell',
    label: has('bell') ? 'Ring the goat-bell' : 'Ring the goat-bell — you carry none',
    detail: sp.bell,
    available: has('bell'),
    cost: { hp: 0, salt: 0, turns: BELL_TURNS[creature.species] },
    passes: true,
  });

  const marmotTax = creature.species === 'marmot' && game.salt >= 2 ? 2 : 1;
  options.push({
    id: 'salt',
    label: game.salt > 0 ? `Pay in salt (${marmotTax} pouch${marmotTax > 1 ? 'es' : ''})` : 'Pay in salt — your pouch is empty',
    detail: sp.salt,
    available: game.salt >= marmotTax,
    cost: { hp: 0, salt: marmotTax, turns: 1 },
    passes: true,
  });

  const shoveHp = SHOVE_HP[creature.species][has('axe') ? 0 : 1];
  options.push({
    id: 'shove',
    label: has('axe') ? 'Force past, ice axe in hand' : 'Force past, bare-handed',
    detail: sp.shove,
    available: true,
    cost: { hp: shoveHp, salt: 0, turns: 2 },
    passes: true,
  });

  options.push({
    id: 'wait',
    label: stormSoon ? 'Wait it out — the storm is close' : 'Wait it out, and rest',
    detail: sp.wait,
    available: true,
    cost: { hp: 0, salt: 0, turns: WAIT_TURNS[creature.species] },
    heal: 1,
    passes: true,
  });

  options.push({
    id: 'retreat',
    label: 'Slip away and rethink your gear',
    detail: 'No cost, no passage — rethink your gear.',
    available: true,
    cost: { hp: 0, salt: 0, turns: 1 },
    passes: false,
  });

  // Score every passing answer the way a chart-runner would: blood is
  // dearest, salt is next, turns matter most when the storm is close,
  // and a hurt traveller values a rest. The winner is tagged, so the
  // menu itself teaches that gear changes the right answer.
  for (const o of options) {
    if (!o.available || !o.passes) { o.score = -Infinity; continue; }
    o.score = 100
      - o.cost.hp * 9
      - o.cost.salt * 8
      - o.cost.turns * (stormSoon ? 3.4 : 1.6)
      + (o.heal && game.hp <= game.maxHp - 6 ? 6 : 0)
      - (game.hp <= 6 && o.cost.hp > 0 ? 25 : 0);
  }
  const best = options.reduce((a, b) => (b.score > a.score ? b : a), options[0]);
  if (best.score > -Infinity) best.best = true;
  return options;
}

// One honest sentence under the menu: why the best answer is best, for
// the gear actually carried. This is the line that makes the choice
// legible to someone who will never play the game.
export function whyLine(game, creature, options) {
  const has = (id) => game.gear.includes(id);
  const best = options.find((o) => o.best);
  const bits = [];
  bits.push(has('bell') ? 'the bell is free' : 'no bell, so nothing here is free');
  bits.push(game.salt > 0 ? `salt costs a pouch (you carry ${game.salt})` : 'your salt is gone');
  bits.push(has('axe') ? 'the axe makes force cheap' : 'bare-handed force costs blood');
  if (game.stormIn <= 12) bits.push('and the storm punishes waiting');
  return `Why: ${bits.join('; ')}. Best with your gear: ${best ? best.label.toLowerCase() : 'retreat'}.`;
}
