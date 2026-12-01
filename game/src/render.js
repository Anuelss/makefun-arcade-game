// ASTRO ANGLER — everything the player sees. One canvas, no images: the
// boat, the fish, the mines and the sky are all drawn from the world state.
import { BOAT, COLORS, FISH_KINDS, HOOK, LIVES_START, SEA, VIEW } from './config.js';
import { SCREENS } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align = 'center') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, SEA.surfaceY);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, SEA.surfaceY + 2);
  // Nebula wash.
  for (const n of world.nebulae) {
    const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, n.hue + '55');
    rg.addColorStop(1, n.hue + '00');
    ctx.fillStyle = rg;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  // Twinkling stars.
  for (const s of world.stars) {
    const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(world.time * s.speed + s.phase));
    ctx.globalAlpha = a;
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // The moon, with a halo.
  const m = world.moon;
  const halo = ctx.createRadialGradient(m.x, m.y, m.r * 0.5, m.x, m.y, m.r * 2.4);
  halo.addColorStop(0, 'rgba(255, 233, 168, 0.25)');
  halo.addColorStop(1, 'rgba(255, 233, 168, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(m.x - m.r * 2.4, m.y - m.r * 2.4, m.r * 4.8, m.r * 4.8);
  ctx.fillStyle = COLORS.moon;
  ctx.beginPath();
  ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 178, 94, 0.55)';
  ctx.beginPath();
  ctx.arc(m.x - 10, m.y - 6, 7, 0, Math.PI * 2);
  ctx.arc(m.x + 9, m.y + 10, 5, 0, Math.PI * 2);
  ctx.fill();
  // The deep sea below the tide-line.
  const sea = ctx.createLinearGradient(0, SEA.surfaceY, 0, VIEW.height);
  sea.addColorStop(0, '#123a5c');
  sea.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, SEA.surfaceY, VIEW.width, VIEW.height - SEA.surfaceY);
  // Tide-line shimmer.
  ctx.strokeStyle = 'rgba(190, 220, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 16) {
    const y = SEA.surfaceY + Math.sin(x * 0.02 + world.time * 1.6) * 3;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawFish(ctx, fish) {
  const def = FISH_KINDS[fish.kind];
  const dir = fish.vx >= 0 ? 1 : -1;
  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.scale(dir, 1);
  // Comet trail.
  ctx.strokeStyle = def.trail;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-fish.size * 0.8, 0);
  for (let i = 0; i < fish.trail.length; i += 1) {
    const t = fish.trail[i];
    ctx.lineTo((t.x - fish.x) * dir, (t.y - fish.y) * 0.9);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Body.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  if (fish.kind === 'eel') {
    ctx.ellipse(0, 0, fish.size * 1.7, fish.size * 0.42, 0, 0, Math.PI * 2);
  } else if (fish.kind === 'koi') {
    ctx.ellipse(0, 0, fish.size * 1.25, fish.size * 0.72, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(0, 0, fish.size, fish.size * 0.62, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  // Tail fin.
  ctx.beginPath();
  ctx.moveTo(-fish.size * 0.8, 0);
  ctx.lineTo(-fish.size * 1.6, -fish.size * 0.55);
  ctx.lineTo(-fish.size * 1.6, fish.size * 0.55);
  ctx.closePath();
  ctx.fill();
  // Fin on top for carp and koi.
  if (fish.kind === 'carp' || fish.kind === 'koi') {
    ctx.beginPath();
    ctx.moveTo(-4, -fish.size * 0.55);
    ctx.lineTo(4, -fish.size * 1.05);
    ctx.lineTo(10, -fish.size * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#0b1030';
  ctx.beginPath();
  ctx.arc(fish.size * 0.45, -fish.size * 0.14, Math.max(2, fish.size * 0.14), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(fish.size * 0.45 + 1, -fish.size * 0.14 - 1, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, mine) {
  const pulse = 1 + 0.12 * Math.sin(mine.phase * 2);
  ctx.save();
  ctx.translate(mine.x, mine.y);
  ctx.scale(pulse, pulse);
  // Spikes.
  ctx.strokeStyle = '#8d99b5';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + mine.phase * 0.15;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * mine.r * 0.7, Math.sin(a) * mine.r * 0.7);
    ctx.lineTo(Math.cos(a) * (mine.r + 9), Math.sin(a) * (mine.r + 9));
    ctx.stroke();
  }
  // Body.
  const g = ctx.createRadialGradient(-5, -6, 2, 0, 0, mine.r);
  g.addColorStop(0, '#5a6b8c');
  g.addColorStop(1, '#232c44');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, mine.r, 0, Math.PI * 2);
  ctx.fill();
  // Hot core.
  const core = 0.5 + 0.5 * Math.sin(mine.phase * 2);
  ctx.fillStyle = core > 0.5 ? '#ff5d73' : '#ff8fa0';
  ctx.beginPath();
  ctx.arc(0, 0, mine.r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBubble(ctx, bubble) {
  ctx.save();
  ctx.translate(bubble.x, bubble.y + Math.sin(bubble.phase) * 3);
  ctx.strokeStyle = 'rgba(255, 214, 10, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.fillStyle = 'rgba(255, 214, 10, 0.18)';
  ctx.beginPath();
  ctx.arc(0, 0, bubble.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const glyph = { magnet: 'U', shield: 'S', slow: '~' }[bubble.kind];
  text(ctx, glyph, 0, 1, 'bold 17px "Trebuchet MS", Verdana, sans-serif', '#ffd60a');
  ctx.restore();
}

function drawBoat(ctx, world) {
  const boat = world.boat;
  const blink = world.time < boat.invulnerableUntil && Math.floor(world.time * 10) % 2 === 0;
  ctx.save();
  ctx.translate(boat.x, boat.y);
  if (blink) ctx.globalAlpha = 0.35;
  // Shield ring.
  if (boat.shield) {
    ctx.strokeStyle = 'rgba(127, 231, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -18, 46, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Hull.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(-34, -12);
  ctx.lineTo(34, -12);
  ctx.lineTo(24, 8);
  ctx.lineTo(-24, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9743c';
  ctx.fillRect(-34, -14, 68, 5);
  // Mast + lantern.
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(0, -52);
  ctx.stroke();
  const glow = ctx.createRadialGradient(0, -58, 2, 0, -58, 26);
  glow.addColorStop(0, 'rgba(255, 214, 10, 0.85)');
  glow.addColorStop(1, 'rgba(255, 214, 10, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-26, -84, 52, 52);
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.arc(0, -58, 7, 0, Math.PI * 2);
  ctx.fill();
  // Pip the angler: hat + shoulders.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(-8, -24, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f6db3';
  ctx.beginPath();
  ctx.moveTo(-18, -28);
  ctx.lineTo(2, -28);
  ctx.lineTo(-8, -42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f6db3';
  ctx.beginPath();
  ctx.arc(-8, -12, 9, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

function drawHook(ctx, world) {
  const hook = world.hook;
  const boat = world.boat;
  if (hook.state === 'idle' || hook.state === 'snapped') return;
  const depth = (BOAT.y - hook.y) / BOAT.y;
  const swayX = Math.sin(world.time * 2.2 + (hook.phase || 0) * 7) * HOOK.sway * depth;
  const lineTopX = boat.x + swayX * 0.2;
  // Line from the mast tip to the hook.
  ctx.strokeStyle = 'rgba(220, 232, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lineTopX, boat.y - 52);
  ctx.lineTo(hook.x, hook.y);
  ctx.stroke();
  // The hook itself.
  ctx.strokeStyle = '#ffd60a';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hook.x, hook.y - 8);
  ctx.lineTo(hook.x, hook.y + 4);
  ctx.arc(hook.x - 4, hook.y + 4, 7, 0, Math.PI * 0.9, false);
  ctx.stroke();
  // A fish on the hook rides just below it.
  if (hook.fish) drawFish(ctx, { ...hook.fish, x: hook.x, y: hook.y + 16, vx: 0, trail: [] });
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const p of world.popups) {
    ctx.globalAlpha = Math.min(1, p.life);
    text(ctx, p.text, p.x, p.y, 'bold 20px "Trebuchet MS", Verdana, sans-serif', p.color);
  }
  ctx.globalAlpha = 1;
}

// The HUD: score at the top, lives in a corner, wave in the other corner.
function drawHud(ctx, world) {
  const pad = (n, w) => String(n).padStart(w, '0');
  // Score, top centre.
  text(ctx, `SCORE ${pad(world.score, 6)}`, VIEW.width / 2, 26, 'bold 30px "Trebuchet MS", Verdana, sans-serif', COLORS.hud);
  const sub = world.combo > 1
    ? `COMBO x${world.combo}  ·  BEST ${pad(world.best, 6)}`
    : `BEST ${pad(world.best, 6)}`;
  text(ctx, sub, VIEW.width / 2, 52, 'bold 14px "Trebuchet MS", Verdana, sans-serif', COLORS.hudDim);
  // Wave quota progress, under the score.
  const quota = 5 + world.wave;
  const caught = Math.min(world.caughtThisWave, quota);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  roundRect(ctx, VIEW.width / 2 - 70, 64, 140, 7, 3.5);
  ctx.fill();
  ctx.fillStyle = COLORS.accent;
  roundRect(ctx, VIEW.width / 2 - 70, 64, 140 * (caught / quota), 7, 3.5);
  ctx.fill();
  text(ctx, `WAVE CATCH ${caught}/${quota}`, VIEW.width / 2, 82, 'bold 11px "Trebuchet MS", Verdana, sans-serif', COLORS.hudDim);
  // Lives, top left.
  text(ctx, 'LIVES', 24, 22, 'bold 13px "Trebuchet MS", Verdana, sans-serif', COLORS.hudDim, 'left');
  for (let i = 0; i < LIVES_START; i += 1) {
    const x = 34 + i * 30;
    const y = 42;
    ctx.strokeStyle = i < world.lives ? '#ffd60a' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.stroke();
    if (i < world.lives) {
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Active power-ups under the lives.
  let py = 66;
  if (world.time < world.magnetUntil) {
    text(ctx, `MAGNET ${Math.ceil(world.magnetUntil - world.time)}s`, 24, py, 'bold 12px "Trebuchet MS", Verdana, sans-serif', '#ffd60a', 'left');
    py += 18;
  }
  if (world.boat.shield) {
    text(ctx, 'SHIELD', 24, py, 'bold 12px "Trebuchet MS", Verdana, sans-serif', '#7fe7ff', 'left');
    py += 18;
  }
  if (world.time < world.slowUntil) {
    text(ctx, `SLOW ${Math.ceil(world.slowUntil - world.time)}s`, 24, py, 'bold 12px "Trebuchet MS", Verdana, sans-serif', '#b8ff9e', 'left');
  }
  // Wave, top right.
  text(ctx, `WAVE ${world.wave}`, VIEW.width - 24, 26, 'bold 30px "Trebuchet MS", Verdana, sans-serif', COLORS.hud, 'right');
  text(ctx, 'M mute · P pause', VIEW.width - 24, 52, 'bold 12px "Trebuchet MS", Verdana, sans-serif', COLORS.hudDim, 'right');
  // Early hint, bottom centre.
  if (world.time < world.hintUntil) {
    ctx.globalAlpha = Math.min(1, (world.hintUntil - world.time) / 1.5);
    text(ctx, 'Move: mouse or A / D   ·   Cast: click or Space', VIEW.width / 2, VIEW.height - 16, 'bold 14px "Trebuchet MS", Verdana, sans-serif', COLORS.hudDim);
    ctx.globalAlpha = 1;
  }
  // Wave banner.
  if (world.banner) {
    ctx.fillStyle = COLORS.panel;
    roundRect(ctx, VIEW.width / 2 - 230, 150, 460, 84, 12);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, world.banner.text, VIEW.width / 2, 178, 'bold 34px "Trebuchet MS", Verdana, sans-serif', COLORS.accent);
    text(ctx, world.banner.sub, VIEW.width / 2, 210, 'bold 15px "Trebuchet MS", Verdana, sans-serif', COLORS.hud);
  }
}

function drawPanel(ctx, lines) {
  // lines: [{ text, font, color, y }] — a centred dark panel.
  const w = 620;
  const h = lines[lines.length - 1].y + 34;
  const x = VIEW.width / 2 - w / 2;
  const y = VIEW.height / 2 - h / 2;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const line of lines) {
    text(ctx, line.text, VIEW.width / 2, y + line.y, line.font, line.color);
  }
}

function drawTitle(ctx, world) {
  drawPanel(ctx, [
    { text: 'ASTRO ANGLER', y: 42, font: 'bold 52px "Trebuchet MS", Verdana, sans-serif', color: COLORS.accent },
    { text: 'Hook the stars — dodge the mines', y: 82, font: 'bold 19px "Trebuchet MS", Verdana, sans-serif', color: COLORS.hud },
    { text: 'Move the boat with the mouse or A / D. Click or Space to cast the hook.', y: 122, font: '15px "Trebuchet MS", Verdana, sans-serif', color: COLORS.hudDim },
    { text: 'Catch fish for points — chain catches for a combo up to x8.', y: 146, font: '15px "Trebuchet MS", Verdana, sans-serif', color: COLORS.hudDim },
    { text: 'Mines eat your hook and sink your boat. Three reels, then the tide wins.', y: 170, font: '15px "Trebuchet MS", Verdana, sans-serif', color: COLORS.hudDim },
    { text: 'PRESS SPACE OR CLICK TO CAST OFF', y: 214, font: 'bold 19px "Trebuchet MS", Verdana, sans-serif', color: '#ffffff' },
    { text: 'An original game built for make.fun — no network, no libraries', y: 246, font: '12px "Trebuchet MS", Verdana, sans-serif', color: COLORS.hudDim },
  ]);
}

function drawPaused(ctx) {
  drawPanel(ctx, [
    { text: 'PAUSED', y: 42, font: 'bold 40px "Trebuchet MS", Verdana, sans-serif', color: COLORS.hud },
    { text: 'The stars wait for no one — except now. Press P to keep fishing.', y: 84, font: '16px "Trebuchet MS", Verdana, sans-serif', color: COLORS.hudDim },
  ]);
}

function drawOver(ctx, world) {
  const over = world.over;
  const score = over ? over.score : world.score;
  drawPanel(ctx, [
    { text: 'THE TIDE TAKES YOU', y: 42, font: 'bold 40px "Trebuchet MS", Verdana, sans-serif', color: COLORS.danger },
    { text: `FINAL SCORE  ${score.toLocaleString('en-US')}`, y: 90, font: 'bold 30px "Trebuchet MS", Verdana, sans-serif', color: COLORS.accent },
    { text: `Wave ${over ? over.wave : world.wave}  ·  ${over ? over.catches : world.caughtTotal} catches  ·  Best combo x${world.bestCombo}`, y: 126, font: '16px "Trebuchet MS", Verdana, sans-serif', color: COLORS.hud },
    { text: `Best this session: ${world.best.toLocaleString('en-US')}`, y: 152, font: '15px "Trebuchet MS", Verdana, sans-serif', color: COLORS.hudDim },
    { text: 'PRESS SPACE TO CAST AGAIN', y: 196, font: 'bold 19px "Trebuchet MS", Verdana, sans-serif', color: '#ffffff' },
  ]);
}

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    // Deterministic wobble (no Math.random in game code): the shake decays
    // with time and the offset comes from the clock, not a dice roll.
    const wob = world.shake;
    ctx.translate(Math.sin(world.time * 91.7) * wob * 0.6, Math.cos(world.time * 113.3) * wob * 0.6);
  }
  drawSky(ctx, world);
  for (const fish of world.fish) drawFish(ctx, fish);
  for (const mine of world.mines) drawMine(ctx, mine);
  for (const bubble of world.bubbles) drawBubble(ctx, bubble);
  drawBoat(ctx, world);
  drawHook(ctx, world);
  drawParticles(ctx, world);
  if (world.screen === SCREENS.PLAY || world.screen === SCREENS.PAUSED) drawHud(ctx, world);
  if (world.screen === SCREENS.TITLE) drawTitle(ctx, world);
  if (world.screen === SCREENS.PAUSED) drawPaused(ctx);
  if (world.screen === SCREENS.OVER) drawOver(ctx, world);
  ctx.restore();
}
