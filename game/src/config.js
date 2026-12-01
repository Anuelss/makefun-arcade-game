// ASTRO ANGLER — tuning and constants. One place for every number the
// designers (world, render) share, so a balance change never needs a hunt.
export const VIEW = { width: 1280, height: 480 };

export const SEA = {
  // The tide-line the boat sails on; the sky-sea above it is where fish swim.
  surfaceY: 428,
  // Fish stay between these depths.
  topY: 64,
  bottomY: 400,
};

export const BOAT = {
  speed: 560, // px per second, keyboard
  mouseFollow: 14, // lerp rate toward the mouse x
  halfWidth: 34,
  y: 440,
  // Brief invulnerability after a mine hit, in seconds.
  invulnerableSeconds: 2,
};

export const HOOK = {
  riseSpeed: 680,
  reelSpeed: 560,
  // How close a fish must be to be grabbed (multiplied by magnet).
  grabRadius: 26,
  magnetRadius: 58,
  // Line snap pause after a mine eats the hook.
  respawnSeconds: 0.6,
  sway: 26, // px of sideways sway at full line length
};

export const LIVES_START = 3;

// Fish kinds: value, speed range, size, colour, behaviour.
export const FISH_KINDS = {
  minnow: { value: 10, speedMin: 70, speedMax: 120, size: 15, color: '#7fe7ff', trail: '#2fb7d9' },
  carp: { value: 25, speedMin: 100, speedMax: 170, size: 21, color: '#ffb347', trail: '#ff8c42' },
  eel: { value: 50, speedMin: 170, speedMax: 250, size: 17, color: '#c77dff', trail: '#9d4edd', zigzag: true },
  koi: { value: 100, speedMin: 55, speedMax: 85, size: 30, color: '#ffd60a', trail: '#ffea70' },
};

export const MINES = {
  // Drift speed of a void mine, px per second.
  driftMin: 12,
  driftMax: 34,
  radius: 17,
  // Boat hit radius is a little forgiving.
  boatHitRadius: 30,
};

export const WAVES = {
  // Catches needed to clear wave n.
  quota: (wave) => 5 + wave,
  // Fish alive at once, by wave.
  fishTarget: (wave) => Math.min(4 + wave, 12),
  // Mines alive at once, by wave.
  mineTarget: (wave) => Math.min(1 + Math.floor(wave / 2), 6),
  // Wave clear bonus.
  clearBonus: (wave) => 50 * wave,
  // Speed multiplier for fish, by wave.
  fishSpeed: (wave) => 1 + (wave - 1) * 0.09,
};

export const COMBO_MAX = 8;

export const POWERUPS = {
  // Seconds between power-up bubbles.
  everySeconds: 18,
  magnetSeconds: 15,
  shieldSeconds: 9999, // shield lasts until it absorbs one hit
  slowSeconds: 8,
  slowFactor: 0.55,
};

export const COLORS = {
  skyTop: '#0b1030',
  skyMid: '#1b2a5e',
  skyBottom: '#274b73',
  seaDeep: '#0a1a33',
  star: '#eaf6ff',
  moon: '#ffe9a8',
  hud: '#ffffff',
  hudDim: '#bcd2ff',
  accent: '#ffd60a',
  danger: '#ff5d73',
  panel: 'rgba(6, 12, 34, 0.82)',
  panelEdge: '#4d6fd1',
};
