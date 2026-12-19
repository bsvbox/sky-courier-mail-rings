// Chase-camera renderer: sky, terrain patches, runway, rings, scenery, plane.
import { COLORS, WORLD, clamp, lerp } from './config.js';
import { terrainHeight, patchColor, isWater } from './world.js';

export function makeCamera(f, w, h) {
  const back = 58, up = 17;
  const cx = f.x - Math.sin(f.heading) * back;
  const cz = f.z - Math.cos(f.heading) * back;
  const cy = Math.max(f.y + up, terrainHeight(cx, cz) + 12);
  const sinH = Math.sin(f.heading), cosH = Math.cos(f.heading);
  const focal = h * 0.92;
  return {
    project(x, y, z) {
      const dx = x - cx, dz = z - cz;
      const ahead = dx * sinH + dz * cosH;
      const side = dx * cosH - dz * sinH;
      if (ahead < 8) return null;
      const s = focal / ahead;
      return { x: w / 2 + side * s, y: h * 0.52 - (y - cy) * s + f.pitch * h * 0.22, s, ahead };
    },
    cx, cy, cz,
  };
}

export function drawSky(ctx, w, h, dusk, time) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (dusk > 0.5) { g.addColorStop(0, COLORS.duskTop); g.addColorStop(0.55, COLORS.duskMid); g.addColorStop(1, COLORS.duskLow); }
  else { g.addColorStop(0, COLORS.skyTop); g.addColorStop(0.55, COLORS.skyMid); g.addColorStop(1, COLORS.skyLow); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const sunX = w * 0.78, sunY = h * (dusk > 0.5 ? 0.42 : 0.16);
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)'); glow.addColorStop(0.18, 'rgba(255,214,120,0.55)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, 7); ctx.fill();
  // Distant mountain silhouette.
  ctx.fillStyle = dusk > 0.5 ? 'rgba(44,52,92,0.75)' : 'rgba(90,130,165,0.55)';
  ctx.beginPath(); ctx.moveTo(0, h * 0.52);
  for (let i = 0; i <= 24; i++) {
    const x = (i / 24) * w;
    const y = h * 0.52 - (Math.sin(i * 1.93) * 0.5 + Math.sin(i * 0.71 + 2) * 0.5 + 1) * h * 0.075;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h * 0.52); ctx.closePath(); ctx.fill();
}

export function drawTerrain(ctx, cam, f, w, h) {
  const step = 300, range = 3300;
  const patches = [];
  const gx = Math.round(f.x / step), gz = Math.round(f.z / step);
  for (let iz = -11; iz <= 11; iz++) for (let ix = -11; ix <= 11; ix++) {
    const x = (gx + ix) * step, z = (gz + iz) * step;
    if (Math.abs(x) > WORLD.size / 2 || Math.abs(z) > WORLD.size / 2) continue;
    const c = cam.project(x, terrainHeight(x, z), z);
    if (!c || c.ahead > range) continue;
    patches.push({ x, z, ahead: c.ahead });
  }
  patches.sort((a, b) => b.ahead - a.ahead);
  for (const p of patches) {
    const corners = [[0, 0], [step, 0], [step, step], [0, step]].map(([ox, oz]) => {
      const x = p.x + ox, z = p.z + oz;
      return cam.project(x, terrainHeight(x, z), z);
    });
    if (corners.some((c) => !c)) continue;
    const hc = terrainHeight(p.x + step / 2, p.z + step / 2);
    ctx.fillStyle = patchColor(p.x + step / 2, p.z + step / 2, hc);
    ctx.beginPath();
    corners.forEach((c, i) => i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y));
    ctx.closePath(); ctx.fill();
    if (isWater(p.x + step / 2, p.z + step / 2)) {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      const c = corners[0]; ctx.fillRect(c.x, c.y, Math.max(2, 60 * c.s / 10), 2);
    }
  }
}

