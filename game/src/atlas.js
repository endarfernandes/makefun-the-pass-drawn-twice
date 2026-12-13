// atlas.js — draws the pass for one seed: nine regions on a 3x3 sheet,
// an inked route that always connects them, hazards placed across that
// route, and the gear that answers each hazard waiting one region before
// it. Pure data out; the turn engine in engine.js walks on it.

import { MAP_W, MAP_H, REGION_W, REGION_H, REGIONS, GEAR, GEAR_ORDER, QUESTS } from './config.js';
import { Rng } from './rng.js';

export const regionRect = (meta) => ({
  x0: meta.col * REGION_W,
  y0: meta.row * REGION_H,
  x1: meta.col * REGION_W + REGION_W - 1,
  y1: meta.row * REGION_H + REGION_H - 1,
});

export function regionAt(x, y) {
  const col = Math.min(2, Math.max(0, Math.floor(x / REGION_W)));
  const row = Math.min(2, Math.max(0, Math.floor(y / REGION_H)));
  return REGIONS.find((r) => r.col === col && r.row === row);
}

// Ground each biome is mostly made of, before the route is inked over it.
const BIOME_GROUND = {
  meadow: ['.', '.', ',', ',', ';'],
  scree: ['.', ',', ',', ':', ';'],
  ice: ['.', '*', '*', ',', ';'],
  gorge: ['.', ',', ';', ':', '.'],
  whiteout: ['*', '*', '.', '*', ','],
  pines: ['.', ',', ';', '.', ','],
  steps: ['.', ';', ',', '.', ';'],
  cairn: ['.', ',', ';', '*', '.'],
  summit: ['*', '.', '*', ',', ';'],
};
const BIOME_BLOCKERS = {
  meadow: ['T', 'T', '#'],
  scree: ['#', '^', '#'],
  ice: ['^', '#', '^'],
  gorge: ['^', '#', '^'],
  whiteout: ['#', '^'],
  pines: ['T', 'T', 'T', '#'],
  steps: ['#', '^'],
  cairn: ['#', '^', '#'],
  summit: ['^', '^', '#'],
};

