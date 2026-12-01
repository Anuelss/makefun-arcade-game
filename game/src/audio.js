// ASTRO ANGLER — synthesized sound. No audio files: every blip is an
// oscillator through a gain envelope, built when the player first gestures
// (browsers need a gesture before audio may start).
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    master: null,
  };

  function ensure() {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return audio.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio.ctx = new AC();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.22;
    audio.master.connect(audio.ctx.destination);
    return audio.ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (audio.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (audio.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Deterministic hash noise (no Math.random in game code): a burst still
    // sounds like a burst, and the same call always makes the same one.
    for (let i = 0; i < len; i += 1) {
      const h = Math.sin(i * 12.9898) * 43758.5453;
      data[i] = ((h - Math.floor(h)) * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    src.start(t0);
  }

  const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];

  audio.playEvent = (event) => {
    if (audio.muted && event.type !== 'unmute') return;
    switch (event.type) {
      case 'start':
        tone(392, 0.12, 'triangle', 0.5);
        setTimeout(() => tone(523.25, 0.14, 'triangle', 0.5), 90);
        setTimeout(() => tone(659.25, 0.2, 'triangle', 0.5), 180);
        break;
      case 'cast':
        tone(300, 0.18, 'sine', 0.4, 720);
        break;
      case 'grab':
        tone(740, 0.08, 'square', 0.22);
        break;
      case 'catch': {
        const step = Math.min(event.combo || 1, 8) - 1;
        tone(scale[step], 0.16, 'triangle', 0.55);
        setTimeout(() => tone(scale[step] * 1.5, 0.2, 'triangle', 0.4), 70);
        break;
      }
      case 'empty':
        tone(220, 0.16, 'sine', 0.3, 140);
        break;
      case 'mine-hook':
        noise(0.25, 0.5, 900);
        tone(160, 0.25, 'sawtooth', 0.35, 60);
        break;
      case 'boat-hit':
        noise(0.4, 0.7, 600);
        tone(110, 0.4, 'sawtooth', 0.5, 45);
        break;
      case 'shield-block':
        tone(880, 0.12, 'triangle', 0.4, 1320);
        break;
      case 'powerup':
        tone(659.25, 0.1, 'triangle', 0.45);
        setTimeout(() => tone(987.77, 0.16, 'triangle', 0.45), 80);
        break;
      case 'wave':
        tone(392, 0.14, 'triangle', 0.5);
        setTimeout(() => tone(523.25, 0.14, 'triangle', 0.5), 110);
        setTimeout(() => tone(783.99, 0.24, 'triangle', 0.5), 220);
        break;
      case 'game-over':
        tone(392, 0.3, 'triangle', 0.45, 370);
        setTimeout(() => tone(311, 0.3, 'triangle', 0.45, 294), 240);
        setTimeout(() => tone(233, 0.55, 'triangle', 0.5, 220), 480);
        break;
      default:
        break;
    }
  };

  audio.toggleMute = () => {
    audio.muted = !audio.muted;
    if (!audio.muted) ensure();
    return audio.muted;
  };

  audio.unlock = () => ensure();
  return audio;
}
