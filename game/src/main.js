// Sky Courier: Ring Run — deliver the mail through every ring, then land.
import { MISSIONS, clamp } from './config.js';
import { buildScenery, buildCourse } from './world.js';
import { newFlight, stepFlight, ringCheck } from './physics.js';
import { makeCamera, drawSky, drawTerrain, drawRunway, drawRings, drawScenery, drawPlane } from './render.js';
import { drawHud, drawBanner, drawToast } from './hud.js';
import { makeInput } from './input.js';
import { startAudio, engineSound, ringChime, thud, fanfare, stallBeep } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const scenery = buildScenery();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  screen: 'title', missionIndex: 0, mission: MISSIONS[0], rings: [],
  flight: newFlight(), nextIndex: 0, score: 0, totalScore: 0,
  combo: 1, time: 0, phase: 'fly', toast: '', toastT: 0,
  unlocked: 1, best: {}, message: '', stallBeepT: 0,
};
function startMission(index) {
  state.missionIndex = index;
  state.mission = MISSIONS[index];
  state.rings = buildCourse(state.mission, index);
  state.flight = newFlight();
  state.nextIndex = 0; state.score = 0; state.combo = 1;
  state.time = 0; state.phase = 'fly'; state.screen = 'play';
  toast(`${state.mission.name}: throttle up with Shift, pull up at 70 kt`);
}
function toast(text) { state.toast = text; state.toastT = 3.4; }
function finishMission() {
  const timeBonus = Math.max(0, Math.round((state.mission.par - state.time) * 8));
  const fuelBonus = Math.round(state.flight.fuel * 4);
  const hullBonus = Math.round((100 - state.flight.damage) * 3);
  state.score += state.mission.reward + timeBonus + fuelBonus + hullBonus;
  state.totalScore += state.score;
  state.best[state.missionIndex] = Math.max(state.best[state.missionIndex] || 0, state.score);
  state.unlocked = Math.max(state.unlocked, Math.min(MISSIONS.length, state.missionIndex + 2));
  state.screen = 'complete';
  state.message = `Reward ${state.mission.reward} · time +${timeBonus} · fuel +${fuelBonus} · hull +${hullBonus}`;
  fanfare();
}
function update(dt, time) {
  if (state.screen !== 'play') return;
  state.time += dt;
  const f = state.flight;
  const event = stepFlight(f, input.read(), dt, state.mission.wind, time);
  engineSound(f.throttle, f.speed);
  if (event === 'takeoff') toast('Airborne. Follow the orange arrow to ring 1.');
  if (event === 'rough') { thud(); toast('Rough landing. Hull damaged, throttle up to go again.'); }
  if (event === 'crashed') { thud(); state.screen = 'crashed'; }
  if (event === 'landed') {
    thud();
    if (state.phase === 'land') finishMission();
    else toast('Touchdown. Take off again to finish the rings.');
  }
  if (f.stall) {
    state.stallBeepT -= dt;
    if (state.stallBeepT <= 0) { stallBeep(); state.stallBeepT = 0.55; }
  }
  const ring = state.rings[state.nextIndex];
  if (ring && f.airborne && ringCheck(f, ring)) {
    ring.done = true;
    const points = 250 * state.combo;
    state.score += points;
    ringChime(state.combo);
    toast(`Ring ${state.nextIndex + 1} clear  +${points}`);
    state.combo = Math.min(5, state.combo + 1);
    state.nextIndex++;
    if (state.nextIndex >= state.rings.length) {
      state.phase = 'land';
      toast('All rings clear. Land on the runway, gentle and slow.');
    }
  }
  if (f.fuel <= 0 && !f.airborne && f.speed < 1 && state.phase !== 'land') {
    state.screen = 'crashed'; state.message = 'Out of fuel on the ground.';
  }
  state.toastT = Math.max(0, state.toastT - dt);
}

