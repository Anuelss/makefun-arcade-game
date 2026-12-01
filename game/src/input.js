// ASTRO ANGLER — keyboard and mouse input. The game reads this, never the
// DOM events directly, so playtests can drive it and shots can script it.
export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    // Mouse x in game coordinates (null until the mouse moves).
    mouseX: null,
    mouseY: null,
    // Cast requests queued by click / Space (consumed by world.update).
    castQueued: 0,
    // One-shot keys consumed by main.js (pause, mute, restart).
    pressed: new Set(),
    // True while any key is held, so the title screen can wake on keydown.
    anyKey: false,
  };

  const keyName = (e) => e.code;

  function onKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(keyName(e));
    input.anyKey = true;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
    if (e.code === 'Space') input.castQueued += 1;
  }

  function onKeyUp(e) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
    input.anyKey = false;
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    input.mouseX = (e.clientX - rect.left) * scaleX;
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  }

  function onMouseDown(e) {
    if (e.button !== 0) return;
    onMouseMove(e);
    input.castQueued += 1;
  }

  function onBlur() {
    input.left = false;
    input.right = false;
  }

  canvas.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.tabIndex = 0;
  window.addEventListener('blur', onBlur);

  input.destroy = () => {
    canvas.removeEventListener('keydown', onKeyDown);
    canvas.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('blur', onBlur);
  };
  return input;
}
