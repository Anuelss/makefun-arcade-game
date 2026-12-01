// ASTRO ANGLER — the world: state, spawning, movement, catches, mines,
// waves, combo, power-ups, lives. Pure rules; render.js draws what this
// holds, audio.js listens to the events this emits.
import { BOAT, COMBO_MAX, FISH_KINDS, HOOK, LIVES_START, MINES, POWERUPS, SEA, VIEW, WAVES } from './config.js';
import { chance, intRange, mulberry32, pick, range } from './random.js';

export const SCREENS = { TITLE: 'title', PLAY: 'play', PAUSED: 'paused', OVER: 'over' };

const FISH_KEYS = Object.keys(FISH_KINDS);

// Weights for which fish kind spawns, by wave (koi stays rare).
function kindWeights(wave) {
  return {
    minnow: 10,
    carp: 6 + wave,
    eel: wave >= 2 ? 3 + wave : 0,
    koi: wave >= 3 ? 1 : 0,
  };
}

function pickKind(rng, wave) {
  const w = kindWeights(wave);
  let total = 0;
  for (const k of FISH_KEYS) total += w[k] || 0;
  let roll = rng() * total;
  for (const k of FISH_KEYS) {
    roll -= w[k] || 0;
    if (roll <= 0) return k;
  }
  return 'minnow';
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    screen: SCREENS.TITLE,
    time: 0, // seconds since the run started (title included)
    playTime: 0, // seconds spent in play
    score: 0,
    best: 0,
    bestCombo: 0,
    combo: 0,
    lives: LIVES_START,
    wave: 1,
    caughtThisWave: 0,
    caughtTotal: 0,
    castsTotal: 0,
    // Boat, hook, swimmers, hazards, pickups, sparks.
    boat: { x: VIEW.width / 2, y: BOAT.y, vx: 0, invulnerableUntil: -1, shield: false },
    hook: { state: 'idle', x: VIEW.width / 2, y: BOAT.y, fish: null, respawnAt: 0 },
    fish: [],
    mines: [],
    bubbles: [],
    particles: [],
    popups: [],
    banner: null, // { text, sub, until }
    hintUntil: 0,
    powerupAt: POWERUPS.everySeconds,
    magnetUntil: -1,
    slowUntil: -1,
    shake: 0,
    // Event queue drained by main.js each frame (for audio + tests).
    events: [],
    over: null, // { won: false, reason } once the run ends
  };
  seedSky(world);
  return world;
}

// The decorative sky: stars and slow nebula blobs, fixed per seed.
function seedSky(world) {
  const { rng } = world;
  world.stars = [];
  for (let i = 0; i < 130; i += 1) {
    world.stars.push({
      x: range(rng, 0, VIEW.width),
      y: range(rng, 0, SEA.surfaceY - 8),
      r: range(rng, 0.6, 2.1),
      phase: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.4, 1.6),
    });
  }
  world.nebulae = [];
  for (let i = 0; i < 5; i += 1) {
    world.nebulae.push({
      x: range(rng, 0, VIEW.width),
      y: range(rng, 30, 260),
      r: range(rng, 90, 190),
      hue: pick(rng, ['#2b4a8f', '#4a2b6e', '#1d5c5c']),
    });
  }
  world.moon = { x: 1120, y: 74, r: 34 };
}

export function startRun(world) {
  world.screen = SCREENS.PLAY;
  world.score = 0;
  world.combo = 0;
  world.bestCombo = 0;
  world.lives = LIVES_START;
  world.wave = 1;
  world.caughtThisWave = 0;
  world.caughtTotal = 0;
  world.castsTotal = 0;
  world.playTime = 0;
  world.boat.x = VIEW.width / 2;
  world.boat.invulnerableUntil = -1;
  world.boat.shield = false;
  world.hook = { state: 'idle', x: world.boat.x, y: BOAT.y, fish: null, respawnAt: 0 };
  world.fish = [];
  world.mines = [];
  world.bubbles = [];
  world.particles = [];
  world.popups = [];
  world.magnetUntil = -1;
  world.slowUntil = -1;
  world.shake = 0;
  world.over = null;
  world.powerupAt = POWERUPS.everySeconds;
  world.banner = { text: 'WAVE 1', sub: 'Hook the stars — dodge the mines', until: world.time + 2.2 };
  world.hintUntil = world.time + 6;
  spawnWave(world);
  world.events.push({ type: 'start' });
}

