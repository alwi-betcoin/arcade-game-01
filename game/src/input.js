// VOID SALVAGE — keyboard and mouse input.
// One shared state object, updated by listeners on the window. The world
// reads it every frame; it never owns game logic itself. Mouse position
// is converted into arena coordinates (the canvas scales with CSS, so
// client pixels are mapped through the canvas bounding rect).
export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    firing: false, // mouse held, or Space held
    spaceHeld: false,
    mouseX: 480,
    mouseY: 200,
    mouseDown: false,
    // Edge-triggered presses, consumed once by the main loop each frame.
    pressedEnter: false,
    pressedR: false,
    pressedM: false,
    pressedP: false,
    pressedClick: false,
    anyKey: false,
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  function toArena(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 960,
      y: ((clientY - rect.top) / rect.height) * 540,
    };
  }

  window.addEventListener('keydown', (e) => {
    const dir = KEYMAP[e.code];
    if (dir) {
      input[dir] = true;
      e.preventDefault();
    }
    if (e.code === 'Space') {
      input.spaceHeld = true;
      input.firing = true;
      e.preventDefault();
    }
    if (e.code === 'Enter') input.pressedEnter = true;
    if (e.code === 'KeyR') input.pressedR = true;
    if (e.code === 'KeyM') input.pressedM = true;
    if (e.code === 'KeyP') input.pressedP = true;
    input.anyKey = true;
  });

  window.addEventListener('keyup', (e) => {
    const dir = KEYMAP[e.code];
    if (dir) input[dir] = false;
    if (e.code === 'Space') {
      input.spaceHeld = false;
      // The mouse may still be held; only stop firing when both are up.
      if (!input.mouseDown) input.firing = false;
    }
  });

  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
    input.firing = false;
    input.spaceHeld = false;
    input.mouseDown = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const p = toArena(e.clientX, e.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });

  canvas.addEventListener('mousedown', (e) => {
    const p = toArena(e.clientX, e.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.firing = true;
    input.pressedClick = true;
  });

  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
    // Space may still be held; only stop firing when both are up.
    if (!input.spaceHeld) input.firing = false;
  });

  // The main loop calls this after each frame so edge presses fire once.
  input.consumeEdges = function consumeEdges() {
    input.pressedEnter = false;
    input.pressedR = false;
    input.pressedM = false;
    input.pressedP = false;
    input.pressedClick = false;
    input.anyKey = false;
  };

  return input;
}