export function drawRunway(ctx, cam, time) {
  const r = WORLD.runway;
  const pts = [
    cam.project(r.x - r.width / 2, 2, r.z - r.length / 2),
    cam.project(r.x + r.width / 2, 2, r.z - r.length / 2),
    cam.project(r.x + r.width / 2, 2, r.z + r.length / 2),
    cam.project(r.x - r.width / 2, 2, r.z + r.length / 2),
  ];
  if (pts.some((p) => !p)) return;
  const apron = [
    cam.project(r.x - 190, 1.5, r.z - r.length / 2 - 160),
    cam.project(r.x + 190, 1.5, r.z - r.length / 2 - 160),
    cam.project(r.x + 190, 1.5, r.z + r.length / 2 + 160),
    cam.project(r.x - 190, 1.5, r.z + r.length / 2 + 160),
  ];
  if (!apron.some((p) => !p)) {
    ctx.fillStyle = '#9aa5a1';
    ctx.beginPath(); apron.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2f363d';
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f5f7fa'; ctx.lineWidth = Math.max(1, pts[0].s * 0.7); ctx.stroke();
  // Centreline dashes and threshold bars.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i++) {
    const z = r.z - r.length / 2 + 60 + i * 68;
    const a = cam.project(r.x - 1.4, 2.4, z), b = cam.project(r.x + 1.4, 2.4, z + 34);
    if (a && b) ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(1, Math.abs(b.x - a.x)), Math.max(1, Math.abs(b.y - a.y)));
  }
  for (let i = -3; i <= 3; i++) {
    const a = cam.project(r.x + i * 6 - 1.6, 2.4, r.z - r.length / 2 + 14);
    const b = cam.project(r.x + i * 6 + 1.6, 2.4, r.z - r.length / 2 + 62);
    if (a && b) ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(1, Math.abs(b.x - a.x)), Math.max(1, Math.abs(b.y - a.y)));
  }
  // Edge lights, blinking in sequence toward the threshold.
  for (let i = 0; i <= 10; i++) {
    const z = r.z - r.length / 2 + i * (r.length / 10);
    for (const side of [-1, 1]) {
      const p = cam.project(r.x + side * (r.width / 2 + 5), 5, z);
      if (!p) continue;
      const on = Math.sin(time * 4 - i * 0.7) > 0;
      ctx.fillStyle = on ? '#ffe66d' : '#8a7a3a';
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(p.s * 1.1, 1, 5), 0, 7); ctx.fill();
    }
  }
}

export function drawRings(ctx, cam, rings, nextIndex, time) {
  const sorted = rings.map((ring, i) => ({ ring, i, p: cam.project(ring.x, ring.y, ring.z) }))
    .filter((o) => o.p).sort((a, b) => b.p.ahead - a.p.ahead);
  for (const { ring, i, p } of sorted) {
    const radius = Math.max(4, ring.r * p.s);
    const isNext = i === nextIndex;
    const pulse = 1 + Math.sin(time * 3 + ring.pulse) * 0.05;
    ctx.save();
    ctx.globalAlpha = ring.done ? 0.35 : clamp(1.4 - p.ahead / 2600, 0.25, 1);
    ctx.strokeStyle = ring.done ? COLORS.ringDone : isNext ? COLORS.ringNext : COLORS.ring;
    ctx.lineWidth = clamp(radius * 0.09, 2, 14);
    ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = isNext ? 22 : 8;
    ctx.beginPath(); ctx.arc(p.x, p.y, radius * pulse, 0, 7); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1, radius * 0.03);
    ctx.beginPath(); ctx.arc(p.x, p.y, radius * pulse * 0.9, 0, 7); ctx.stroke();
    // Chevron pointing down at the next ring, plus its number.
    if (isNext && !ring.done) {
      const bob = Math.sin(time * 4) * 6;
      ctx.fillStyle = COLORS.ringNext;
      ctx.beginPath();
      ctx.moveTo(p.x - 13, p.y - radius - 26 + bob); ctx.lineTo(p.x + 13, p.y - radius - 26 + bob); ctx.lineTo(p.x, p.y - radius - 8 + bob);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `bold ${clamp(radius * 0.5, 12, 34)}px system-ui`;
      ctx.textAlign = 'center'; ctx.fillText(String(i + 1), p.x, p.y + radius * 0.18);
    }
    ctx.restore();
  }
}

