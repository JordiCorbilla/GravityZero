import { World, Shot } from './model';
import { setMessage } from './economy';

const SHOT_SPEED = 400;
const SHOT_LIFE = 2.0;
const FIRE_COOLDOWN = 0.25;
const THRUST_FORCE = 150;
const ROTATION_SPEED = 3.0;
const ASSIST_DAMPING = 0.97;
const GRAVITY_SOFTENING = 50;
const SHIELD_REGEN_RATE = 5;
const SHIELD_REGEN_DELAY = 3;
const SPAWN_PROTECTION = 3;
const ENEMY_SHOT_SPEED = 300;
const ENEMY_FIRE_COOLDOWN = 1.5;
const ENEMY_CHASE_RANGE = 600;
const ENEMY_PATROL_SPEED = 40;
const ENEMY_CHASE_SPEED = 80;
const AIM_CONE = 0.3;

let lastFireTime = -10;
let lastHostileFire: Record<number, number> = {};

function dist(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function damage(w: World, amount: number): void {
  if (w.phase !== 'play') return;
  if (w.time < SPAWN_PROTECTION) return;

  let remaining = amount;
  if (w.shield > 0) {
    const absorbed = Math.min(w.shield, remaining);
    w.shield -= absorbed;
    remaining -= absorbed;
  }
  if (remaining > 0) {
    w.hull -= remaining;
  }
  if (w.hull <= 0) {
    w.hull = 0;
    w.phase = 'lost';
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 150;
      w.particles.push({
        x: w.x, y: w.y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: 1.0 + Math.random(), color: '#ff4400'
      });
    }
  }
}

function applyGravity(w: World, dt: number): void {
  for (const body of w.bodies) {
    const dx = body.x - w.x;
    const dy = body.y - w.y;
    const distSq = dx * dx + dy * dy + GRAVITY_SOFTENING * GRAVITY_SOFTENING;
    const d = Math.sqrt(distSq);
    const force = body.mu / distSq;
    const ax = force * (dx / d);
    const ay = force * (dy / d);
    w.vx += ax * dt;
    w.vy += ay * dt;
  }
}

function updateMoons(w: World, dt: number): void {
  for (const body of w.bodies) {
    if (body.kind === 'moon' && body.parent !== undefined && body.orbitRadius !== undefined) {
      const parent = w.bodies[body.parent];
      if (!parent) continue;
      if (body.orbitAngle === undefined || body.orbitSpeed === undefined) continue;
      body.orbitAngle += body.orbitSpeed * dt;
      body.x = parent.x + Math.cos(body.orbitAngle) * body.orbitRadius;
      body.y = parent.y + Math.sin(body.orbitAngle) * body.orbitRadius;
    }
  }
}

