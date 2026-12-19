// Instruments: airspeed, altimeter, compass tape, fuel, damage, minimap.
import { COLORS, clamp, headingDeg, compass } from './config.js';
import { bearingTo, nextRingDistance } from './physics.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panel;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function gauge(ctx, x, y, r, frac, label, value, color) {
  ctx.fillStyle = '#0d2231'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? '#fff' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82);
    ctx.lineTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95);
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#cfe8f2'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r * 0.52);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui';
  ctx.fillText(value, x, y + r * 0.52 + 17);
}
function bar(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 11, 5); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(4, w * clamp(frac, 0, 1)), 11, 5); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 4);
}

export function drawHud(ctx, state, w, h) {
  const f = state.flight;
  // Compass tape across the top.
  panel(ctx, w / 2 - 190, 14, 380, 44);
  ctx.save(); ctx.beginPath(); ctx.rect(w / 2 - 182, 16, 364, 40); ctx.clip();
  const hd = headingDeg(f.heading);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((hd + d) % 360 + 360) % 360;
    const x = w / 2 + d * 3;
    const label = deg % 90 === 0 ? ['N', 'E', 'S', 'W'][deg / 90] : String(Math.round(deg / 10));
    ctx.fillText(label, x, 42);
    ctx.fillRect(x - 1, 46, 2, 7);
  }
  ctx.restore();
  ctx.fillStyle = COLORS.ringNext;
  ctx.beginPath(); ctx.moveTo(w / 2 - 8, 14); ctx.lineTo(w / 2 + 8, 14); ctx.lineTo(w / 2, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(`${String(hd).padStart(3, '0')}° ${compass(f.heading)}`, w / 2, 74);

  // Main instrument cluster, bottom left.
  panel(ctx, 16, h - 196, 300, 180);
  gauge(ctx, 82, h - 128, 52, f.speed / 120, 'SPEED kt', String(Math.round(f.speed * 1.94)), '#57cc99');
  gauge(ctx, 196, h - 128, 52, f.y / 700, 'ALT ft', String(Math.round(f.y * 3.28)), '#4cc9f0');
  gauge(ctx, 272, h - 128, 34, f.throttle, 'THR', `${Math.round(f.throttle * 100)}%`, '#ffd23f');
  bar(ctx, 34, h - 52, 120, f.fuel / 100, f.fuel < 22 ? '#ef476f' : '#57cc99', `FUEL ${Math.round(f.fuel)}%`);
  bar(ctx, 172, h - 52, 120, 1 - f.damage / 100, f.damage > 55 ? '#ef476f' : '#4cc9f0', `HULL ${100 - Math.round(f.damage)}%`);
  if (f.stall) {
    ctx.fillStyle = '#ef476f'; ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('STALL — NOSE DOWN', w / 2, h * 0.3);
  }

  // Mission card, top left.
  panel(ctx, 16, 14, 268, 104);
  ctx.fillStyle = COLORS.brass; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(state.mission.name.toUpperCase(), 30, 40);
  ctx.fillStyle = '#fff'; ctx.font = '13px system-ui';
  const done = state.rings.filter((r) => r.done).length;
  ctx.fillText(`Rings ${done} / ${state.rings.length}   Score ${state.score}`, 30, 63);
  ctx.fillText(`Time ${state.time.toFixed(0)}s / par ${state.mission.par}s`, 30, 84);
  ctx.fillText(state.phase === 'land' ? 'Land on the runway to finish' : `Combo x${state.combo}`, 30, 105);

  // Next-ring guide arrow and distance.
  const ring = state.rings[state.nextIndex];
  if (ring && state.phase === 'fly') {
    const rel = bearingTo(f, ring.x, ring.z);
    const dist = nextRingDistance(f, ring);
    ctx.save(); ctx.translate(w - 92, 92);
    ctx.fillStyle = COLORS.panel; ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(232,179,75,0.55)'; ctx.stroke();
    ctx.rotate(rel);
    ctx.fillStyle = COLORS.ringNext;
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(13, 12); ctx.lineTo(0, 4); ctx.lineTo(-13, 12); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(`${dist} m`, w - 92, 162);
  }
  drawMinimap(ctx, state, w, h);
}

function drawMinimap(ctx, state, w, h) {
  const size = 168, x0 = w - size - 16, y0 = h - size - 16;
  panel(ctx, x0 - 6, y0 - 6, size + 12, size + 12);
  ctx.fillStyle = '#7fb069'; ctx.fillRect(x0, y0, size, size);
  ctx.strokeStyle = '#3e7cb1'; ctx.lineWidth = 7; ctx.beginPath();
  for (let i = 0; i <= 20; i++) {
    const z = -4500 + i * 450;
    const x = x0 + ((900 * Math.sin(z * 0.00045) - 500) + 4500) / 9000 * size;
    const y = y0 + (4500 - z) / 9000 * size;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  const px = (wx) => x0 + (wx + 4500) / 9000 * size;
  const py = (wz) => y0 + (4500 - wz) / 9000 * size;
  ctx.fillStyle = '#3a4149'; ctx.fillRect(px(0) - 3, py(-2150), 6, py(-3050) - py(-2150));
  state.rings.forEach((ring, i) => {
    ctx.strokeStyle = ring.done ? COLORS.ringDone : i === state.nextIndex ? COLORS.ringNext : COLORS.ring;
    ctx.lineWidth = i === state.nextIndex ? 3 : 2;
    ctx.beginPath(); ctx.arc(px(ring.x), py(ring.z), i === state.nextIndex ? 7 : 5, 0, 7); ctx.stroke();
  });
  const f = state.flight;
  ctx.save(); ctx.translate(px(f.x), py(f.z)); ctx.rotate(f.heading);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#10222e';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('N', x0 + 4, y0 + 13);
}

export function drawBanner(ctx, title, lines, w, h, accent = COLORS.brass) {
  ctx.fillStyle = 'rgba(8,22,34,0.55)'; ctx.fillRect(0, 0, w, h);
  const bw = Math.min(640, w - 48), bh = 120 + lines.length * 30;
  const x = (w - bw) / 2, y = (h - bh) / 2;
  panel(ctx, x, y, bw, bh);
  ctx.fillStyle = accent; ctx.font = `bold ${Math.min(46, bw / 13)}px system-ui`; ctx.textAlign = 'center';
  ctx.fillText(title, w / 2, y + 62);
  ctx.fillStyle = '#fff'; ctx.font = '17px system-ui';
  lines.forEach((line, i) => ctx.fillText(line, w / 2, y + 102 + i * 30));
}
export function drawToast(ctx, text, w, h, alpha) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'center';
  const tw = ctx.measureText(text).width + 44;
  panel(ctx, (w - tw) / 2, h * 0.2, tw, 48);
  ctx.fillStyle = '#fff'; ctx.fillText(text, w / 2, h * 0.2 + 33);
  ctx.restore();
}