export function drawScenery(ctx, cam, scenery, time, w, h) {
  const items = [];
  for (const t of scenery.trees) { const p = cam.project(t.x, t.h, t.z); if (p && p.ahead < 2600) items.push({ kind: 'tree', o: t, p }); }
  for (const hs of scenery.houses) { const p = cam.project(hs.x, hs.h, hs.z); if (p && p.ahead < 2600) items.push({ kind: 'house', o: hs, p }); }
  for (const m of scenery.mills) { const p = cam.project(m.x, m.h, m.z); if (p && p.ahead < 3000) items.push({ kind: 'mill', o: m, p }); }
  const lh = scenery.lighthouse; const lp = cam.project(lh.x, lh.h, lh.z);
  if (lp) items.push({ kind: 'lighthouse', o: lh, p: lp });
  items.sort((a, b) => b.p.ahead - a.p.ahead);
  for (const { kind, o, p } of items) {
    if (p.x < -80 || p.x > w + 80 || p.y < -120 || p.y > h + 60) continue;
    if (kind === 'tree') {
      const s = clamp(26 * o.s * p.s, 2, 90);
      ctx.fillStyle = '#5b4636'; ctx.fillRect(p.x - s * 0.05, p.y - s * 0.35, s * 0.1, s * 0.35);
      ctx.fillStyle = o.tone > 0.5 ? '#2d6a4f' : '#40916c';
      for (let i = 0; i < 3; i++) {
        const tw = s * (0.62 - i * 0.15), ty = p.y - s * (0.3 + i * 0.3);
        ctx.beginPath(); ctx.moveTo(p.x - tw / 2, ty); ctx.lineTo(p.x + tw / 2, ty); ctx.lineTo(p.x, ty - s * 0.42); ctx.closePath(); ctx.fill();
      }
    } else if (kind === 'house') {
      const bw = clamp(o.w * p.s, 2, 130), bh = clamp(o.tall * p.s, 2, 110);
      ctx.fillStyle = ['#f1fa8c', '#ffb4a2', '#bde0fe', '#ffc8dd', '#e2eafc'][Math.floor(o.tone * 5) % 5];
      ctx.fillRect(p.x - bw / 2, p.y - bh, bw, bh);
      ctx.fillStyle = o.roof > 0.5 ? '#9d4edd' : '#c1443c';
      ctx.beginPath(); ctx.moveTo(p.x - bw * 0.6, p.y - bh); ctx.lineTo(p.x + bw * 0.6, p.y - bh); ctx.lineTo(p.x, p.y - bh - bw * 0.34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,230,150,0.95)';
      ctx.fillRect(p.x - bw * 0.28, p.y - bh * 0.72, bw * 0.18, bh * 0.24);
      ctx.fillRect(p.x + bw * 0.12, p.y - bh * 0.72, bw * 0.18, bh * 0.24);
    } else if (kind === 'mill') {
      const s = clamp(120 * p.s, 3, 220);
      ctx.strokeStyle = '#e9ecef'; ctx.lineWidth = clamp(s * 0.05, 1, 7);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - s); ctx.stroke();
      ctx.save(); ctx.translate(p.x, p.y - s); ctx.rotate(time * 1.6 + o.phase);
      ctx.strokeStyle = '#f8f9fa';
      for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI * 2 / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.42); ctx.stroke(); }
      ctx.restore();
    } else {
      const s = clamp(150 * p.s, 4, 260);
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#e63946' : '#f1faee';
        ctx.fillRect(p.x - s * 0.11 + i * s * 0.008, p.y - s * (i + 1) / 5, s * 0.22 - i * s * 0.016, s / 5);
      }
      ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(p.x, p.y - s - s * 0.05, s * 0.07, 0, 7); ctx.fill();
    }
  }
  // Clouds drift slowly and sit above everything else in the sky.
  for (const c of scenery.clouds) {
    const p = cam.project(c.x + Math.sin(time * 0.02) * c.drift * 10, c.y, c.z);
    if (!p || p.ahead > 5200) continue;
    const s = clamp(c.s * p.s, 6, 340);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    for (const [ox, oy, r] of [[-0.5, 0.08, 0.34], [0, -0.1, 0.46], [0.52, 0.06, 0.36], [0.1, 0.14, 0.4]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * s, p.y + oy * s, r * s, r * s * 0.52, 0, 0, 7); ctx.fill();
    }
  }
}

