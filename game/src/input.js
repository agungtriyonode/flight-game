// Input for NUSA RUN: one job, keyboard + mouse state the game reads each frame.
// Keys: W/S or Up/Down throttle, A/D or Left/Right pitch, Space flaps, B brake,
// P pause, M mute, R restart, Enter confirm. Mouse: click buttons on the menus.

/** Fresh input state: all keys up, no mouse position yet. */
export function newInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    // Per-frame edge triggers, consumed by the game loop.
    pressed: new Set(),
  };
}

const KEYMAP = {
  ArrowUp: 'throttleUp',
  KeyW: 'throttleUp',
  ArrowDown: 'throttleDown',
  KeyS: 'throttleDown',
  ArrowLeft: 'pitchDown',
  KeyA: 'pitchDown',
  ArrowRight: 'pitchUp',
  KeyD: 'pitchUp',
  Space: 'flaps',
  KeyB: 'brake',
  KeyP: 'pause',
  KeyM: 'mute',
  KeyR: 'restart',
  Enter: 'confirm',
  Escape: 'menu',
};

/** Wire the listeners onto the window. Returns a cleanup function. */
export function attachInput(input, canvas) {
  const down = (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!input.keys.has(action)) input.pressed.add(action);
    input.keys.add(action);
  };
  const up = (e) => {
    const action = KEYMAP[e.code];
    if (action) input.keys.delete(action);
  };
  const move = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  };
  const click = (e) => {
    move(e);
    input.mouse.clicked = true;
    input.mouse.clickX = input.mouse.x;
    input.mouse.clickY = input.mouse.y;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', move);
  canvas.addEventListener('click', click);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    canvas.removeEventListener('mousemove', move);
    canvas.removeEventListener('click', click);
  };
}

/** The held flight controls for this frame, from the key set. */
export function flightControls(input) {
  return {
    throttleUp: input.keys.has('throttleUp'),
    throttleDown: input.keys.has('throttleDown'),
    pitchUp: input.keys.has('pitchUp'),
    pitchDown: input.keys.has('pitchDown'),
    flaps: input.keys.has('flaps'),
    brake: input.keys.has('brake'),
  };
}

/** Was `action` pressed since the last frame? Consumes the edge. */
export function wasPressed(input, action) {
  const hit = input.pressed.has(action);
  input.pressed.delete(action);
  return hit;
}

/** Clear one-frame edges and clicks at the end of a frame. */
export function endFrameInput(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}

/** Is the mouse inside the rectangle and was it clicked this frame? */
export function buttonHit(input, x, y, w, h) {
  if (!input.mouse.clicked) return false;
  const { clickX, clickY } = input.mouse;
  return clickX >= x && clickX <= x + w && clickY >= y && clickY <= y + h;
}

/** Is the mouse hovering the rectangle? */
export function buttonHover(input, x, y, w, h) {
  const { x: mx, y: my } = input.mouse;
  return mx >= x && mx <= x + w && my >= y && my <= y + h;
}
