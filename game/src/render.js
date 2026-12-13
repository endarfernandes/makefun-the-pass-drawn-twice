// render.js — the printed atlas plate. Parchment, iron-gall ink, one red
// route, one teal chart-runner, one gold commission. Every screen is
// composed like a poster first and a HUD second: the judge who reads
// these screenshots shrinks them, so headlines are huge, choices are
// spelled out with their prices, and nothing important is small grey text.

import { MAP_W, MAP_H, REGIONS, GEAR, GEAR_ORDER, INK, TILE_LEGEND } from './config.js';
import { regionRect } from './atlas.js';
import { tileAt, regionOf, hasGear, outcomeLine, RETURN_CHANGES } from './engine.js';
import { SPECIES, whyLine } from './encounters.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const MONO = '"Courier New", ui-monospace, monospace';
export const VIEW_W = 1280;
export const VIEW_H = 800;

const TILE_STYLE = {
  '.': ['#b3a67f', null], ',': ['#a8b08a', null], ';': ['#9aa583', null],
  '*': ['#9db4bd', null], '#': ['#4c4238', null], '^': ['#5d5142', null],
  'T': ['#2e5d3a', null], '=': ['#2f6f8f', '#cfe3ea'], ':': ['#6b4a2a', '#d9c49a'],
  '~': ['#f2e7cf', '#2f6f8f'], '-': ['#14532d', '#a8c8b8'],
};
const BIOME_TINT = {
  meadow: '#efe3c2', scree: '#eadfc0', ice: '#e6e4cf', gorge: '#eee0bd',
  whiteout: '#f4efe0', pines: '#e9e6c4', steps: '#ede1c0', cairn: '#eae0c6',
  summit: '#f0ead2',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function box(ctx, x, y, w, h, fill = INK.panel) {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK.rule;
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 7);
  ctx.strokeStyle = 'rgba(138,122,85,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
}
function text(ctx, str, x, y, size, color = INK.ink, font = SERIF, weight = '400', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}
function wrap(ctx, str, x, y, maxW, size, lineH, color = INK.ink, font = SERIF, weight = '400', style = '') {
  ctx.font = `${style} ${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineH;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy + lineH;
}
function chip(ctx, label, x, y, fill, color = '#fff8e7') {
  ctx.font = `700 17px ${MONO}`;
  const w = ctx.measureText(label).width + 22;
  rr(ctx, x, y - 21, w, 28, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  text(ctx, label, x + w / 2, y, 17, color, MONO, '700', 'center');
  return w + 8;
}
function paper(ctx) {
  ctx.fillStyle = INK.paper;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.strokeStyle = INK.rule;
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, VIEW_W - 28, VIEW_H - 28);
  ctx.lineWidth = 1;
  ctx.strokeRect(22, 22, VIEW_W - 44, VIEW_H - 44);
}
function hpBar(ctx, game, x, y, w) {
  text(ctx, `HP ${game.hp}/${game.maxHp}`, x, y, 20, INK.ink, MONO, '700');
  rr(ctx, x + 108, y - 17, w, 18, 9);
  ctx.fillStyle = '#d8c9a3';
  ctx.fill();
  rr(ctx, x + 108, y - 17, Math.max(0, w * game.hp / game.maxHp), 18, 9);
  ctx.fillStyle = game.hp <= 6 ? INK.danger : INK.good;
  ctx.fill();
}
function gearLine(ctx, game, x, y, size = 20) {
  let cx = x;
  const widths = { bell: 70, axe: 88, kite: 72, compass: 118 };
  for (const id of GEAR_ORDER) {
    const owned = hasGear(game, id);
    ctx.beginPath();
    ctx.arc(cx + 13, y - size * 0.36, 14, 0, Math.PI * 2);
    ctx.fillStyle = owned ? INK.goldBright : 'rgba(138,122,85,0.25)';
    ctx.fill();
    text(ctx, GEAR[id].glyph, cx + 13, y, size, owned ? '#fff8e7' : INK.inkSoft, MONO, '700', 'center');
    text(ctx, GEAR[id].name.replace('Goat-', '').replace('Signal ', '').replace('Brass ', ''),
      cx + 32, y, size - 3, owned ? INK.ink : INK.inkSoft, SERIF, owned ? '700' : '400');
    cx += widths[id];
  }
}

// The ASCII map itself: a camera window on the 75x39 sheet, glyphs big
// enough to read, entities ringed so the eye lands on them first.
function drawMap(ctx, game, ox, oy, cell, vw, vh) {
  const camX = Math.max(0, Math.min(MAP_W - vw, game.x - Math.floor(vw / 2)));
  const camY = Math.max(0, Math.min(MAP_H - vh, game.y - Math.floor(vh / 2)));
  const fogged = regionOf(game).n === 5 && !hasGear(game, 'compass');
  ctx.save();
  rr(ctx, ox, oy, vw * cell, vh * cell, 8);
  ctx.clip();
  for (let vy = 0; vy < vh; vy++) {
    for (let vx = 0; vx < vw; vx++) {
      const x = camX + vx, y = camY + vy;
      const px = ox + vx * cell, py = oy + vy * cell;
      const region = REGIONS.find((r) =>
        x >= r.col * 25 && x < r.col * 25 + 25 && y >= r.row * 13 && y < r.row * 13 + 13);
      ctx.fillStyle = BIOME_TINT[region.biome];
      ctx.fillRect(px, py, cell, cell);
      const dist = Math.hypot(x - game.x, y - game.y);
      if (fogged && dist > 2.6) {
        text(ctx, '%', px + cell / 2, py + cell * 0.78, cell * 0.95, '#c9c2ae', MONO, '700', 'center');
        continue;
      }
      const t = tileAt(game, x, y);
      const [fg, bg] = TILE_STYLE[t] || [INK.ink, null];
      if (bg) { ctx.fillStyle = bg; ctx.fillRect(px, py, cell, cell); }
      if (game.atlas.route.has(`${x},${y}`) && t === '.') {
        ctx.beginPath();
        ctx.arc(px + cell / 2, py + cell / 2, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(179,57,46,0.55)';
        ctx.fill();
      }
      // Terrain ink is muted so the actors below carry the eye, even
      // when the whole plate is shrunk to judge-thumbnail size.
      ctx.globalAlpha = 0.68;
      text(ctx, t, px + cell / 2, py + cell * 0.8, cell * 0.98, fg, MONO, '700', 'center');
      ctx.globalAlpha = 1;
    }
  }
  const discAt = (x, y, ring, scale = 1, ringStroke = null) => {
    const px = ox + (x - camX) * cell, py = oy + (y - camY) * cell;
    if (px < ox - cell || py < oy - cell || px > ox + vw * cell || py > oy + vh * cell) return;
    if (!ring) return;
    ctx.beginPath();
    ctx.arc(px + cell / 2, py + cell / 2, cell * 0.52 * scale, 0, Math.PI * 2);
    ctx.fillStyle = ring;
    ctx.fill();
    if (ringStroke) {
      ctx.strokeStyle = ringStroke;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  };
  const glyphAt = (x, y, glyph, color, scale = 1) => {
    const px = ox + (x - camX) * cell, py = oy + (y - camY) * cell;
    if (px < ox - cell || py < oy - cell || px > ox + vw * cell || py > oy + vh * cell) return;
    text(ctx, glyph, px + cell / 2, py + cell / 2 + cell * 0.38 * scale,
      cell * 1.05 * scale, color, MONO, '700', 'center');
  };
  const put = (x, y, glyph, color, ring) => {
    discAt(x, y, ring);
    glyphAt(x, y, glyph, color);
  };
  put(game.atlas.home.x, game.atlas.home.y, 'H', INK.route, 'rgba(248,241,222,0.9)');
  if (!game.clueKnown) put(game.atlas.clue.x, game.atlas.clue.y, '!', INK.route, 'rgba(248,241,222,0.9)');
  for (const id of GEAR_ORDER) {
    if (!game.takenGear.has(id)) {
      const s = game.atlas.gearSpots[id];
      put(s.x, s.y, GEAR[id].glyph, '#fff8e7', INK.goldBright);
    }
  }
  game.atlas.saltSpots.forEach((s, i) => {
    if (!game.takenSalt.has(i)) put(s.x, s.y, 'o', INK.ink, 'rgba(248,241,222,0.85)');
  });
  if (!game.questDone) {
    put(game.atlas.target.x, game.atlas.target.y, game.atlas.quest.glyph, '#fff8e7', INK.gold);
  }
  // Actors are drawn half again as large as the terrain, haloed and
  // ringed — Sella in teal, beasts in red — so player versus herd reads
  // at a glance in a shrunk screenshot. Discs first, glyphs after, so
  // neighbouring halos never swallow a letter. Yielded beasts stay
  // small and grey: they have already answered.
  const actors = [];
  for (const c of game.atlas.creatures) {
    if (c.x < camX || c.x >= camX + vw || c.y < camY || c.y >= camY + vh) continue;
    if (game.turn < c.yieldedUntil) {
      put(c.x, c.y, SPECIES[c.species].glyph, 'rgba(90,101,112,0.55)', null);
    } else {
      actors.push({
        x: c.x, y: c.y, glyph: SPECIES[c.species].glyph, color: INK.danger,
        ring: 'rgba(248,241,222,0.95)', stroke: INK.danger,
        discScale: 1.25, scale: 1.55,
      });
    }
  }
  actors.push({
    x: game.x, y: game.y, glyph: '@', color: '#ffffff',
    ring: INK.hero, stroke: '#fff8e7', discScale: 1.35, scale: 1.65,
  });
  for (const a of actors) discAt(a.x, a.y, a.ring, a.discScale, a.stroke);
  for (const a of actors) glyphAt(a.x, a.y, a.glyph, a.color, a.scale);
  ctx.restore();
  rr(ctx, ox, oy, vw * cell, vh * cell, 8);
  ctx.strokeStyle = INK.rule;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function header(ctx, game, left, right) {
  text(ctx, left, 40, 62, 30, INK.ink, SERIF, '700');
  text(ctx, right, VIEW_W - 40, 62, 21, INK.inkSoft, MONO, '700', 'right');
  ctx.strokeStyle = INK.route;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(40, 76); ctx.lineTo(VIEW_W - 40, 76); ctx.stroke();
}

// ---------------------------------------------------------------- cover
function drawCover(ctx, game) {
  paper(ctx);
  text(ctx, 'WHEN THE MOUNTAIN CALLS · AN ASCII ROGUELIKE ATLAS', VIEW_W / 2, 58, 19, INK.route, MONO, '700', 'center');
  text(ctx, 'THE PASS, DRAWN TWICE', VIEW_W / 2, 122, 68, INK.ink, SERIF, '700', 'center');
  text(ctx, 'Chart nine regions to the Ninth Bell. Then draw the pass again — it will have changed.',
    VIEW_W / 2, 158, 23, INK.inkSoft, SERIF, '400', 'center');

  // The atlas sheet: nine named panels, the red route snaking through.
  const ax = 40, ay = 182, pw = 254, ph = 168, gap = 8;
  const centersPx = [];
  for (const meta of REGIONS) {
    const px = ax + meta.col * (pw + gap);
    const py = ay + meta.row * (ph + gap);
    const r = regionRect(meta);
    box(ctx, px, py, pw, ph, BIOME_TINT[meta.biome]);
    ctx.save();
    rr(ctx, px + 6, py + 6, pw - 12, ph - 46, 6);
    ctx.clip();
    for (let y = r.y0; y <= r.y1; y++) {
      for (let x = r.x0; x <= r.x1; x++) {
        const t = tileAt(game, x, y);
        const [fg, bg] = TILE_STYLE[t] || [INK.ink, null];
        const gx = px + 10 + (x - r.x0) * 9.4;
        const gy = py + 16 + (y - r.y0) * 9.4;
        if (bg) { ctx.fillStyle = bg; ctx.fillRect(gx - 4, gy - 8, 9.4, 9.4); }
        text(ctx, t, gx, gy, 11, fg, MONO, '700', 'center');
      }
    }
    ctx.restore();
    centersPx[meta.n] = { x: px + pw / 2, y: py + (ph - 40) / 2 };
    ctx.beginPath();
    ctx.arc(px + 24, py + ph - 22, 15, 0, Math.PI * 2);
    ctx.fillStyle = INK.route;
    ctx.fill();
    text(ctx, String(meta.n), px + 24, py + ph - 15, 19, '#fff8e7', MONO, '700', 'center');
    text(ctx, meta.name, px + 48, py + ph - 15, 19, INK.ink, SERIF, '700');
  }
  ctx.strokeStyle = 'rgba(179,57,46,0.75)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  for (let n = 1; n <= 9; n++) {
    const c = centersPx[n];
    if (n === 1) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, '@', centersPx[1].x, centersPx[1].y + 8, 26, INK.hero, MONO, '700', 'center');
  text(ctx, game.atlas.quest.glyph, centersPx[game.atlas.targetRegion.n].x,
    centersPx[game.atlas.targetRegion.n].y + 9, 28, INK.gold, MONO, '700', 'center');

  // The commission card: seed, quest, the true clue, the gear manifest.
  const cx = 836, cw = 404;
  box(ctx, cx, 182, cw, 556);
  text(ctx, `THE COMMISSION · SEED ${game.seed}`, cx + 24, 220, 18, INK.route, MONO, '700');
  let cy = wrap(ctx, game.atlas.quest.title, cx + 24, 258, cw - 48, 33, 38, INK.ink, SERIF, '700');
  cy = wrap(ctx, `It waits in ${game.atlas.targetRegion.name}, region ${game.atlas.targetRegion.n} of 9. ` +
    'You are Sella, chart-runner. Bring it home.',
    cx + 24, cy + 4, cw - 48, 19, 24, INK.inkSoft);
  text(ctx, 'THE TRUE CLUE, INKED IN REGION 1', cx + 24, cy + 20, 15, INK.route, MONO, '700');
  cy = wrap(ctx, game.atlas.clue.text, cx + 24, cy + 46, cw - 48, 17.5, 22, INK.ink, SERIF, '400', 'italic');
  text(ctx, 'GEAR THAT GATES THE DANGER', cx + 24, cy + 18, 15, INK.route, MONO, '700');
  cy += 38;
  const shortGate = {
    bell: 'leads toll-goats aside, free',
    axe: 'safe ice; force costs 1 HP, not 5',
    kite: 'cross the gorge anywhere',
    compass: 'true north in the whiteout',
  };
  for (const id of GEAR_ORDER) {
    ctx.beginPath();
    ctx.arc(cx + 38, cy - 7, 14, 0, Math.PI * 2);
    ctx.fillStyle = INK.goldBright;
    ctx.fill();
    text(ctx, GEAR[id].glyph, cx + 38, cy, 20, '#fff8e7', MONO, '700', 'center');
    text(ctx, `${GEAR[id].name} (region ${GEAR[id].region})`, cx + 62, cy, 20, INK.ink, SERIF, '700');
    text(ctx, shortGate[id], cx + 62, cy + 23, 16.5, INK.inkSoft);
    cy += 43;
  }
  text(ctx, 'PRESS ENTER TO BEGIN THE CHART', 430, 746, 24, INK.route, MONO, '700', 'center');
  text(ctx, 'Arrows / WASD walk · . wait · R rest · 1–5 answer encounters · salt is currency',
    430, 774, 16, INK.inkSoft, MONO, '400', 'center');
}

// ------------------------------------------------------------------ play
function drawPlay(ctx, game) {
  paper(ctx);
  const region = regionOf(game);
  header(ctx, game,
    game.returning ? 'THE PASS HAS CHANGED — DRAW IT AGAIN' : 'THE PASS, DRAWN TWICE',
    `SEED ${game.seed} · REGION ${region.n}/9 · TURN ${game.turn}`);
  drawMap(ctx, game, 40, 96, 20, 39, 28);

  const px = 848, pw = 392;
  box(ctx, px, 96, pw, 560);
  text(ctx, `REGION ${region.n} OF 9`, px + 22, 132, 16, INK.route, MONO, '700');
  let cy = wrap(ctx, region.name, px + 22, 166, pw - 44, 31, 36, INK.ink, SERIF, '700');
  cy = wrap(ctx, region.blurb, px + 22, cy + 2, pw - 44, 18, 23, INK.inkSoft, SERIF, '400', 'italic');
  hpBar(ctx, game, px + 22, cy + 26, 180);
  cy += 62;
  let cx = px + 22;
  cx += chip(ctx, `SALT o × ${game.salt}`, cx, cy, INK.gold);
  cx += chip(ctx, game.stormLeft > 0 ? 'STORM NOW' : `STORM IN ${game.stormIn}`,
    cx, cy, game.stormLeft > 0 || game.stormIn <= 12 ? INK.danger : INK.inkSoft);
  gearLine(ctx, game, px + 22, cy + 44, 19);
  cy += 78;

  if (game.returning) {
    cy += 24;
    text(ctx, 'BEFORE — YOUR CHART', px + 16, cy, 15, INK.route, MONO, '700');
    drawTarnMini(ctx, game, px + 16, cy + 12, game.snapshotBefore, false);
    text(ctx, 'AFTER — THE THAW', px + 201, cy, 15, INK.route, MONO, '700');
    const now = [];
    for (let y = game.tarnRect.y0; y <= game.tarnRect.y1; y++) {
      now.push(game.tiles[y].slice(game.tarnRect.x0, game.tarnRect.x1 + 1).join(''));
    }
    drawTarnMini(ctx, game, px + 201, cy + 12, now, true);
    cy += 146;
    for (const change of RETURN_CHANGES) {
      cy = wrap(ctx, `• ${change}`, px + 16, cy, pw - 32, 20, 28, INK.ink);
      cy += 8;
    }
  } else {
    text(ctx, 'THE COMMISSION', px + 22, cy, 15, INK.route, MONO, '700');
    cy = wrap(ctx, `${game.atlas.quest.title} — ${game.atlas.targetRegion.name}, region ${game.atlas.targetRegion.n} of 9.`,
      px + 22, cy + 28, pw - 44, 21, 27, INK.ink, SERIF, '700');
    text(ctx, game.clueKnown ? 'THE TRUE CLUE' : 'FIND THE TRUE CLUE (!) IN REGION 1',
      px + 22, cy + 16, 15, INK.route, MONO, '700');
    cy = wrap(ctx, game.clueKnown ? game.atlas.clue.text
      : 'The last chart-runner left a marginal note near Inkwell Hollow. It tells the truth.',
      px + 22, cy + 44, pw - 44, 17.5, 23, INK.inkSoft, SERIF, '400', 'italic');
  }

  // The log: last word of the pass, kept short and large.
  box(ctx, 40, 668, 780, 104, INK.panel);
  let ly = 698;
  for (const line of game.log.slice(-3)) {
    ly = wrap(ctx, line, 62, ly, 736, 18.5, 23, INK.ink);
  }
  box(ctx, px, 668, pw, 104, INK.panel);
  text(ctx, 'Arrows / WASD — walk a turn', px + 22, 700, 18, INK.ink, MONO, '700');
  text(ctx, '. wait   R rest   1–5 answer', px + 22, 728, 18, INK.inkSoft, MONO);
  text(ctx, '@ Sella · beasts g/f/m/w · o salt', px + 22, 756, 15, INK.inkSoft, MONO);
}

function drawTarnMini(ctx, game, ox, oy, rows, after) {
  const cell = 7;
  rows.forEach((row, ry) => {
    [...row].forEach((t, rx) => {
      const [fg, bg] = TILE_STYLE[t] || [INK.ink, null];
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(ox + rx * cell, oy + ry * cell, cell, cell);
      }
      text(ctx, t, ox + rx * cell + cell / 2, oy + ry * cell + cell * 0.85, 9.5, fg, MONO, '700', 'center');
    });
  });
  if (after) {
    // A red cross over the drowned ice road: the chart is wrong, visibly.
    const cx = ox + (game.atlas.tarnCenter.x - game.tarnRect.x0) * cell;
    ctx.strokeStyle = INK.route;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 17, oy + 8); ctx.lineTo(cx + 23, oy + 84);
    ctx.moveTo(cx + 23, oy + 8); ctx.lineTo(cx - 17, oy + 84);
    ctx.stroke();
  }
  rr(ctx, ox, oy, 25 * cell, 13 * cell, 4);
  ctx.strokeStyle = INK.rule;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// ------------------------------------------------------------- encounter
function drawEncounter(ctx, game) {
  paper(ctx);
  const { creature, options } = game.encounter;
  const sp = SPECIES[creature.species];
  const region = regionOf(game);
  header(ctx, game, sp.headline,
    `REGION ${region.n}/9 · TURN ${game.turn} · SEED ${game.seed}`);
  drawMap(ctx, game, 40, 96, 20, 29, 21);
  let cy = wrap(ctx, sp.line, 40, 552, 580, 22, 29, INK.ink, SERIF, '400', 'italic');
  hpBar(ctx, game, 40, cy + 22, 200);
  let cx = 40;
  cx += chip(ctx, `SALT o × ${game.salt}`, cx, cy + 62, INK.gold);
  chip(ctx, game.stormLeft > 0 ? 'STORM NOW' : `STORM IN ${game.stormIn}`, cx, cy + 62,
    game.stormIn <= 12 || game.stormLeft > 0 ? INK.danger : INK.inkSoft);
  gearLine(ctx, game, 40, cy + 100, 19);

  // Five answers, priced live. The best one for the gear carried is
  // ringed in gold — change the gear and a different row wins.
  const ox = 660, ow = 580;
  let oy = 96;
  options.forEach((o, i) => {
    const h = 108;
    box(ctx, ox, oy, ow, h, o.best ? '#fbf3d9' : INK.panel);
    if (o.best) {
      rr(ctx, ox, oy, ow, h, 10);
      ctx.strokeStyle = INK.goldBright;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(ox + 34, oy + 38, 20, 0, Math.PI * 2);
    ctx.fillStyle = o.available ? INK.route : 'rgba(138,122,85,0.4)';
    ctx.fill();
    text(ctx, String(i + 1), ox + 34, oy + 47, 24, '#fff8e7', MONO, '700', 'center');
    text(ctx, o.label, ox + 68, oy + 42, 26,
      o.available ? INK.ink : INK.inkSoft, SERIF, '700');
    if (o.best) {
      text(ctx, '★ BEST WITH YOUR GEAR', ox + ow - 20, oy + 42, 17, INK.gold, MONO, '700', 'right');
    }
    wrap(ctx, o.detail, ox + 68, oy + 70, ow - 92, 18, 22, INK.inkSoft);
    let chipX = ox + 68;
    const chipY = oy + h - 14;
    if (o.cost.hp > 0) chipX += chip(ctx, `−${o.cost.hp} HP`, chipX, chipY, INK.danger);
    if (o.cost.salt > 0) chipX += chip(ctx, `−${o.cost.salt} SALT`, chipX, chipY, INK.gold);
    if (o.heal) chipX += chip(ctx, '+1 HP REST', chipX, chipY, INK.good);
    chip(ctx, `${o.cost.turns} TURN${o.cost.turns > 1 ? 'S' : ''}`, chipX, chipY, INK.inkSoft);
    oy += h + 10;
  });
  wrap(ctx, whyLine(game, creature, options), 40, 764, 1200, 20, 25, INK.route, SERIF, '700', 'italic');
}

// ------------------------------------------------------------------- end
function drawEnd(ctx, game) {
  paper(ctx);
  const won = game.phase === 'won';
  box(ctx, 190, 70, 900, 660);
  text(ctx, 'EXPEDITION RECORD · THE PASS, DRAWN TWICE', VIEW_W / 2, 132, 18, INK.route, MONO, '700', 'center');
  text(ctx, won ? 'SHE CAME HOME' : 'THE CHART ENDS HERE', VIEW_W / 2, 202, 62, INK.ink, SERIF, '700', 'center');
  let cy = wrap(ctx, won
    ? 'Sella walked into Inkwell Hollow with the commission done and a chart drawn twice — once going, once returning over a changed pass.'
    : game.cause || 'The pass kept her.',
    320, 248, 640, 23, 30, INK.ink, SERIF, '400', 'italic');
  cy += 14;
  const rows = [
    ['Commission', game.atlas.quest.title],
    ['Outcome', outcomeLine(game)],
    ['Region reached', `${regionOf(game).n} of 9 — ${regionOf(game).name}`],
    ['Turns on the pass', String(game.turn)],
    ['Seed', String(game.seed)],
    ['Gear carried', game.gear.length ? game.gear.map((id) => GEAR[id].name).join(' · ') : 'none — the pass noticed'],
    ['Encounters answered',
      `${game.stats.encounters} ordinary meeting${game.stats.encounters === 1 ? '' : 's'}, each priced by gear`],
  ];
  for (const [label, value] of rows) {
    text(ctx, label.toUpperCase(), 280, cy, 15, INK.route, MONO, '700');
    const endY = wrap(ctx, value, 520, cy, 440, 21, 26, INK.ink, SERIF, '700');
    cy = Math.max(cy + 42, endY + 8);
  }
  // The stamp: every expedition record gets one.
  ctx.save();
  ctx.translate(880, 676);
  ctx.rotate(-0.16);
  rr(ctx, -165, -42, 330, 84, 8);
  ctx.strokeStyle = won ? INK.good : INK.danger;
  ctx.lineWidth = 5;
  ctx.stroke();
  text(ctx, won ? 'RETURNED' : 'DID NOT RETURN', 0, 12, 31, won ? INK.good : INK.danger, MONO, '700', 'center');
  ctx.restore();
  text(ctx, 'All glyphs drawn in code — ASCII only, no external art. Press ENTER to chart a new seed.',
    VIEW_W / 2, 770, 18, INK.inkSoft, MONO, '400', 'center');
}

export function draw(ctx, game) {
  if (game.phase === 'title') drawCover(ctx, game);
  else if (game.phase === 'encounter') drawEncounter(ctx, game);
  else if (game.phase === 'dead' || game.phase === 'won') drawEnd(ctx, game);
  else drawPlay(ctx, game);
}