// Deterministic poses for screenshots: real gameplay states, frozen mid-flight.
function poseForShot() {
  if (!shot) return;
  const index = shot === 'dusk' ? 2 : shot === 'storm' ? 3 : 0;
  startMission(index);
  const f = state.flight;
  const ring = state.rings[shot === 'play' ? 0 : 2];
  state.nextIndex = shot === 'play' ? 0 : 2;
  state.rings.forEach((r, i) => { r.done = i < state.nextIndex; });
  f.x = ring.x - Math.sin(0.5) * 330 - 95; f.z = ring.z - Math.cos(0.5) * 330;
  f.y = ring.y + 14; f.heading = Math.atan2(ring.x - f.x, ring.z - f.z) - 0.16;
  f.speed = 64; f.throttle = 0.72; f.airborne = true; f.roll = 0.34; f.pitch = 0.08;
  f.fuel = 78; state.score = 1250; state.combo = 3; state.time = 74; state.toastT = 0;
  if (shot === 'title') { state.screen = 'title'; }
  if (shot === 'landing') {
    state.phase = 'land'; state.nextIndex = state.rings.length;
    state.rings.forEach((r) => { r.done = true; });
    f.x = 190; f.z = -3680; f.y = 110; f.heading = -0.17; f.speed = 44; f.throttle = 0.34; f.roll = -0.12; f.pitch = -0.1;
  }
}
poseForShot();

let last = performance.now(), elapsed = 0;
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now; elapsed += dt;
  const w = canvas.width = innerWidth * devicePixelRatio;
  const h = canvas.height = innerHeight * devicePixelRatio;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!shot) update(dt, elapsed);
  const f = state.flight;
  const dusk = state.missionIndex >= 2 ? 1 : 0;
  drawSky(ctx, w, h, dusk, elapsed);
  const cam = makeCamera(f, w, h);
  drawTerrain(ctx, cam, f, w, h);
  drawRunway(ctx, cam, elapsed);
  drawScenery(ctx, cam, scenery, elapsed, w, h);
  drawRings(ctx, cam, state.rings, state.nextIndex, elapsed);
  drawPlane(ctx, f, w, h, elapsed);
  if (state.screen === 'play' || shot) drawHud(ctx, state, w, h);
  if (state.toastT > 0 && state.screen === 'play') drawToast(ctx, state.toast, w, h, clamp(state.toastT, 0, 1));
  if (state.screen === 'title') {
    drawBanner(ctx, 'SKY COURIER', [
      'Ring Run — deliver the mail through every glowing ring,',
      'then land back on the runway. Four missions, rising wind.',
      '',
      'Shift / Ctrl  throttle      Arrows or mouse  steer',
      'B  brake      R  restart      1-4  choose mission',
      '',
      'Press Enter to fly Morning Post',
    ], w, h);
  } else if (state.screen === 'complete') {
    drawBanner(ctx, 'MAIL DELIVERED', [
      `${state.mission.name} complete in ${state.time.toFixed(0)}s`,
      state.message,
      `Mission score ${state.score} · Total ${state.totalScore}`,
      '',
      state.missionIndex + 1 < MISSIONS.length ? 'Press Enter for the next mission' : 'Every route flown. Press Enter to fly again',
    ], w, h, '#57cc99');
  } else if (state.screen === 'crashed') {
    drawBanner(ctx, 'CRASHED', [
      state.message || 'The mail is scattered over the hills.',
      `Rings ${state.rings.filter((r) => r.done).length} / ${state.rings.length} · Score ${state.score}`,
      '',
      'Press R to retry this mission',
    ], w, h, '#ef476f');
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

addEventListener('keydown', (e) => {
  startAudio();
  const key = e.key.toLowerCase();
  if (key === 'enter') {
    if (state.screen === 'title') startMission(0);
    else if (state.screen === 'complete') startMission(Math.min(MISSIONS.length - 1, state.missionIndex + 1));
    else if (state.screen === 'crashed') startMission(state.missionIndex);
  }
  if (key === 'r' && state.screen !== 'title') startMission(state.missionIndex);
  if (['1', '2', '3', '4'].includes(key)) {
    const index = Number(key) - 1;
    if (index < state.unlocked) startMission(index);
    else toast('Finish the earlier mission to unlock that route.');
  }
  if (key === 'm') { state.screen = 'title'; }
});
canvas.addEventListener('pointerdown', () => {
  startAudio();
  if (state.screen === 'title') startMission(0);
  else if (state.screen === 'complete') startMission(Math.min(MISSIONS.length - 1, state.missionIndex + 1));
  else if (state.screen === 'crashed') startMission(state.missionIndex);
});
document.getElementById('status').textContent = 'Sky Courier Ring Run loaded. Press Enter to fly.';
