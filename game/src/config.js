// Sky Courier tuning: every number the flight model and missions share.
export const WORLD = {
  size: 9000,            // metres, square island centred on origin
  runway: { x: 0, z: -2600, length: 900, width: 72, heading: 0 },
  ceiling: 900,
  gravity: 9.81,
};
export const PLANE = {
  stallSpeed: 26,        // m/s, below this the nose drops
  cruiseSpeed: 62,
  maxSpeed: 118,
  minSpeed: 12,
  turnRate: 0.62,        // rad/s at full bank
  pitchRate: 0.55,
  fuelBurn: 0.55,        // percent per second at full throttle
  startFuel: 100,
};
export const MISSIONS = [
  { name: 'Morning Post', rings: 6, par: 150, wind: 2, reward: 600, brief: 'Six rings over the river, then land back home.' },
  { name: 'Hill Letters', rings: 8, par: 180, wind: 5, reward: 900, brief: 'Thread the ridge rings. Watch the gusts.' },
  { name: 'Dusk Parcels', rings: 10, par: 210, wind: 8, reward: 1400, brief: 'Ten rings at dusk. Fuel is tight, fly smooth.' },
  { name: 'Storm Courier', rings: 12, par: 240, wind: 12, reward: 2200, brief: 'Twelve rings in a crosswind. Land gentle.' },
];
export const COLORS = {
  skyTop: '#3d7dc4', skyMid: '#79b5d9', skyLow: '#cfe8f2',
  duskTop: '#2c3e70', duskMid: '#7a5a8c', duskLow: '#f2a65a',
  ring: '#ffd23f', ringDone: '#57cc99', ringNext: '#ff8c42',
  ink: '#10222e', panel: 'rgba(10,26,38,0.72)', brass: '#e8b34b',
};
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
export function headingDeg(rad) {
  let d = Math.round(rad * 180 / Math.PI) % 360;
  if (d < 0) d += 360;
  return d;
}
export function compass(rad) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(headingDeg(rad) / 45) % 8];
}
// Deterministic hash so terrain, trees and towns are identical every flight.
export function hash2(x, z) {
  let h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