function spawnFish(world) {
  const { rng } = world;
  const kind = pickKind(rng, world.wave);
  const def = FISH_KINDS[kind];
  const fromLeft = chance(rng, 0.5);
  const speed = range(rng, def.speedMin, def.speedMax) * WAVES.fishSpeed(world.wave);
  world.fish.push({
    kind,
    x: fromLeft ? -40 : VIEW.width + 40,
    y: range(rng, SEA.topY, SEA.bottomY),
    vx: fromLeft ? speed : -speed,
    size: def.size,
    baseY: 0,
    phase: range(rng, 0, Math.PI * 2),
    bobAmp: def.zigzag ? 26 : range(rng, 4, 12),
    bobSpeed: def.zigzag ? 3.2 : range(rng, 0.8, 1.6),
    trail: [],
  });
}

function spawnMine(world) {
  const { rng } = world;
  const fromLeft = chance(rng, 0.5);
  world.mines.push({
    x: fromLeft ? -30 : VIEW.width + 30,
    // Mines drift the whole water column, down to the tide-line, so they
    // can threaten the boat as well as the hook.
    y: range(rng, SEA.topY + 30, 412),
    vx: (fromLeft ? 1 : -1) * range(rng, MINES.driftMin, MINES.driftMax),
    r: MINES.radius,
    phase: range(rng, 0, Math.PI * 2),
    pulse: range(rng, 1.4, 2.2),
  });
}

function spawnBubble(world) {
  const { rng } = world;
  const kind = pick(rng, ['magnet', 'shield', 'slow']);
  const fromLeft = chance(rng, 0.5);
  world.bubbles.push({
    kind,
    x: fromLeft ? -30 : VIEW.width + 30,
    y: range(rng, 110, 330),
    vx: (fromLeft ? 1 : -1) * range(rng, 34, 52),
    r: 16,
    phase: range(rng, 0, Math.PI * 2),
  });
}

function spawnWave(world) {
  while (world.fish.length < WAVES.fishTarget(world.wave)) spawnFish(world);
  while (world.mines.length < WAVES.mineTarget(world.wave)) spawnMine(world);
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30,
      life: range(world.rng, 0.35, 0.8),
      maxLife: 0.8,
      size: range(world.rng, 2, 5),
      color,
    });
  }
}

function popup(world, x, y, text, color) {
  // Nudge a new popup clear of any live one near it, so "+175" never prints
  // on top of another number.
  let ny = y;
  for (const p of world.popups) {
    if (Math.abs(p.x - x) < 70 && Math.abs(p.y - ny) < 24) ny -= 24;
  }
  world.popups.push({ x, y: ny, text, color, life: 1.1 });
}

function loseLife(world, reason) {
  if (world.boat.shield) {
    world.boat.shield = false;
    popup(world, world.boat.x, world.boat.y - 70, 'SHIELD!', '#7fe7ff');
    world.events.push({ type: 'shield-block' });
    return;
  }
  world.lives -= 1;
  world.combo = 0;
  world.shake = 14;
  burst(world, world.boat.x, world.boat.y - 20, '#ff5d73', 26, 260);
  world.events.push({ type: 'boat-hit', lives: world.lives });
  if (world.lives <= 0) {
    endRun(world, reason);
  } else {
    world.boat.invulnerableUntil = world.time + BOAT.invulnerableSeconds;
  }
}

function endRun(world, reason) {
  world.screen = SCREENS.OVER;
  world.over = { reason, score: world.score, wave: world.wave, catches: world.caughtTotal };
  world.best = Math.max(world.best, world.score);
  world.events.push({ type: 'game-over', score: world.score });
}

function collectBubble(world, bubble) {
  const label = { magnet: 'MAGNET HOOK!', shield: 'SHIELD UP!', slow: 'SLOW TIDE!' }[bubble.kind];
  popup(world, bubble.x, bubble.y - 24, label, '#ffd60a');
  if (bubble.kind === 'magnet') world.magnetUntil = world.time + POWERUPS.magnetSeconds;
  if (bubble.kind === 'shield') world.boat.shield = true;
  if (bubble.kind === 'slow') world.slowUntil = world.time + POWERUPS.slowSeconds;
  burst(world, bubble.x, bubble.y, '#ffd60a', 14, 160);
  world.events.push({ type: 'powerup', kind: bubble.kind });
}

