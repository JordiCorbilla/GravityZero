import { World, Enemy, Shot } from './model';

const THRUST = 120;
const ROTATION_SPEED = 3.5;
const ANGULAR_DAMPING = 0.92;
const LINEAR_DAMPING_ASSIST = 0.97;
const LINEAR_DAMPING_FREE = 0.999;
const FUEL_PER_THRUST = 0.15;
const ENERGY_REGEN = 8;
const SHIELD_REGEN = 2;
const SHOT_SPEED = 400;
const SHOT_LIFE = 2.5;
const PLAYER_SHOT_COOLDOWN = 0.25;
const ENEMY_SHOT_COOLDOWN = 1.5;
const DETECT_RANGE = 350;
const ATTACK_RANGE = 280;
const RETREAT_HP_RATIO = 0.3;
const GRAVITY_SOFTENING = 50;
const SPAWN_PROTECTION_TIME = 4;
const MAX_PARTICLES = 120;

let playerShotTimer = 0;

function dist(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function setMessage(w: World, msg: string): void {
  w.message = msg;
  w.messageTime = w.time;
}

function spawnParticles(w: World, x: number, y: number, count: number, color: string, speed: number): void {
  for (let i = 0; i < count; i++) {
    if (w.particles.length >= MAX_PARTICLES) break;
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.5 + Math.random() * 0.5);
    w.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.3 + Math.random() * 0.6,
      color
    });
  }
}

function applyGravity(w: World): void {
  for (const body of w.bodies) {
    const dx = body.x - w.x;
    const dy = body.y - w.y;
    const dSq = dx * dx + dy * dy + GRAVITY_SOFTENING * GRAVITY_SOFTENING;
    const d = Math.sqrt(dSq);
    const force = body.mu / dSq;
    w.vx += (dx / d) * force * 1 / 60;
    w.vy += (dy / d) * force * 1 / 60;
  }
}

function applyEnemyGravity(e: Enemy, w: World): void {
  for (const body of w.bodies) {
    const dx = body.x - e.x;
    const dy = body.y - e.y;
    const dSq = dx * dx + dy * dy + GRAVITY_SOFTENING * GRAVITY_SOFTENING;
    const d = Math.sqrt(dSq);
    const force = (body.mu * 0.5) / dSq;
    e.vx += (dx / d) * force * 1 / 60;
    e.vy += (dy / d) * force * 1 / 60;
  }
}

function avoidBodies(e: Enemy, w: World): void {
  for (const body of w.bodies) {
    const d = dist(e.x, e.y, body.x, body.y);
    const minDist = body.r + 30;
    if (d < minDist && d > 0.1) {
      const pushStr = (minDist - d) * 2;
      e.vx += ((e.x - body.x) / d) * pushStr;
      e.vy += ((e.y - body.y) / d) * pushStr;
    }
  }
}

function updateMoons(w: World, dt: number): void {
  for (const body of w.bodies) {
    if (body.kind === 'moon' && body.parent !== undefined && body.orbitRadius !== undefined) {
      const parent = w.bodies[body.parent];
      if (!parent) continue;
      body.orbitAngle = ((body.orbitAngle || 0) + (body.orbitSpeed || 0.3) * dt) % (Math.PI * 2);
      body.x = parent.x + Math.cos(body.orbitAngle) * body.orbitRadius;
      body.y = parent.y + Math.sin(body.orbitAngle) * body.orbitRadius;
    }
  }
}

