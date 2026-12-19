// The island: height field, river, fields, towns, trees and ring courses.
import { WORLD, hash2, seeded, clamp } from './config.js';

// Rolling hills, flattened near the runway and carved by a winding river.
export function terrainHeight(x, z) {
  const d = Math.hypot(x, z + 2600);
  const flat = clamp((d - 700) / 1600, 0, 1);
  let h = 46 * Math.sin(x * 0.00042 + 1.7) * Math.cos(z * 0.00038)
        + 30 * Math.sin(x * 0.0011 - z * 0.0007)
        + 14 * Math.sin(x * 0.0031) * Math.sin(z * 0.0027 + 2.0);
  h = Math.max(0, h + 34) * flat;
  const riverX = 900 * Math.sin(z * 0.00045) - 500;
  const rd = Math.abs(x - riverX);
  if (rd < 260) h *= clamp(rd / 260, 0.04, 1);
  const edge = clamp((WORLD.size / 2 - Math.max(Math.abs(x), Math.abs(z))) / 900, 0, 1);
  return h * edge;
}
export function riverCenterX(z) { return 900 * Math.sin(z * 0.00045) - 500; }
export function isWater(x, z) { return Math.abs(x - riverCenterX(z)) < 95 && terrainHeight(x, z) < 6; }

// Patch colour: fields near the valley, forest on slopes, rock up high.
export function patchColor(x, z, h) {
  if (isWater(x, z)) return '#3e7cb1';
  const n = hash2(Math.floor(x / 300), Math.floor(z / 300));
  if (h > 95) return n > 0.5 ? '#8d99ae' : '#7c8a9e';
  if (h > 55) return n > 0.45 ? '#4a7c59' : '#3e6b4f';
  const fields = ['#7fb069', '#a7c957', '#dde5b6', '#90be6d', '#f4d35e', '#6a994e'];
  return fields[Math.floor(n * fields.length) % fields.length];
}

// Fixed scenery placed once: pine trees, farmhouses, a lighthouse, windmills.
export function buildScenery() {
  const rnd = seeded(20261219);
  const trees = [], houses = [], mills = [];
  for (let i = 0; i < 900; i++) {
    const x = (rnd() - 0.5) * 8200, z = (rnd() - 0.5) * 8200;
    const h = terrainHeight(x, z);
    if (h < 3 || isWater(x, z)) continue;
    if (Math.abs(x) < 160 && z > -3300 && z < -1800) continue; // runway clear
    trees.push({ x, z, h, s: 0.8 + rnd() * 0.9, tone: rnd() });
  }
  const towns = [[-1500, -900], [1700, 300], [-700, 2100], [2300, -1900], [-2600, 600]];
  for (const [tx, tz] of towns) {
    for (let i = 0; i < 26; i++) {
      const x = tx + (rnd() - 0.5) * 620, z = tz + (rnd() - 0.5) * 620;
      houses.push({ x, z, h: terrainHeight(x, z), w: 26 + rnd() * 30, tall: 16 + rnd() * 26, tone: rnd(), roof: rnd() });
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = -2800 + i * 880 + rnd() * 300, z = 1500 + Math.sin(i * 1.7) * 900;
    mills.push({ x, z, h: terrainHeight(x, z), phase: rnd() * 6.28 });
  }
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    clouds.push({ x: (rnd() - 0.5) * 11000, z: (rnd() - 0.5) * 11000, y: 420 + rnd() * 320, s: 130 + rnd() * 260, drift: 2 + rnd() * 4 });
  }
  return { trees, houses, mills, clouds, lighthouse: { x: 3400, z: -3200, h: terrainHeight(3400, -3200) } };
}

// A ring course: a smooth loop out over the island and back to the runway.
export function buildCourse(mission, index) {
  const rnd = seeded(7700 + index * 131);
  const rings = [];
  const cx = (rnd() - 0.5) * 1200, cz = 200 + rnd() * 600;
  const radius = 1500 + index * 260;
  for (let i = 0; i < mission.rings; i++) {
    const t = i / mission.rings;
    const a = -Math.PI / 2 + t * Math.PI * 2;
    const x = cx + Math.cos(a) * radius * (0.85 + 0.3 * Math.sin(t * 9 + index));
    const z = cz + Math.sin(a) * radius;
    const y = clamp(terrainHeight(x, z) + 150 + 90 * Math.sin(t * 12.6 + index * 2), 130, 520);
    rings.push({ x, y, z, r: 42 - index * 3, done: false, pulse: rnd() * 6.28 });
  }
  return rings;
}
export function runwayPoint(t) {
  // t from 0 (threshold) to 1 (far end), plus a lateral offset in metres.
  return { x: WORLD.runway.x, z: WORLD.runway.z - WORLD.runway.length / 2 + t * WORLD.runway.length };
}
export function onRunway(x, z) {
  return Math.abs(x - WORLD.runway.x) < WORLD.runway.width / 2 + 6 &&
         Math.abs(z - WORLD.runway.z) < WORLD.runway.length / 2 + 30;
}