function catchFish(world, fish) {
  world.combo = Math.min(world.combo + 1, COMBO_MAX);
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  const points = FISH_KINDS[fish.kind].value * world.combo;
  world.score += points;
  world.best = Math.max(world.best, world.score); // live best, not only on game over
  world.caughtTotal += 1;
  world.caughtThisWave += 1;
  popup(world, fish.x, fish.y - 26, `+${points}`, '#ffd60a');
  burst(world, fish.x, fish.y, FISH_KINDS[fish.kind].color, 12, 140);
  world.events.push({ type: 'catch', kind: fish.kind, points, combo: world.combo });
  const quota = WAVES.quota(world.wave);
  if (world.caughtThisWave >= quota) {
    const bonus = WAVES.clearBonus(world.wave);
    world.score += bonus;
    world.wave += 1;
    world.caughtThisWave = 0;
    world.banner = {
      text: `WAVE ${world.wave}`,
      sub: `Wave bonus +${bonus} — the tide quickens`,
      until: world.time + 2.2,
    };
    world.events.push({ type: 'wave', wave: world.wave, bonus });
    spawnWave(world);
  }
}

function updateHook(world, dt) {
  const hook = world.hook;
  const boat = world.boat;
  if (hook.state === 'idle') {
    hook.x = boat.x;
    hook.y = BOAT.y;
    return;
  }
  if (hook.state === 'snapped') {
    if (world.time >= hook.respawnAt) {
      hook.state = 'idle';
      hook.x = boat.x;
      hook.y = BOAT.y;
    }
    return;
  }
  // Sway grows with line length.
  const depth = (BOAT.y - hook.y) / BOAT.y;
  const swayX = Math.sin(world.time * 2.2 + hook.phase * 7) * HOOK.sway * depth;
  const lineX = boat.x + swayX;
  hook.x = lineX;

  if (hook.state === 'rising') {
    hook.y -= HOOK.riseSpeed * dt;
    const grabR = world.time < world.magnetUntil ? HOOK.magnetRadius : HOOK.grabRadius;
    // Mines eat the hook.
    for (const mine of world.mines) {
      const d = Math.hypot(mine.x - hook.x, mine.y - hook.y);
      if (d < mine.r + 10) {
        hook.state = 'snapped';
        hook.respawnAt = world.time + HOOK.respawnSeconds;
        hook.fish = null;
        world.combo = 0;
        burst(world, hook.x, hook.y, '#ff5d73', 18, 220);
        world.events.push({ type: 'mine-hook' });
        return;
      }
    }
    // Fish grab.
    for (const fish of world.fish) {
      const d = Math.hypot(fish.x - hook.x, fish.y - hook.y);
      if (d < grabR + fish.size * 0.5) {
        hook.fish = fish;
        hook.state = 'reeling';
        world.fish = world.fish.filter((f) => f !== fish);
        world.events.push({ type: 'grab', kind: fish.kind });
        return;
      }
    }
    // Bubbles are caught by the hook too.
    for (const bubble of world.bubbles) {
      const d = Math.hypot(bubble.x - hook.x, bubble.y - hook.y);
      if (d < grabR + bubble.r) {
        world.bubbles = world.bubbles.filter((b) => b !== bubble);
        collectBubble(world, bubble);
      }
    }
    if (hook.y <= SEA.topY - 14) {
      hook.state = 'reeling';
      hook.fish = null;
      world.combo = 0; // empty cast breaks the combo
      world.events.push({ type: 'empty' });
    }
    return;
  }

  if (hook.state === 'reeling') {
    hook.y += HOOK.reelSpeed * dt;
    if (hook.fish) {
      hook.fish.x = hook.x;
      hook.fish.y = hook.y + 14;
    }
    if (hook.y >= BOAT.y) {
      if (hook.fish) {
        catchFish(world, hook.fish);
        hook.fish = null;
      }
      hook.state = 'idle';
      hook.y = BOAT.y;
    }
  }
}