function updateEnemyAI(e: Enemy, w: World, dt: number): void {
  const distToPlayer = dist(e.x, e.y, w.x, w.y);
  const hpRatio = e.hp / (e.hp + 0.01);

  if (distToPlayer < DETECT_RANGE) {
    if (hpRatio < RETREAT_HP_RATIO) {
      e.mode = 'retreat';
    } else if (distToPlayer < ATTACK_RANGE) {
      e.mode = 'attack';
    } else {
      e.mode = 'chase';
    }
  } else {
    e.mode = 'patrol';
  }

  const speed = 80;

  switch (e.mode) {
    case 'patrol': {
      e.angle += 0.5 * dt;
      e.vx = Math.cos(e.angle) * speed * 0.4;
      e.vy = Math.sin(e.angle) * speed * 0.4;
      break;
    }
    case 'chase': {
      const targetAngle = Math.atan2(w.y - e.y, w.x - e.x);
      e.angle = targetAngle;
      e.vx += Math.cos(targetAngle) * speed * dt * 2;
      e.vy += Math.sin(targetAngle) * speed * dt * 2;
      break;
    }
    case 'attack': {
      const targetAngle = Math.atan2(w.y - e.y, w.x - e.x);
      e.angle = targetAngle;
      // Orbit around player
      const perpAngle = targetAngle + Math.PI / 2;
      e.vx += (Math.cos(targetAngle) * 0.5 + Math.cos(perpAngle) * 0.5) * speed * dt * 2;
      e.vy += (Math.sin(targetAngle) * 0.5 + Math.sin(perpAngle) * 0.5) * speed * dt * 2;

      if (e.cooldown <= 0) {
        // Fire at player with slight auto-aim cone
        const aimAngle = targetAngle + (Math.random() - 0.5) * 0.15;
        w.shots.push({
          x: e.x, y: e.y,
          vx: Math.cos(aimAngle) * SHOT_SPEED * 0.8,
          vy: Math.sin(aimAngle) * SHOT_SPEED * 0.8,
          life: SHOT_LIFE,
          hostile: true
        });
        e.cooldown = ENEMY_SHOT_COOLDOWN;
      }
      break;
    }
    case 'retreat': {
      const fleeAngle = Math.atan2(e.y - w.y, e.x - w.x);
      e.angle = fleeAngle;
      e.vx += Math.cos(fleeAngle) * speed * dt * 3;
      e.vy += Math.sin(fleeAngle) * speed * dt * 3;
      break;
    }
  }

  // Limit enemy speed
  const spd = Math.sqrt(e.vx * e.vx + e.vy * e.vy);
  if (spd > speed) {
    e.vx = (e.vx / spd) * speed;
    e.vy = (e.vy / spd) * speed;
  }

  avoidBodies(e, w);
  applyEnemyGravity(e, w);

  e.x += e.vx * dt;
  e.y += e.vy * dt;
  e.cooldown = Math.max(0, e.cooldown - dt);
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

    // Hit detection against bodies
    let hitBody = false;
    for (const body of w.bodies) {
      if (dist(s.x, s.y, body.x, body.y) < body.r) {
        hitBody = true;
        break;
      }
    }
    if (hitBody) {
      spawnParticles(w, s.x, s.y, 3, '#ff8800', 60);
      w.shots.splice(i, 1);
      continue;
    }

    // Hit detection against rocks
    let hitRock = false;
    for (const rock of w.rocks) {
      if (rock.amount > 0 && dist(s.x, s.y, rock.x, rock.y) < rock.r) {
        hitRock = true;
        break;
      }
    }
    if (hitRock) {
      spawnParticles(w, s.x, s.y, 2, '#888888', 40);
      w.shots.splice(i, 1);
      continue;
    }

    if (s.hostile) {
      // Hit player
      const playerRadius = 15;
      if (dist(s.x, s.y, w.x, w.y) < playerRadius) {
        damage(w, 8 + w.level * 2);
        spawnParticles(w, s.x, s.y, 5, '#00ffff', 80);
        w.shots.splice(i, 1);
      }
    } else {
      // Hit enemies
      for (let j = w.enemies.length - 1; j >= 0; j--) {
        const e = w.enemies[j];
        if (dist(s.x, s.y, e.x, e.y) < 18) {
          e.hp -= 12 + w.level * 4;
          spawnParticles(w, s.x, s.y, 4, '#ffaa00', 60);
          w.shots.splice(i, 1);

          if (e.hp <= 0) {
            // Enemy destroyed
            spawnParticles(w, e.x, e.y, 15, '#ff4400', 120);
            spawnParticles(w, e.x, e.y, 8, '#ffaa00', 80);
            w.kills++;
            w.credits += 15;
            // Drop loot
            w.loot.push({ x: e.x + (Math.random() - 0.5) * 20, y: e.y + (Math.random() - 0.5) * 20 });
            w.enemies.splice(j, 1);
            setMessage(w, 'Pirate destroyed! +15 credits');
          }
          break;
        }
      }
    }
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

function checkRockCollision(w: World): void {
  for (const rock of w.rocks) {
    if (rock.amount <= 0) continue;
    const d = dist(w.x, w.y, rock.x, rock.y);
    if (d < rock.r + 12) {
      // Bounce off
      const nx = (w.x - rock.x) / d;
      const ny = (w.y - rock.y) / d;
      const dotProduct = w.vx * nx + w.vy * ny;
      if (dotProduct < 0) {
        w.vx -= 1.5 * dotProduct * nx;
        w.vy -= 1.5 * dotProduct * ny;
      }
      // Push out
      const overlap = rock.r + 12 - d;
      w.x += nx * overlap;
      w.y += ny * overlap;
      if (w.time > SPAWN_PROTECTION_TIME) {
        damage(w, 3);
      }
      spawnParticles(w, w.x, w.y, 3, '#886644', 50);
    }
  }
}

function checkBodyCollision(w: World): void {
  for (const body of w.bodies) {
    const d = dist(w.x, w.y, body.x, body.y);
    if (d < body.r + 12) {
      // Push out and damage
      const nx = (w.x - body.x) / d;
      const ny = (w.y - body.y) / d;
      w.x = body.x + nx * (body.r + 13);
      w.y = body.y + ny * (body.r + 13);
      // Reflect velocity
      const dotProduct = w.vx * nx + w.vy * ny;
      if (dotProduct < 0) {
        w.vx -= 2 * dotProduct * nx;
        w.vy -= 2 * dotProduct * ny;
      }
      if (w.time > SPAWN_PROTECTION_TIME) {
        damage(w, body.kind === 'star' ? 50 : 15);
      }
    }
  }
}

function checkLootCollection(w: World): void {
  for (let i = w.loot.length - 1; i >= 0; i--) {
    if (dist(w.x, w.y, w.loot[i].x, w.loot[i].y) < 30) {
      const ores = ['iron', 'titanium', 'crystal', 'fuel'];
      const ore = ores[Math.floor(Math.random() * ores.length)];
      w.cargo[ore] = (w.cargo[ore] || 0) + 1;
      spawnParticles(w, w.loot[i].x, w.loot[i].y, 4, '#44ff44', 50);
      setMessage(w, `Collected ${ore} from wreckage`);
      w.loot.splice(i, 1);
    }
  }
}

export function damage(w: World, amount: number): void {
  if (w.time < SPAWN_PROTECTION_TIME) return;
  // Shield absorbs first
  const shieldDmg = Math.min(w.shield, amount);
  w.shield -= shieldDmg;
  const remaining = amount - shieldDmg;
  if (remaining > 0) {
    w.hull -= remaining;
  }
  if (w.hull <= 0) {
    w.hull = 0;
    w.phase = 'lost';
    spawnParticles(w, w.x, w.y, 20, '#ff4400', 150);
    setMessage(w, 'Ship destroyed!');
  }
}

export function step(w: World, keys: Set<string>, dt: number): void {
  if (w.phase !== 'play') return;
  if (w.docked) return;

  w.time += dt;

  // Rotation
  if (keys.has('KeyA')) {
    w.omega -= ROTATION_SPEED * dt;
  }
  if (keys.has('KeyD')) {
    w.omega += ROTATION_SPEED * dt;
  }

  // Angular damping
  if (w.assist) {
    w.omega *= ANGULAR_DAMPING;
  } else {
    w.omega *= 0.98;
  }
  w.angle += w.omega * dt;

  // Thrust
  const thrustMultiplier = w.level >= 2 ? 1.3 : 1.0;
  if (keys.has('KeyW') && w.fuel > 0) {
    w.vx += Math.cos(w.angle) * THRUST * thrustMultiplier * dt;
    w.vy += Math.sin(w.angle) * THRUST * thrustMultiplier * dt;
    w.fuel = Math.max(0, w.fuel - FUEL_PER_THRUST * dt);
    // Engine particles
    if (Math.random() < 0.4) {
      spawnParticles(w,
        w.x - Math.cos(w.angle) * 12,
        w.y - Math.sin(w.angle) * 12,
        1, '#ff8844', 60);
    }
  }
  if (keys.has('KeyS') && w.fuel > 0) {
    w.vx -= Math.cos(w.angle) * THRUST * 0.5 * thrustMultiplier * dt;
    w.vy -= Math.sin(w.angle) * THRUST * 0.5 * thrustMultiplier * dt;
    w.fuel = Math.max(0, w.fuel - FUEL_PER_THRUST * 0.5 * dt);
  }

  // Linear damping (assist slows drift)
  if (w.assist) {
    w.vx *= LINEAR_DAMPING_ASSIST;
    w.vy *= LINEAR_DAMPING_ASSIST;
  } else {
    w.vx *= LINEAR_DAMPING_FREE;
    w.vy *= LINEAR_DAMPING_FREE;
  }

  // Gravity
  applyGravity(w);

  // Move player
  w.x += w.vx * dt;
  w.y += w.vy * dt;

  // Energy regen
  w.energy = Math.min(100, w.energy + ENERGY_REGEN * dt);

  // Shield regen (slow)
  w.shield = Math.min(50 + w.level * 10, w.shield + SHIELD_REGEN * dt);

  // Fire weapons
  playerShotTimer = Math.max(0, playerShotTimer - dt);
  if (keys.has('Space') && playerShotTimer <= 0 && w.energy >= 5) {
    const spread = w.level >= 2 ? 0.08 : 0.12;
    const aimAngle = w.angle + (Math.random() - 0.5) * spread;
    w.shots.push({
      x: w.x + Math.cos(w.angle) * 15,
      y: w.y + Math.sin(w.angle) * 15,
      vx: Math.cos(aimAngle) * SHOT_SPEED,
      vy: Math.sin(aimAngle) * SHOT_SPEED,
      life: SHOT_LIFE,
      hostile: false
    });
    w.energy -= 5;
    playerShotTimer = w.level >= 2 ? 0.18 : 0.3;
  }

  // Update enemies
  for (const e of w.enemies) {
    updateEnemyAI(e, w, dt);
  }

  // Update shots
  updateShots(w, dt);

  // Update particles
  updateParticles(w, dt);

  // Update moons
  updateMoons(w, dt);

  // Collisions
  checkRockCollision(w);
  checkBodyCollision(w);
  checkLootCollection(w);

  // Clamp position to prevent NaN
  if (!isFinite(w.x) || !isFinite(w.y)) { w.x = 0; w.y = 0; }
  if (!isFinite(w.vx) || !isFinite(w.vy)) { w.vx = 0; w.vy = 0; }
  if (!isFinite(w.angle) || !isFinite(w.omega)) { w.angle = 0; w.omega = 0; }

  // Message timeout
  if (w.message && w.time - w.messageTime > 4) {
    w.message = '';
  }
}
