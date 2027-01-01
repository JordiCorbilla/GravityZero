import { World, Point } from './model';

let starCache: HTMLCanvasElement | null = null;
let starSeed = -1;

function ensureStars(seed: number) {
  if (starCache && starSeed === seed) return;
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 2048;
  const x = c.getContext('2d')!;
  let s = seed | 0;
  const rng = () => { s = (s * 16807 + 0) % 2147483647; return (s & 0x7fffffff) / 2147483647; };
  for (let i = 0; i < 1800; i++) {
    const sx = rng() * 2048, sy = rng() * 2048;
    const b = rng(), r = b < 0.7 ? 0.5 : b < 0.95 ? 1 : 1.5;
    const a = 0.3 + b * 0.7;
    x.fillStyle = `rgba(${200+Math.floor(b*55)},${200+Math.floor(b*40)},${220+Math.floor(b*35)},${a})`;
    x.beginPath(); x.arc(sx, sy, r, 0, Math.PI * 2); x.fill();
  }
  starCache = c; starSeed = seed;
}

function drawStars(ctx: CanvasRenderingContext2D, w: World, cw: number, ch: number) {
  ensureStars(w.seed);
  const sc = starCache!;
  const px = -w.x * 0.05, py = -w.y * 0.05;
  for (let ox = -1; ox <= 1; ox++)
    for (let oy = -1; oy <= 1; oy++) {
      const dx = ((px % 2048) + 2048) % 2048 + ox * 2048 - cw / 2;
      const dy = ((py % 2048) + 2048) % 2048 + oy * 2048 - ch / 2;
      ctx.drawImage(sc, dx, dy);
    }
}

function drawNebula(ctx: CanvasRenderingContext2D, w: World, cw: number, ch: number) {
  let s = (w.seed * 7 + 13) | 0;
  const rng = () => { s = (s * 48271) % 2147483647; return (s & 0x7fffffff) / 2147483647; };
  for (let i = 0; i < 5; i++) {
    const nx = rng() * 3000 - 1500, ny = rng() * 3000 - 1500;
    const nr = 200 + rng() * 400;
    const sx = (nx - w.x) * w.zoom + cw / 2;
    const sy = (ny - w.y) * w.zoom + ch / 2;
    if (sx + nr * w.zoom < 0 || sx - nr * w.zoom > cw || sy + nr * w.zoom < 0 || sy - nr * w.zoom > ch) continue;
    const sr = nr * w.zoom;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
    const hue = 230 + rng() * 40;
    g.addColorStop(0, `hsla(${hue},80%,40%,0.12)`);
    g.addColorStop(0.5, `hsla(${hue+20},70%,30%,0.06)`);
    g.addColorStop(1, `hsla(${hue},60%,20%,0)`);
    ctx.fillStyle = g;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }
}