function updateBoat(world, dt, input) {
  const boat = world.boat;
  let dir = 0;
  if (input.left) dir -= 1;
  if (input.right) dir += 1;
  if (dir !== 0) {
    boat.x += dir * BOAT.speed * dt;
    input.mouseX = null; // keys take over from the mouse
  } else if (input.mouseX !== null) {
    const dx = input.mouseX - boat.x;
    boat.x += dx * Math.min(1, BOAT.mouseFollow * dt);
    if (Math.abs(dx) < 1) boat.x = input.mouseX;
  }
  boat.x = Math.max(BOAT.halfWidth, Math.min(VIEW.width - BOAT.halfWidth, boat.x));
}

function updateSwimmers(world, dt) {
  const slow = world.time < world.slowUntil ? POWERUPS.slowFactor : 1;
  for (const fish of world.fish) {
    fish.x += fish.vx * slow * dt;
    fish.phase += fish.bobSpeed * dt;
    fish.y += Math.sin(fish.phase) * fish.bobAmp * dt * 2;
    if (fish.baseY === 0) fish.baseY = fish.y;
    fish.trail.push({ x: fish.x, y: fish.y });
    if (fish.trail.length > 7) fish.trail.shift();
  }
  world.fish = world.fish.filter((f) => f.x > -80 && f.x < VIEW.width + 80);
  while (world.fish.length < WAVES.fishTarget(world.wave)) spawnFish(world);

  for (const mine of world.mines) {
    mine.x += mine.vx * dt;
    mine.phase += mine.pulse * dt;
    mine.y += Math.sin(mine.phase) * 14 * dt;
  }
  world.mines = world.mines.filter((m) => m.x > -60 && m.x < VIEW.width + 60);
  while (world.mines.length < WAVES.mineTarget(world.wave)) spawnMine(world);

  for (const bubble of world.bubbles) {
    bubble.x += bubble.vx * dt;
    bubble.phase += 2 * dt;
    bubble.y += Math.sin(bubble.phase) * 14 * dt;
  }
  world.bubbles = world.bubbles.filter((b) => b.x > -60 && b.x < VIEW.width + 60);

  // Boat vs mine.
  if (world.time >= world.boat.invulnerableUntil) {
    for (const mine of world.mines) {
      const d = Math.hypot(mine.x - world.boat.x, mine.y - (world.boat.y - 14));
      if (d < MINES.boatHitRadius + 8) {
        world.mines = world.mines.filter((m) => m !== mine);
        loseLife(world, 'mine');
        break;
      }
    }
  }

  // Power-up schedule.
  if (world.playTime >= world.powerupAt) {
    spawnBubble(world);
    world.powerupAt = world.playTime + POWERUPS.everySeconds;
  }
}

function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const p of world.popups) {
    p.y -= 34 * dt;
    p.life -= dt;
  }
  world.popups = world.popups.filter((p) => p.life > 0);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 40);
}

// One fixed step of the rules. Input is only read while playing.
export function updateWorld(world, dt, input) {
  world.time += dt;
  if (world.screen !== SCREENS.PLAY) {
    // The title sea still swims behind the panel.
    if (world.screen === SCREENS.TITLE) {
      updateSwimmersTitle(world, dt);
      updateParticles(world, dt);
    }
    return;
  }
  world.playTime += dt;
  updateBoat(world, dt, input);
  if (input.castQueued > 0) {
    input.castQueued = 0;
    if (world.hook.state === 'idle') {
      world.hook.state = 'rising';
      world.hook.phase = world.rng();
      world.castsTotal += 1;
      burst(world, world.boat.x, world.boat.y - 10, '#bcd2ff', 8, 120);
      world.events.push({ type: 'cast' });
    }
  }
  updateHook(world, dt);
  updateSwimmers(world, dt);
  updateParticles(world, dt);
  if (world.banner && world.time > world.banner.until) world.banner = null;
}

// Gentle ambient drift behind the title screen (no scoring, no mines hit).
function updateSwimmersTitle(world, dt) {
  if (world.fish.length < 6) spawnFish(world);
  for (const fish of world.fish) {
    fish.x += fish.vx * dt;
    fish.phase += fish.bobSpeed * dt;
    fish.y += Math.sin(fish.phase) * fish.bobAmp * dt * 2;
  }
  world.fish = world.fish.filter((f) => f.x > -80 && f.x < VIEW.width + 80);
}
