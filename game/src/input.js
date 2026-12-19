// Keyboard and mouse: arrows/WASD steer, Shift/Ctrl throttle, mouse aims.
export function makeInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false, down: false };
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.key.toLowerCase());
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', () => { mouse.down = true; });
  addEventListener('pointerup', () => { mouse.down = false; });
  return {
    keys, mouse,
    read() {
      let pitch = 0, roll = 0, throttleDelta = 0;
      if (keys.has('arrowup') || keys.has('w')) pitch += 1;
      if (keys.has('arrowdown') || keys.has('s')) pitch -= 1;
      if (keys.has('arrowleft') || keys.has('a')) roll -= 1;
      if (keys.has('arrowright') || keys.has('d')) roll += 1;
      if (keys.has('shift')) throttleDelta += 1;
      if (keys.has('control') || keys.has('c')) throttleDelta -= 1;
      if (mouse.active && pitch === 0 && roll === 0) {
        roll = Math.max(-1, Math.min(1, mouse.x * 1.4));
        pitch = Math.max(-1, Math.min(1, -mouse.y * 1.2));
      }
      return { pitch, roll, throttleDelta, brake: keys.has('b') || keys.has(' ') };
    },
    pressed(key) { return keys.has(key); },
  };
}