export function generateAtlas(seed) {
  const rng = new Rng(seed * 2654435761 % 4294967296);
  const tiles = Array.from({ length: MAP_H }, () => Array(MAP_W).fill('.'));
  const route = new Set();
  const key = (x, y) => `${x},${y}`;

  // 1. Lay each region's ground, then scatter its blockers. Blockers never
  //    land on the route (inked next), so the pass always connects.
  const centers = REGIONS.map((meta) => {
    const r = regionRect(meta);
    return {
      meta,
      x: r.x0 + 8 + rng.int(0, REGION_W - 17),
      y: r.y0 + 4 + rng.int(0, REGION_H - 9),
    };
  });
  for (const meta of REGIONS) {
    const r = regionRect(meta);
    const ground = BIOME_GROUND[meta.biome];
    for (let y = r.y0; y <= r.y1; y++) {
      for (let x = r.x0; x <= r.x1; x++) {
        tiles[y][x] = ground[rng.int(0, ground.length - 1)];
      }
    }
  }

  // 2. Ink the route: an L-shaped corridor, two tiles wide, from each
  //    region's heart to the next, in commission order 1 -> 9.
  const carve = (x, y) => {
    if (x < 1 || y < 1 || x >= MAP_W - 1 || y >= MAP_H - 1) return;
    tiles[y][x] = '.';
    route.add(key(x, y));
  };
  const corridor = (a, b) => {
    let { x, y } = a;
    while (x !== b.x) { carve(x, y); carve(x, y + 1); x += Math.sign(b.x - x); }
    while (y !== b.y) { carve(x, y); carve(x + 1, y); y += Math.sign(b.y - y); }
    carve(b.x, b.y); carve(b.x + 1, b.y); carve(b.x, b.y + 1);
  };
  for (let i = 0; i < centers.length - 1; i++) corridor(centers[i], centers[i + 1]);

  // 3. The three gated hazards, laid across the route itself.
  const tarn = centers[2]; // region 3: a frozen lake band, five tiles wide
  const iceTiles = [];
  {
    const r = regionRect(REGIONS[2]);
    for (let y = r.y0; y <= r.y1; y++) {
      for (let x = tarn.x - 2; x <= tarn.x + 2; x++) {
        tiles[y][x] = '=';
        iceTiles.push({ x, y });
      }
    }
  }
  const gorge = centers[3]; // region 4: chasm air, one plank bridge
  const bridge = { x: gorge.x, y: gorge.y };
  {
    const r = regionRect(REGIONS[3]);
    for (let x = r.x0; x <= r.x1; x++) {
      for (let y = gorge.y - 1; y <= gorge.y + 1; y++) tiles[y][x] = ':';
    }
    tiles[bridge.y][bridge.x] = '=';
    tiles[bridge.y - 1][bridge.x] = '=';
    tiles[bridge.y + 1][bridge.x] = '=';
    // Re-ink both banks so the bridge is reachable and the route west
    // along the north bank always exists, whatever the scatter did.
    for (let x = r.x0; x <= r.x1; x++) {
      carve(x, bridge.y - 2);
      carve(x, bridge.y + 2);
    }
  }
  // Region 5 needs no tiles: the whiteout is weather, handled by the
  // engine (sight and veering) and the renderer (fog).

  // 4. Scatter blockers off-route, then frame the sheet in peaks.
  for (const meta of REGIONS) {
    const r = regionRect(meta);
    const blockers = BIOME_BLOCKERS[meta.biome];
    const density = meta.biome === 'pines' ? 0.16 : 0.1;
    for (let y = r.y0; y <= r.y1; y++) {
      for (let x = r.x0; x <= r.x1; x++) {
        if (route.has(key(x, y)) || tiles[y][x] === '=' || tiles[y][x] === ':') continue;
        if (rng.chance(density)) tiles[y][x] = blockers[rng.int(0, blockers.length - 1)];
      }
    }
  }
  for (let x = 0; x < MAP_W; x++) { tiles[0][x] = '^'; tiles[MAP_H - 1][x] = '^'; }
  for (let y = 0; y < MAP_H; y++) { tiles[y][0] = '^'; tiles[y][MAP_W - 1] = '^'; }
  // The tarn band and gorge band touch region edges; restore their tiles
  // where the frame overwrote the sheet's outer rim is wrong to do — the
  // rim stays peak, and both bands remain crossable inside the sheet.

  // 5. Find honest floor near a point: spiral out until a walkable,
  //    unclaimed tile appears. Used for gear, salt, clue and creatures.
  const claimed = new Set();
  const floorNear = (cx, cy, wantRoute = false) => {
    for (let radius = 0; radius < 14; radius++) {
      const ring = [];
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
          const x = cx + dx, y = cy + dy;
          if (x < 1 || y < 1 || x >= MAP_W - 1 || y >= MAP_H - 1) continue;
          if (claimed.has(key(x, y))) continue;
          const t = tiles[y][x];
          if (!['.', ',', ';', '*'].includes(t)) continue;
          if (wantRoute && !route.has(key(x, y))) continue;
          ring.push({ x, y });
        }
      }
      if (ring.length) {
        const spot = ring[rng.int(0, ring.length - 1)];
        claimed.add(key(spot.x, spot.y));
        return spot;
      }
    }
    throw new Error('atlas: no floor found');
  };

  const start = floorNear(3, centers[0].y);
  const home = { ...start };
  const clueSpot = floorNear(start.x + 4, start.y);

  const gearSpots = {};
  for (const id of GEAR_ORDER) {
    const c = centers[GEAR[id].region - 1];
    // The kite waits on the tarn's west shore, before the gorge.
    const anchor = id === 'kite' ? { x: tarn.x - 5, y: tarn.y } : c;
    gearSpots[id] = floorNear(anchor.x, anchor.y);
  }
  const saltSpots = [1, 2, 4, 6].map((n) => floorNear(centers[n - 1].x, centers[n - 1].y));

  // 6. The commission: one quest per seed, waiting in region 8 or 9.
  const quest = QUESTS[rng.int(0, QUESTS.length - 1)];
  const targetRegion = rng.chance(0.5) ? REGIONS[7] : REGIONS[8];
  const tc = centers[targetRegion.n - 1];
  const target = floorNear(tc.x, tc.y);
  const keyGear = GEAR_ORDER[rng.int(0, GEAR_ORDER.length - 1)];

  // The clue is always true: it names the commission, the region, and
  // the one piece of gear the last chart-runner wished she had carried.
  const clue = {
    ...clueSpot,
    text: `“${quest.verb} ${quest.target} — it waits in ${targetRegion.name} ` +
      `(region ${targetRegion.n} of 9). Carry the ${GEAR[keyGear].name.toLowerCase()}; ` +
      `the pass answers the gear you bring.” — marginal note, last chart-runner`,
  };

  // 7. Ordinary creatures on the route, where a traveller must meet them.
  const creatures = [];
  const addCreature = (species, anchor, onRoute = true) => {
    const spot = floorNear(anchor.x, anchor.y, onRoute);
    creatures.push({ id: creatures.length + 1, species, x: spot.x, y: spot.y, yieldedUntil: -1 });
  };
  addCreature('goat', centers[1]);
  addCreature('goat', { x: centers[1].x + 2, y: centers[1].y });
  addCreature('goat', { x: centers[1].x - 2, y: centers[1].y });
  addCreature('fox', { x: bridge.x, y: bridge.y - 3 });
  addCreature('marmot', centers[5]);
  addCreature('fox', centers[7]);

  return {
    seed, tiles, route, centers, start, home, clue,
    gearSpots, saltSpots, quest, targetRegion, target, keyGear,
    creatures, iceTiles, bridge,
    tarnCenter: { x: tarn.x, y: tarn.y },
  };
}
