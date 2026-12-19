// Flight model: throttle, lift, stall, banked turns, wind, fuel and damage.
import { PLANE, WORLD, clamp, wrapAngle } from './config.js';
import { terrainHeight, onRunway } from './world.js';

export function newFlight() {
  return {
    x: 0, y: 4, z: WORLD.runway.z - 380, heading: 0, pitch: 0, roll: 0,
    speed: 0, throttle: 0, vy: 0, fuel: PLANE.startFuel, damage: 0,
    airborne: false, crashed: false, landed: false, stall: false,
    prop: 0, shake: 0, groundRoll: 0,
  };
}

// input: {pitch -1..1, roll -1..1, throttleDelta, brake}
export function stepFlight(f, input, dt, wind, time) {
  if (f.crashed) return 'crashed';
  f.throttle = clamp(f.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  if (f.fuel <= 0) f.throttle = 0;
  f.fuel = Math.max(0, f.fuel - f.throttle * PLANE.fuelBurn * dt);

  const authority = clamp(f.speed / PLANE.cruiseSpeed, 0.25, 1.15);
  f.roll += (input.roll * 1.05 - f.roll) * Math.min(1, dt * 3.2);
  f.pitch += (input.pitch * 0.52 - f.pitch) * Math.min(1, dt * 2.6);
  f.stall = f.airborne && f.speed < PLANE.stallSpeed;
  if (f.stall) f.pitch -= dt * 0.7;                       // nose drops in a stall
  f.heading = wrapAngle(f.heading + Math.sin(f.roll) * PLANE.turnRate * authority * dt * (f.airborne ? 1 : 0.25));

  // Engine thrust against drag; climbing bleeds speed, diving gains it.
  const thrust = f.throttle * 26;
  const drag = 0.0035 * f.speed * f.speed + 1.2;
  f.speed = clamp(f.speed + (thrust - drag - Math.sin(f.pitch) * 14) * dt, 0, PLANE.maxSpeed);
  if (input.brake) f.speed = Math.max(0, f.speed - 22 * dt);

  const lift = clamp((f.speed - PLANE.stallSpeed) / 22, 0, 1);
  const targetVy = Math.sin(f.pitch) * f.speed * lift - (1 - lift) * 9;
  f.vy += (targetVy - f.vy) * Math.min(1, dt * 2.2);

  const gust = Math.sin(time * 0.9 + f.z * 0.001) * wind * 0.35;
  const vx = Math.sin(f.heading) * f.speed + wind * 0.55;
  const vz = Math.cos(f.heading) * f.speed + gust;
  f.x += vx * dt; f.z += vz * dt; f.y += f.vy * dt;
  f.x = clamp(f.x, -WORLD.size / 2, WORLD.size / 2);
  f.z = clamp(f.z, -WORLD.size / 2, WORLD.size / 2);
  f.y = Math.min(f.y, WORLD.ceiling);
  f.prop += dt * (4 + f.throttle * 46);
  f.shake = f.stall ? 1 : Math.max(0, f.shake - dt * 2);

  const ground = terrainHeight(f.x, f.z);
  const floor = onRunway(f.x, f.z) ? 3 : ground + 3;
  if (!f.airborne && f.speed > 34 && f.pitch > 0.06) { f.airborne = true; return 'takeoff'; }
  if (f.y <= floor) {
    f.y = floor;
    if (f.airborne) {
      const gentle = f.vy > -7 && Math.abs(f.roll) < 0.45 && f.speed < 58;
      if (onRunway(f.x, f.z) && gentle) { f.airborne = false; f.landed = true; f.vy = 0; return 'landed'; }
      if (!gentle || f.vy < -13) { f.crashed = true; f.damage = 100; return 'crashed'; }
      f.damage = Math.min(100, f.damage + 22);            // rough field landing
      f.airborne = false; f.vy = 0; f.speed *= 0.55;
      return 'rough';
    }
    f.vy = 0;
    if (f.speed < 2) f.groundRoll = 0;
  }
  if (f.damage >= 100) { f.crashed = true; return 'crashed'; }
  return null;
}

export function ringCheck(f, ring) {
  const d = Math.hypot(f.x - ring.x, f.y - ring.y, f.z - ring.z);
  return d < ring.r;
}
export function nextRingDistance(f, ring) {
  return Math.round(Math.hypot(f.x - ring.x, f.z - ring.z));
}
export function bearingTo(f, tx, tz) {
  return wrapAngle(Math.atan2(tx - f.x, tz - f.z) - f.heading);
}
