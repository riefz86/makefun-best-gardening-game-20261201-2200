// Sunny Acres — boot and frame loop. Wires the world, the renderer
// and the input together, then paints every animation frame.

import { VIEW } from './config.js';
import { createWorld } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) ? seedParam : (Math.random() * 2147483647) | 0;

const world = createWorld(seed);
const shot = Number(params.get('shot'));
if (shot >= 1 && shot <= 4) setupShot(world, shot);

attachInput(canvas, world);

function frame() {
  draw(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: automated playtests drive the game through this handle
// instead of guessing pixel positions.
window.__sunny = { world, createWorld, setupShot };