// The courier plane itself, drawn big in chase view with banking and prop blur.
export function drawPlane(ctx, f, w, h, time) {
  const cx = w / 2, cy = h * 0.66 + Math.sin(time * 2.1) * 3 - f.pitch * h * 0.05;
  const s = Math.min(w, h) / 300;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-f.roll * 0.85);
  // Shadow-side wing, far wing, tail, fuselage, near wing.
  const wing = (dir, len, lift) => {
    ctx.fillStyle = dir < 0 ? '#d64550' : '#e85d68';
    ctx.beginPath();
    ctx.moveTo(0, -6 * s);
    ctx.lineTo(dir * len * s, (-16 - lift) * s);
    ctx.lineTo(dir * (len + 8) * s, (-6 - lift) * s);
    ctx.lineTo(dir * 14 * s, 10 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.moveTo(dir * (len - 16) * s, (-14 - lift) * s);
    ctx.lineTo(dir * len * s, (-16 - lift) * s);
    ctx.lineTo(dir * (len + 8) * s, (-6 - lift) * s);
    ctx.lineTo(dir * (len - 8) * s, (-4 - lift) * s);
    ctx.closePath(); ctx.fill();
  };
  wing(-1, 118, Math.sin(f.roll) * 10);
  wing(1, 118, -Math.sin(f.roll) * 10);
  ctx.fillStyle = '#b23a48';
  ctx.beginPath(); ctx.moveTo(-34 * s, 26 * s); ctx.lineTo(34 * s, 26 * s); ctx.lineTo(24 * s, 38 * s); ctx.lineTo(-24 * s, 38 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8c2f39';
  ctx.beginPath(); ctx.moveTo(0, 18 * s); ctx.lineTo(7 * s, 40 * s); ctx.lineTo(-7 * s, 40 * s); ctx.closePath(); ctx.fill();
  const body = ctx.createLinearGradient(0, -34 * s, 0, 42 * s);
  body.addColorStop(0, '#f4f1de'); body.addColorStop(0.55, '#e07a5f'); body.addColorStop(1, '#c1443c');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 2 * s, 17 * s, 40 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#264653';
  ctx.beginPath(); ctx.ellipse(0, -12 * s, 11 * s, 17 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(168,218,220,0.9)';
  ctx.beginPath(); ctx.ellipse(-3 * s, -17 * s, 5 * s, 9 * s, -0.3, 0, 7); ctx.fill();
  // Mail satchel stripe and registration.
  ctx.fillStyle = '#f2cc8f'; ctx.fillRect(-16 * s, 14 * s, 32 * s, 7 * s);
  ctx.fillStyle = '#264653'; ctx.font = `bold ${9 * s}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText('POST', 0, 20 * s);
  // Propeller blur disc at the nose.
  ctx.save(); ctx.translate(0, -40 * s); ctx.rotate(f.prop);
  ctx.strokeStyle = 'rgba(38,70,83,0.55)'; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.ellipse(0, 0, 30 * s, 5 * s, 0, 0, 7); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#264653'; ctx.beginPath(); ctx.arc(0, -40 * s, 5 * s, 0, 7); ctx.fill();
  ctx.restore();
  // Ground shadow while low.
  const ground = terrainHeight(f.x, f.z);
  const alt = f.y - ground;
  if (alt < 160) {
    ctx.fillStyle = `rgba(20,40,30,${clamp(0.34 - alt / 520, 0.04, 0.34)})`;
    ctx.beginPath(); ctx.ellipse(cx + alt * 0.35, h * 0.9, 90 * s * (1 - alt / 420), 13 * s, 0, 0, 7); ctx.fill();
  }
}
export { lerp };
