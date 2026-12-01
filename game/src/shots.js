// ASTRO ANGLER — staged screenshot scenes. Each scene plays the real rules
// forward from a fixed seed with a scripted angler, then freezes the frame:
// the screenshots are real renders of the game's own code, never composites.
import { BOAT } from './config.js';
import { createWorld, startRun, updateWorld } from './world.js';

const STEP = 1 / 60;

// A scripted angler: steer toward the fish nearest the hook's column, cast
// when one is nearly overhead and the hook is idle.
function autopilot(world, input) {
  const boat = world.boat;
  let target = null;
  let best = Infinity;
  for (const fish of world.fish) {
    if (fish.y < 90 || fish.y > 380) continue;
    const d = Math.abs(fish.x - boat.x) + Math.abs(fish.y - 240) * 0.4;
    if (d < best) { best = d; target = fish; }
  }
  if (target) {
    const dx = target.x - boat.x;
    input.left = dx < -14;
    input.right = dx > 14;
    if (Math.abs(dx) < 26 && world.hook.state === 'idle') input.castQueued += 1;
  } else {
    input.left = false;
    input.right = false;
  }
}

function runFor(world, seconds, drive) {
  const input = { left: false, right: false, mouseX: null, castQueued: 0, pressed: new Set() };
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (drive) drive(world, input);
    updateWorld(world, STEP, input);
  }
  return world;
}

// scene: start | play | wave | end. Returns the world to render, frozen at
// the staged moment (main.js does not advance a frozen world, so the frame
// the driver captures is exactly the one built here).
export function stageScene(scene, seed) {
  const world = createWorld(seed);
  world.frozen = true;
  if (scene === 'start') {
    // Title over a living sky: a few seconds of ambient drift.
    runFor(world, 6, null);
    world.boat.x = 640;
    return world;
  }
  startRun(world);
  if (scene === 'play') {
    // Early action: score on the board, combo building, then a staged
    // mid-flight moment — the boat centred, a carp on the hook, line taut —
    // so the cover action shot shows the game's signature move.
    runFor(world, 9, autopilot);
    world.boat.x = 640;
    world.fish = [];
    world.mines = [];
    world.bubbles = [];
    world.popups = [];
    world.fish.push(
      { kind: 'carp', x: 640, y: 210, vx: 0, size: 21, baseY: 210, phase: 0, bobAmp: 6, bobSpeed: 1, trail: [] },
      { kind: 'minnow', x: 180, y: 150, vx: 90, size: 15, baseY: 150, phase: 1, bobAmp: 8, bobSpeed: 1.2, trail: [] },
      { kind: 'minnow', x: 1060, y: 300, vx: -110, size: 15, baseY: 300, phase: 2, bobAmp: 8, bobSpeed: 1.2, trail: [] },
      { kind: 'eel', x: 900, y: 120, vx: -190, size: 17, baseY: 120, phase: 0.5, bobAmp: 26, bobSpeed: 3.2, trail: [] },
    );
    world.mines.push({ x: 980, y: 330, vx: -20, r: 17, phase: 0, pulse: 2 });
    world.hook.state = 'rising';
    world.hook.phase = 0.3;
    world.hook.y = BOAT.y;
    world.castsTotal += 1;
    // Rise (~0.35 s to the carp), grab it, reel a little: the frame catches
    // the hook mid-reel with the carp on it.
    runFor(world, 0.5, null);
    return world;
  }
  if (scene === 'wave') {
    // A late, busy wave: jump the wave counter, then play hard.
    world.wave = 5;
    world.score = 2140;
    world.combo = 6;
    world.bestCombo = 6;
    world.caughtThisWave = 3;
    runFor(world, 12, autopilot);
    // A power-up bubble in frame for the shot.
    if (world.bubbles.length === 0) {
      world.bubbles.push({ kind: 'magnet', x: 980, y: 180, vx: -40, r: 16, phase: 0 });
    }
    world.boat.shield = true;
    runFor(world, 0.4, null);
    return world;
  }
  if (scene === 'end') {
    // Play until the boat is nearly sunk, then let the last mine finish it.
    runFor(world, 8, autopilot);
    world.lives = 1;
    world.score = 1870;
    world.caughtTotal = 23;
    world.bestCombo = 5;
    world.combo = 0;
    // Park a mine on the boat and let the rules end the run.
    world.mines.push({ x: world.boat.x, y: world.boat.y - 14, vx: 0, r: 17, phase: 0, pulse: 2 });
    world.boat.invulnerableUntil = -1;
    runFor(world, 0.5, null);
    return world;
  }
  return world;
}