function updatePlayer(w: World, keys: Set<string>, dt: number): void {
  if (w.docked || w.phase !== 'play') return;

  // Rotation
  if (keys.has('KeyA')) w.omega -= ROTATION_SPEED * dt;
  if (keys.has('KeyD')) w.omega += ROTATION_SPEED * dt;
  w.angle += w.omega * dt;
  w.omega *= 0.9;

  const prevFuel = w.fuel;

  // Thrust
  let thrusting = false;
  if (keys.has('KeyW')) {
    const force = THRUST_FORCE * (w.level >= 2 ? 1.3 : 1.0);
    w.vx += Math.cos(w.angle) * force * dt;
    w.vy += Math.sin(w.angle) * force * dt;
    w.fuel = Math.max(0, w.fuel - 0.5 * dt);
    thrusting = true;
    // Engine particles
    if (Math.random() < 0.3) {
      const backAngle = w.angle + Math.PI;
      w.particles.push({
        x: w.x - Math.cos(w.angle) * 12,
        y: w.y - Math.sin(w.angle) * 12,
        vx: Math.cos(backAngle) * (60 + Math.random() * 40) + (Math.random() - 0.5) * 30,
        vy: Math.sin(backAngle) * (60 + Math.random() * 40) + (Math.random() - 0.5) * 30,
        life: 0.3 + Math.random() * 0.3,
        color: w.level >= 2 ? '#44aaff' : '#ffaa00'
      });
    }
  }
  if (keys.has('KeyS')) {
    const force = THRUST_FORCE * 0.5;
    w.vx -= Math.cos(w.angle) * force * dt;
    w.vy -= Math.sin(w.angle) * force * dt;
    w.fuel = Math.max(0, w.fuel - 0.3 * dt);
    thrusting = true;
  }

  if (prevFuel > 20 && w.fuel <= 20 && w.fuel > 0) {
    setMessage(w, 'Low fuel warning — refuel at the station soon');
  }
  if (w.fuel <= 0) {
    w.phase = 'lost';
    setMessage(w, 'Fuel exhausted — adrift in deep space. Game over.');
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 100;
      w.particles.push({ x: w.x, y: w.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.5 + Math.random() * 0.5, color: '#ff4400' });
    }
  }

  // Assist damping
  if (w.assist) {
    w.vx *= ASSIST_DAMPING;
    w.vy *= ASSIST_DAMPING;
  }

  // Gravity
  applyGravity(w, dt);

  // Position update
  w.x += w.vx * dt;
  w.y += w.vy * dt;

  // Fire
  if (keys.has('Space')) {
    const cooldown = w.level >= 2 ? FIRE_COOLDOWN * 0.7 : FIRE_COOLDOWN;
    if (w.time - lastFireTime >= cooldown && w.energy >= 5) {
      lastFireTime = w.time;
      w.energy -= 5;
      const speed = SHOT_SPEED * (w.level >= 2 ? 1.2 : 1.0);

      // Auto-aim: find nearest enemy in cone
      let targetAngle = w.angle;
      let bestDist = Infinity;
      for (const e of w.enemies) {
        if (e.hp <= 0) continue;
        const d = dist(w.x, w.y, e.x, e.y);
        if (d > 800) continue;
        const angleToEnemy = Math.atan2(e.y - w.y, e.x - w.x);
        let diff = angleToEnemy - w.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < AIM_CONE && d < bestDist) {
          bestDist = d;
          targetAngle = angleToEnemy;
        }
      }

      w.shots.push({
        x: w.x + Math.cos(targetAngle) * 15,
        y: w.y + Math.sin(targetAngle) * 15,
        vx: Math.cos(targetAngle) * speed,
        vy: Math.sin(targetAngle) * speed,
        life: SHOT_LIFE,
        hostile: false
      });

      // Muzzle flash particles
      for (let i = 0; i < 3; i++) {
        w.particles.push({
          x: w.x + Math.cos(targetAngle) * 15,
          y: w.y + Math.sin(targetAngle) * 15,
          vx: Math.cos(targetAngle) * (100 + Math.random() * 50),
          vy: Math.sin(targetAngle) * (100 + Math.random() * 50),
          life: 0.15, color: '#ffff00'
        });
      }
    }
  }

  // Energy regen
  w.energy = Math.min(100, w.energy + 8 * dt);

  // Shield regen (delayed after damage)
  if (w.shield < 50) {
    const timeSinceDamage = w.time - (w.messageTime || 0);
    if (timeSinceDamage > SHIELD_REGEN_DELAY) {
      w.shield = Math.min(50, w.shield + SHIELD_REGEN_RATE * dt);
    }
  }

  // Collision with bodies (crash)
  for (const body of w.bodies) {
    const d = dist(w.x, w.y, body.x, body.y);
    if (d < body.r + 10) {
      damage(w, 20);
      w.crashes++;
      // Bounce away
      const nx = (w.x - body.x) / d;
      const ny = (w.y - body.y) / d;
      w.vx = nx * Math.abs(w.vx) * 0.5 + nx * 30;
      w.vy = ny * Math.abs(w.vy) * 0.5 + ny * 30;
      break;
    }
  }

  // Collision with rocks
  for (const rock of w.rocks) {
    if (rock.amount <= 0) continue;
    const d = dist(w.x, w.y, rock.x, rock.y);
    if (d < rock.r + 8) {
      damage(w, 5);
      const nx = (w.x - rock.x) / Math.max(d, 1);
      const ny = (w.y - rock.y) / Math.max(d, 1);
      w.vx += nx * 20;
      w.vy += ny * 20;
      break;
    }
  }

  // Collect loot
  for (let i = w.loot.length - 1; i >= 0; i--) {
    const d = dist(w.x, w.y, w.loot[i].x, w.loot[i].y);
    if (d < 30) {
      w.pickups++;
      const ores = ['iron', 'titanium', 'crystal', 'fuel'];
      const ore = ores[Math.floor(Math.random() * ores.length)];
      w.cargo[ore] = (w.cargo[ore] || 0) + 1;
      w.loot.splice(i, 1);
    }
  }
}

