// ASTRO ANGLER — boot and game loop. Builds the world, steps it on a fixed
// clock, draws it, and hands the playtest + screenshot drivers a handle.
import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stageScene } from './shots.js';
import { SCREENS, createWorld, startRun, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const seed = seedParam === null
  ? (Math.random() * 4294967296) >>> 0
  : (Number(seedParam) >>> 0);
const shotScene = params.get('shot');

const input = createInput(canvas);
const audio = createAudio();

let world;
if (shotScene) {
  world = stageScene(shotScene, seed);
} else {
  world = createWorld(seed);
}

// The drivers (playtest + screenshots) talk to the game through this handle.
window.__astro = {
  state: () => world,
  screen: () => world.screen,
  seed: () => world.seed,
};
window.__shotReady = Boolean(shotScene);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function drainEvents() {
  for (const event of world.events) audio.playEvent(event);
  world.events.length = 0;
}

function handleKeys() {
  const pressed = input.pressed;
  if (pressed.has('KeyM')) audio.toggleMute();
  if (pressed.has('KeyP') || pressed.has('Escape')) {
    if (world.screen === SCREENS.PLAY) world.screen = SCREENS.PAUSED;
    else if (world.screen === SCREENS.PAUSED) world.screen = SCREENS.PLAY;
  }
  if (world.screen === SCREENS.TITLE && (pressed.has('Space') || input.castQueued > 0)) {
    input.castQueued = 0;
    audio.unlock();
    startRun(world);
    world.frozen = false; // a staged scene becomes a live game once started
  } else if (world.screen === SCREENS.OVER && (pressed.has('Space') || input.castQueued > 0)) {
    input.castQueued = 0;
    audio.unlock();
    startRun(world);
    world.frozen = false;
  }
  pressed.clear();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  handleKeys();
  // Clicks on the title / game-over screens start (or restart) the run;
  // clicks during play are casts, handled by the world.
  if (world.screen === SCREENS.TITLE || world.screen === SCREENS.OVER) {
    if (input.castQueued > 0) {
      input.castQueued = 0;
      audio.unlock();
      startRun(world);
      world.frozen = false; // a staged scene becomes a live game once started
    }
  }
  // Staged screenshot scenes are frozen at the frame stageScene built: the
  // live loop must not advance past the moment before the driver captures.
  if (!world.frozen) updateWorld(world, dt, input);
  drainEvents();
  render(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Keep the canvas focused so Space and arrows reach the game, not the page.
canvas.focus();
document.getElementById('status').textContent = 'Astro Angler: move with mouse or A and D, cast with click or Space.';
