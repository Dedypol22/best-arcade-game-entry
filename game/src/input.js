// input.js — keyboard + mouse state: WASD/arrows move, mouse aims,
// hold mouse (or J) fires, Space/Shift dashes, E or right-click is the
// Nova bomb, 1–3 pick upgrade cards, P pauses, M mutes, R restarts.

export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 900,
    mouseY: 360,
    mouseDown: false,
    rightDown: false,
    pressed: new Set(),
    clicked: null,
    moveX: 0,
    moveY: 0,
    firing: false,
  };

  function toCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    return { x, y };
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvasCoords(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvasCoords(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    if (event.button === 0) {
      input.mouseDown = true;
      input.clicked = { x: p.x, y: p.y, button: 0 };
    }
    if (event.button === 2) {
      input.rightDown = true;
      input.pressed.add('rightclick');
    }
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) input.mouseDown = false;
    if (event.button === 2) input.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

export function pollInput(input) {
  let mx = 0;
  let my = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) mx -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) mx += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) my -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) my += 1;
  const len = Math.hypot(mx, my) || 1;
  input.moveX = mx / len;
  input.moveY = my / len;
  input.firing = input.mouseDown || input.keys.has('j');
  return input;
}

export function wasPressed(input, key) {
  return input.pressed.has(key);
}

export function consumeFrameInput(input) {
  input.pressed.clear();
  input.clicked = null;
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