function updateEnemies(w: World, dt: number): void {
  for (let i = 0; i < w.enemies.length; i++) {
    const e = w.enemies[i];
    if (e.hp <= 0) continue;

    const dToPlayer = dist(e.x, e.y, w.x, w.y);
    const angleToPlayer = Math.atan2(w.y - e.y, w.x - e.x);

    // AI mode selection
    if (dToPlayer < ENEMY_CHASE_RANGE && w.phase === 'play') {
      e.mode = 'chase';
    } else if (e.hp < 15) {
      e.mode = 'retreat';
    } else {
      e.mode = 'patrol';
    }

    let speed: number;
    let targetAngle: number;

    switch (e.mode) {
      case 'chase':
        speed = ENEMY_CHASE_SPEED * (w.level >= 2 ? 0.9 : 1.0);
        targetAngle = angleToPlayer;
        break;
      case 'retreat':
        speed = ENEMY_CHASE_SPEED;
        targetAngle = angleToPlayer + Math.PI;
        break;
      default:
        speed = ENEMY_PATROL_SPEED;
        e.angle += 0.5 * dt;
        targetAngle = e.angle;
        break;
    }

    // Avoid bodies
    let avoidX = 0, avoidY = 0;
    for (const body of w.bodies) {
      const dToBody = dist(e.x, e.y, body.x, body.y);
      if (dToBody < body.r + 60) {
        const awayAngle = Math.atan2(e.y - body.y, e.x - body.x);
        avoidX += Math.cos(awayAngle) * 100;
        avoidY += Math.sin(awayAngle) * 100;
      }
    }

    const moveAngle = targetAngle + (avoidX !== 0 || avoidY !== 0 ? Math.atan2(avoidY, avoidX) : 0);
    e.vx = Math.cos(moveAngle) * speed;
    e.vy = Math.sin(moveAngle) * speed;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.angle = moveAngle;

    // Shooting at player
    if (e.mode === 'chase' && dToPlayer < 500 && w.phase === 'play') {
      const lastFire = lastHostileFire[i] || -10;
      if (w.time - lastFire >= ENEMY_FIRE_COOLDOWN) {
        lastHostileFire[i] = w.time;

        // Aim with slight inaccuracy
        const spread = (Math.random() - 0.5) * 0.2;
        const shotAngle = angleToPlayer + spread;
        w.shots.push({
          x: e.x + Math.cos(shotAngle) * 12,
          y: e.y + Math.sin(shotAngle) * 12,
          vx: Math.cos(shotAngle) * ENEMY_SHOT_SPEED,
          vy: Math.sin(shotAngle) * ENEMY_SHOT_SPEED,
          life: SHOT_LIFE,
          hostile: true
        });
      }
    }

    // Enemy collision with player (ramming) — once per approach
    if (dToPlayer < 20 && w.phase === 'play' && e.cooldown <= 0) {
      damage(w, 10);
      e.hp -= 5;
      e.cooldown = 2.0;
      // Bounce enemy away from player
      const awayAngle = Math.atan2(e.y - w.y, e.x - w.x);
      e.vx = Math.cos(awayAngle) * ENEMY_CHASE_SPEED;
      e.vy = Math.sin(awayAngle) * ENEMY_CHASE_SPEED;
    }
    if (e.cooldown > 0) e.cooldown -= dt;
  }

  // Remove dead enemies and create salvage
  for (let i = w.enemies.length - 1; i >= 0; i--) {
    if (w.enemies[i].hp <= 0) {
      const e = w.enemies[i];
      w.kills++;
      // Explosion particles
      for (let p = 0; p < 12; p++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 100;
        w.particles.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          life: 0.5 + Math.random() * 0.5, color: '#ff6600'
        });
      }
      // Drop loot
      w.loot.push({ x: e.x, y: e.y });
      if (Math.random() > 0.5) {
        w.loot.push({ x: e.x + 10, y: e.y + 10 });
      }
      w.enemies.splice(i, 1);
    }
  }
}