function drawBodies(ctx: CanvasRenderingContext2D, w: World, cw: number, ch: number) {
  for (const b of w.bodies) {
    const sx = (b.x - w.x) * w.zoom + cw / 2;
    const sy = (b.y - w.y) * w.zoom + ch / 2;
    const sr = b.r * w.zoom;
    if (sx + sr < -50 || sx - sr > cw + 50 || sy + sr < -50 || sy - sr > ch + 50) continue;
    if (b.kind === 'star') {
      const g1 = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 3);
      g1.addColorStop(0, 'rgba(255,200,50,0.3)');
      g1.addColorStop(0.3, 'rgba(255,120,20,0.1)');
      g1.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = g1;
      ctx.beginPath(); ctx.arc(sx, sy, sr * 3, 0, Math.PI * 2); ctx.fill();
      const g2 = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      g2.addColorStop(0, '#fff8e0');
      g2.addColorStop(0.5, '#ffcc33');
      g2.addColorStop(1, '#ff6600');
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    } else {
      const baseHue = b.kind === 'planet' ? 200 : 40;
      const g = ctx.createRadialGradient(sx - sr * 0.3, sy - sr * 0.3, sr * 0.1, sx, sy, sr);
      g.addColorStop(0, `hsl(${baseHue},50%,55%)`);
      g.addColorStop(0.6, `hsl(${baseHue+10},40%,35%)`);
      g.addColorStop(1, `hsl(${baseHue+20},30%,15%)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      const rl = ctx.createRadialGradient(sx + sr * 0.4, sy - sr * 0.4, sr * 0.5, sx, sy, sr * 1.05);
      rl.addColorStop(0, 'rgba(255,255,255,0)');
      rl.addColorStop(0.8, 'rgba(180,200,255,0.15)');
      rl.addColorStop(1, 'rgba(180,200,255,0)');
      ctx.fillStyle = rl;
      ctx.beginPath(); ctx.arc(sx, sy, sr * 1.05, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawStation(ctx: CanvasRenderingContext2D, w: World, cw: number, ch: number) {
  const sx = (w.station.x - w.x) * w.zoom + cw / 2;
  const sy = (w.station.y - w.y) * w.zoom + ch / 2;
  const sr = 30 * w.zoom;
  if (sx + sr < -50 || sx - sr > cw + 50 || sy + sr < -50 || sy - sr > ch + 50) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(w.time * 0.3);
  ctx.strokeStyle = '#8899bb';
  ctx.lineWidth = 2 * w.zoom;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * sr * 0.3, Math.sin(a) * sr * 0.3);
    ctx.lineTo(Math.cos(a) * sr, Math.sin(a) * sr);
    ctx.stroke();
    ctx.fillStyle = '#667799';
    ctx.fillRect(Math.cos(a) * sr - 4 * w.zoom, Math.sin(a) * sr - 4 * w.zoom, 8 * w.zoom, 8 * w.zoom);
  }
  ctx.fillStyle = '#556688';
  ctx.beginPath(); ctx.arc(0, 0, sr * 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#99aacc';
  ctx.lineWidth = 1.5 * w.zoom;
  ctx.beginPath(); ctx.arc(0, 0, sr * 0.6, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#44ddaa';
  ctx.beginPath(); ctx.arc(0, 0, 3 * w.zoom, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRocks(ctx: CanvasRenderingContext2D, w: World, cw: number, ch: number) {
  for (const r of w.rocks) {
    const sx = (r.x - w.x) * w.zoom + cw / 2;
    const sy = (r.y - w.y) * w.zoom + ch / 2;
    const sr = r.r * w.zoom;
    if (sx + sr < -20 || sx - sr > cw + 20 || sy + sr < -20 || sy - sr > ch + 20) continue;
    let hue = 30, sat = 20;
    if (r.ore === 'iron') { hue = 20; sat = 15; }
    else if (r.ore === 'titanium') { hue = 210; sat = 10; }
    else if (r.ore === 'crystal') { hue = 280; sat = 60; }
    else if (r.ore === 'rare') { hue = 50; sat = 70; }
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(r.x * 0.1 + r.y * 0.07);
    const sides = 5 + (Math.abs(Math.floor(r.x * 3)) % 3);
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const jitter = 0.7 + ((Math.abs(Math.floor((r.x + i * 100) * 7)) % 60) / 100);
      const px = Math.cos(a) * sr * jitter;
      const py = Math.sin(a) * sr * jitter;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(-sr * 0.2, -sr * 0.2, 0, 0, 0, sr);
    g.addColorStop(0, `hsl(${hue},${sat}%,50%)`);
    g.addColorStop(1, `hsl(${hue},${sat}%,25%)`);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = `hsl(${hue},${sat + 10}%,40%)`;
    ctx.lineWidth = 1 * w.zoom;
    ctx.stroke();
    if (r.ore === 'crystal' || r.ore === 'rare') {
      ctx.fillStyle = `hsla(${hue},80%,70%,0.3)`;
      ctx.beginPath(); ctx.arc(0, 0, sr * 0.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, w: World, cw: number, ch: number) {
  const cx = cw / 2, cy = ch / 2;
  const z = w.zoom;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(w.angle);
  if (w.shield > 0) {
    const sa = Math.min(w.shield / 50, 1) * 0.3;
    ctx.strokeStyle = `rgba(80,200,255,${sa})`;
    ctx.lineWidth = 2 * z;
    ctx.beginPath(); ctx.arc(0, 0, 18 * z, 0, Math.PI * 2); ctx.stroke();
    const sg = ctx.createRadialGradient(0, 0, 14 * z, 0, 0, 20 * z);
    sg.addColorStop(0, `rgba(80,200,255,${sa * 0.3})`);
    sg.addColorStop(1, 'rgba(80,200,255,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(0, 0, 20 * z, 0, Math.PI * 2); ctx.fill();
  }
  if (w.vx * w.vx + w.vy * w.vy > 1 || keys_thrust) {
    const tl = 8 + Math.random() * 6;
    const g = ctx.createLinearGradient(-10 * z, 0, -(10 + tl) * z, 0);
    g.addColorStop(0, 'rgba(0,255,255,0.9)');
    g.addColorStop(0.4, 'rgba(0,180,255,0.5)');
    g.addColorStop(1, 'rgba(0,100,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-10 * z, -3 * z);
    ctx.lineTo(-(10 + tl) * z, 0);
    ctx.lineTo(-10 * z, 3 * z);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2a3a4a';
  ctx.beginPath();
  ctx.moveTo(15 * z, 0);
  ctx.lineTo(-8 * z, -9 * z);
  ctx.lineTo(-12 * z, -6 * z);
  ctx.lineTo(-10 * z, 0);
  ctx.lineTo(-12 * z, 6 * z);
  ctx.lineTo(-8 * z, 9 * z);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5a7a9a';
  ctx.lineWidth = 1.2 * z;
  ctx.stroke();
  ctx.fillStyle = '#3a4a5a';
  ctx.beginPath();
  ctx.moveTo(10 * z, 0);
  ctx.lineTo(-4 * z, -5 * z);
  ctx.lineTo(-6 * z, 0);
  ctx.lineTo(-4 * z, 5 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#00eeff';
  ctx.beginPath(); ctx.arc(8 * z, 0, 2.5 * z, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,255,200,0.4)';
  ctx.lineWidth = 1;
  const rs = 30 * z;
  ctx.beginPath();
  ctx.moveTo(cx + rs, cy); ctx.lineTo(cx + rs + 6, cy);
  ctx.moveTo(cx - rs, cy); ctx.lineTo(cx - rs - 6, cy);
  ctx.moveTo(cx, cy + rs); ctx.lineTo(cx, cy + rs + 6);
  ctx.moveTo(cx, cy - rs); ctx.lineTo(cx, cy - rs - 6);
  ctx.stroke();
}

let keys_thrust = false;

function drawEnemies(ctx: CanvasRenderingContext2D, w: World, cw: number, ch: number) {
  for (const e of w.enemies) {
    const sx = (e.x - w.x) * w.zoom + cw / 2;
    const sy = (e.y - w.y) * w.zoom + ch / 2;
    const sr = 10 * w.zoom;
    if (sx + sr < -30 || sx - sr > cw + 30 || sy + sr < -30 || sy - sr > ch + 30) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(e.angle);
    ctx.fillStyle = '#8b1a1a';
    ctx.beginPath();
    ctx.moveTo(sr, 0);
    ctx.lineTo(-sr * 0.6, -sr * 0.5);
    ctx.lineTo(-sr * 0.3, 0);
    ctx.lineTo(-sr * 0.6, sr * 0.5);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#cc3333';
    ctx.lineWidth = 1 * w.zoom;
    ctx.stroke();
    ctx.fillStyle = '#ff4444';
    ctx.beginPath(); ctx.arc(sr * 0.3, 0, 2 * w.zoom, 0, Math.PI * 2); ctx.fill();
    const hpPct = e.hp / 100;
    if (hpPct < 1) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(-sr, -sr - 4 * w.zoom, sr * 2, 3 * w.zoom);
      ctx.fillStyle = hpPct > 0.5 ? '#44cc44' : hpPct > 0.25 ? '#cccc44' : '#cc4444';
      ctx.fillRect(-sr, -sr - 4 * w.zoom, sr * 2 * hpPct, 3 * w.zoom);
    }
    ctx.restore();
  }
}

function drawShots(ctx: CanvasRenderingContext2D, w: World, cw: number, ch: number) {
  for (const s of w.shots) {
    const sx = (s.x - w.x) * w.zoom + cw / 2;
    const sy = (s.y - w.y) * w.zoom + ch / 2;
    if (sx < -10 || sx > cw + 10 || sy < -10 || sy > ch + 10) continue;
    const len = 6 * w.zoom;
    const nx = s.vx, ny = s.vy;
    const mag = Math.sqrt(nx * nx + ny * ny) || 1;
    ctx.strokeStyle = s.hostile ? '#ff4444' : '#00ffcc';
    ctx.lineWidth = 2 * w.zoom;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - (nx / mag) * len, sy - (ny / mag) * len);
    ctx.stroke();
    ctx.fillStyle = s.hostile ? 'rgba(255,60,60,0.6)' : 'rgba(0,255,200,0.6)';
    ctx.beginPath(); ctx.arc(sx, sy, 2 * w.zoom, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, w: World, cw: number, ch: number) {
  for (const p of w.particles) {
    const sx = (p.x - w.x) * w.zoom + cw / 2;
    const sy = (p.y - w.y) * w.zoom + ch / 2;
    if (sx < -5 || sx > cw + 5 || sy < -5 || sy > ch + 5) continue;
    const a = Math.min(p.life, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(sx, sy, 2 * w.zoom * a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawLoot(ctx: CanvasRenderingContext2D, w: World, cw: number, ch: number) {
  for (const l of w.loot) {
    const sx = (l.x - w.x) * w.zoom + cw / 2;
    const sy = (l.y - w.y) * w.zoom + ch / 2;
    if (sx < -10 || sx > cw + 10 || sy < -10 || sy > ch + 10) continue;
    const pulse = 0.7 + 0.3 * Math.sin(w.time * 5);
    ctx.fillStyle = `rgba(255,220,60,${pulse})`;
    ctx.beginPath(); ctx.arc(sx, sy, 4 * w.zoom, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,180,30,${pulse * 0.5})`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(sx, sy, 7 * w.zoom, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawTargetIndicator(ctx: CanvasRenderingContext2D, w: World, cw: number, ch: number) {
  const tx = (w.station.x - w.x) * w.zoom + cw / 2;
  const ty = (w.station.y - w.y) * w.zoom + ch / 2;
  const margin = 40;
  if (tx > margin && tx < cw - margin && ty > margin && ty < ch - margin) return;
  const dx = w.station.x - w.x, dy = w.station.y - w.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist < 1) return;
  const ang = Math.atan2(dy, dx);
  const edgeX = cw / 2 + Math.cos(ang) * Math.min(cw / 2 - margin, ch / 2 - margin);
  const edgeY = ch / 2 + Math.sin(ang) * Math.min(cw / 2 - margin, ch / 2 - margin);
  ctx.save();
  ctx.translate(edgeX, edgeY);
  ctx.rotate(ang);
  ctx.fillStyle = 'rgba(68,221,170,0.7)';
  ctx.beginPath();
  ctx.moveTo(8, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(68,221,170,0.6)';
  ctx.font = `${10}px monospace`;
  const label = `STN ${Math.floor(dist)}m`;
  ctx.fillText(label, edgeX - 15, edgeY + 14);
}

function drawRadar(ctx: CanvasRenderingContext2D, w: World, cw: number, ch: number) {
  const rw = 100, rh = 100;
  const rx = cw - rw - 10, ry = ch - rh - 10;
  ctx.fillStyle = 'rgba(0,10,20,0.6)';
  ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = 'rgba(0,180,150,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(rx, ry, rw, rh);
  const cx = rx + rw / 2, cy = ry + rh / 2;
  const range = 800;
  const scale = (rw / 2) / range;
  ctx.fillStyle = 'rgba(68,221,170,0.8)';
  const stx = cx + (w.station.x - w.x) * scale;
  const sty = cy + (w.station.y - w.y) * scale;
  if (stx >= rx && stx <= rx + rw && sty >= ry && sty <= ry + rh) {
    ctx.fillRect(stx - 2, sty - 2, 4, 4);
  }
  for (const r of w.rocks) {
    const px = cx + (r.x - w.x) * scale;
    const py = cy + (r.y - w.y) * scale;
    if (px < rx || px > rx + rw || py < ry || py > ry + rh) continue;
    ctx.fillStyle = 'rgba(150,130,80,0.6)';
    ctx.fillRect(px - 1, py - 1, 2, 2);
  }
  for (const e of w.enemies) {
    const px = cx + (e.x - w.x) * scale;
    const py = cy + (e.y - w.y) * scale;
    if (px < rx || px > rx + rw || py < ry || py > ry + rh) continue;
    ctx.fillStyle = 'rgba(255,60,60,0.8)';
    ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
  }
  ctx.fillStyle = '#00ffcc';
  ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();
}

export function render(ctx: CanvasRenderingContext2D, w: World, width: number, height: number): void {
  keys_thrust = false;
  ctx.fillStyle = '#050510';
  ctx.fillRect(0, 0, width, height);
  drawStars(ctx, w, width, height);
  drawNebula(ctx, w, width, height);
  drawBodies(ctx, w, width, height);
  drawStation(ctx, w, width, height);
  drawRocks(ctx, w, width, height);
  drawLoot(ctx, w, width, height);
  drawEnemies(ctx, w, width, height);
  drawShots(ctx, w, width, height);
  drawParticles(ctx, w, width, height);
  if (w.phase === 'play' || w.phase === 'won') {
    drawPlayer(ctx, w, width, height);
    drawTargetIndicator(ctx, w, width, height);
    drawRadar(ctx, w, width, height);
  }
}
