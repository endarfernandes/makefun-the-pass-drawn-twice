// main.js — boot the atlas plate: read the seed (and any ?shot= staging)
// from the URL, wire the keyboard to the turn engine, and redraw after
// every turn. The canvas is a fixed 1280x800 plate, scaled to the window.

import { createGame, startRun, step, waitTurn, chooseOption } from './engine.js';
import { draw, VIEW_W, VIEW_H } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { seedFromText } from './rng.js';

const params = new URLSearchParams(location.search);
const seed = seedFromText(params.get('seed'));
const shot = params.get('shot');

let game = shot ? stageShot(shot, seed) : createGame(seed);

const canvas = document.getElementById('plate');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

function fit() {
  if (shot) { // screenshot staging: the plate fills the frame exactly
    canvas.style.width = `${VIEW_W}px`;
    canvas.style.height = `${VIEW_H}px`;
    return;
  }
  const scale = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
addEventListener('resize', fit);
fit();

function render() {
  draw(ctx, game);
  const status = document.getElementById('status');
  if (status) {
    status.textContent = game.log[game.log.length - 1] || '';
  }
}
render();

attachInput((intent) => {
  if (game.phase === 'title') {
    if (intent.type === 'confirm' || intent.type === 'step') startRun(game);
  } else if (game.phase === 'encounter') {
    if (intent.type === 'choose') chooseOption(game, intent.index);
  } else if (game.phase === 'dead' || game.phase === 'won') {
    if (intent.type === 'confirm') game = createGame(seed + game.turn + 1);
  } else if (intent.type === 'step') {
    step(game, intent.dx, intent.dy);
  } else if (intent.type === 'wait') {
    waitTurn(game, false);
  } else if (intent.type === 'rest') {
    waitTurn(game, true);
  }
  render();
});