function updateShots(w: World, dt: number): void {
  for (let i = w.shots.length - 1; i >= 0; i--) {
    const s = w.shots[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;

    if (s.life <= 0) {
      w.shots.splice(i, 1);
      continue;
    }

    // Hit detection: player shots vs enemies
    if (!s.hostile) {
      for (const e of w.enemies) {
        if (e.hp <= 0) continue;
        const d = dist(s.x, s.y, e.x, e.y);
        if (d < 15) {
          e.hp -= 10;
          w.shots.splice(i, 1);
          // Hit particles
          for (let p = 0; p < 4; p++) {
            const a = Math.random() * Math.PI * 2;
            w.particles.push({
              x: s.x, y: s.y,
              vx: Math.cos(a) * 50, vy: Math.sin(a) * 50,
              life: 0.3, color: '#ffaa00'
            });
          }
          break;
        }
      }
    } else {
      // Hostile shots vs player
      const d = dist(s.x, s.y, w.x, w.y);
      if (d < 12 && w.phase === 'play') {
        damage(w, 8);
        w.shots.splice(i, 1);
        for (let p = 0; p < 3; p++) {
          const a = Math.random() * Math.PI * 2;
          w.particles.push({
            x: s.x, y: s.y,
            vx: Math.cos(a) * 40, vy: Math.sin(a) * 40,
            life: 0.2, color: '#ff0000'
          });
        }
        continue;
      }
    }

    // Shots don't collide with star bodies (gameplay decision)
    // Only check non-star bodies for collision
    let removed = false;
    for (const body of w.bodies) {
      if (body.kind === 'star') continue;
      const d = dist(s.x, s.y, body.x, body.y);
      if (d < body.r) {
        w.shots.splice(i, 1);
        removed = true;
        break;
      }
    }
    if (removed) continue;
  }
}

function updateParticles(w: World, dt: number): void {
  for (let i = w.particles.length - 1; i >= 0; i--) {
    const p = w.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      w.particles.splice(i, 1);
    }
  }
}

export function step(w: World, keys: Set<string>, dt: number): void {
  if (w.phase !== 'play') return;

  w.time += dt;

  updateMoons(w, dt);
  updatePlayer(w, keys, dt);
  updateEnemies(w, dt);
  updateShots(w, dt);
  updateParticles(w, dt);

  // Clamp values to prevent NaN
  if (!Number.isFinite(w.x)) w.x = 0;
  if (!Number.isFinite(w.y)) w.y = 0;
  if (!Number.isFinite(w.vx)) w.vx = 0;
  if (!Number.isFinite(w.vy)) w.vy = 0;
  if (!Number.isFinite(w.angle)) w.angle = 0;
  if (!Number.isFinite(w.omega)) w.omega = 0;
}
