import { UniverseGenerator } from '../services/UniverseGeneration';

export interface Point { x: number; y: number }

export interface Rock {
  x: number; y: number; r: number; ore: string; amount: number;
}

export interface Enemy {
  x: number; y: number; vx: number; vy: number;
  hp: number; cooldown: number; angle: number; mode: string;
}

export interface Body {
  x: number; y: number; r: number; mu: number; kind: string;
  parent?: number; orbitRadius?: number; orbitAngle?: number; orbitSpeed?: number;
}

export interface Shot {
  x: number; y: number; vx: number; vy: number; life: number; hostile: boolean;
}

export interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; color: string;
}

export interface Wreck {
  x: number; y: number; salvage: Record<string, number>; collected: boolean;
}

export interface Anomaly {
  x: number; y: number; kind: string; radius: number; triggered: boolean;
}

export interface MissionState {
  accepted: boolean;
  mineTarget: number;
  killTarget: number;
  creditTarget: number;
  upgradeLevel: number;
  returnedHome: boolean;
  jumped: boolean;
}

export interface World {
  seed: number;
  time: number;
  x: number; y: number;
  vx: number; vy: number;
  angle: number; omega: number;
  hull: number; shield: number; fuel: number; energy: number;
  credits: number; level: number; kills: number; mined: number; zoom: number;
  crashes: number; pickups: number;
  assist: boolean; docked: boolean; contract: boolean;
  cargo: Record<string, number>;
  phase: 'play' | 'lost' | 'won';
  station: Point;
  rocks: Rock[];
  enemies: Enemy[];
  bodies: Body[];
  shots: Shot[];
  loot: Point[];
  particles: Particle[];
  message: string;
  messageTime: number;
  wrecks: Wreck[];
  anomalies: Anomaly[];
  mission: MissionState;
}

const SAVE_KEY = 'gravity-zero-v2';
const SAVE_VERSION = 2;

interface SaveWrapper {
  version: number;
  world: World;
}

function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return (): number => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

function inStartLane(x: number, y: number, r: number): boolean {
  if (y >= -60 && y <= 60 && x >= -80 && x <= 520) return true;
  if (dist(x, y, 0, 0) < 100 + r) return true;
  return false;
}

function safePosition(
  rng: () => number,
  minDist: number,
  maxDist: number,
  radius: number
): { x: number; y: number } {
  for (let attempt = 0; attempt < 200; attempt++) {
    const a = rng() * Math.PI * 2;
    const d = minDist + rng() * (maxDist - minDist);
    const px = Math.cos(a) * d;
    const py = Math.sin(a) * d;
    if (!inStartLane(px, py, radius)) {
      return { x: px, y: py };
    }
  }
  const fallbackAngle = rng() * Math.PI * 2;
  const fd = maxDist + 100;
  return { x: Math.cos(fallbackAngle) * fd, y: Math.sin(fallbackAngle) * fd };
}

export function createWorld(seed: number): World {
  const gen = new UniverseGenerator();
  gen.setSeed(seed);
  const rng = mulberry32(seed);

  const asteroidsData = gen.generateAsteroids(30);
  const planetsData = gen.generatePlanets(3);
  const enemiesData = gen.generateEnemyShips(4);

  const rocks: Rock[] = [];
  const oreTypes = ['iron', 'titanium', 'crystal', 'fuel', 'rare'];

  // Starter iron rock at (150,0) with amount >= 3
  rocks.push({ x: 150, y: 0, r: 18, ore: 'iron', amount: 5 });

  for (let i = 0; i < asteroidsData.length; i++) {
    const a = asteroidsData[i];
    let ax: number, ay: number, ar: number;
    if (a.position) {
      ax = a.position.x;
      ay = a.position.y;
    } else {
      const pos = safePosition(rng, 200, 3000, 15);
      ax = pos.x;
      ay = pos.y;
    }
    ar = a.radius ?? (10 + rng() * 20);

    if (inStartLane(ax, ay, ar) && dist(ax, ay, 0, 0) > 80) {
      const angle = Math.atan2(ay, ax);
      const pushDist = 520 + rng() * 200;
      ax = Math.cos(angle) * pushDist;
      ay = Math.sin(angle) * pushDist;
    }

    const oreIdx = Math.floor(rng() * oreTypes.length);
    const ore = oreTypes[oreIdx];
    const amount = 3 + Math.floor(rng() * 8);
    rocks.push({ x: ax, y: ay, r: ar, ore, amount });
  }

  // Ensure enough ore for upgrades (need at least 50 credits worth)
  let totalIron = rocks.filter(r => r.ore === 'iron').reduce((s, r) => s + r.amount, 0);
  if (totalIron < 10) {
    for (let i = 0; i < 3; i++) {
      const pos = safePosition(rng, 200, 1500, 18);
      rocks.push({ x: pos.x, y: pos.y, r: 16 + rng() * 10, ore: 'iron', amount: 5 });
    }
  }

  const bodies: Body[] = [];

  // Central star placed far from station so clearance > 85
  bodies.push({ x: 3000, y: 0, r: 80, mu: 50000, kind: 'star' });

  // Planets from generator — ensure minimum distance for station clearance
  for (let i = 0; i < planetsData.length; i++) {
    const p = planetsData[i];
    let px: number, py: number, pr: number;
    if (p.position) {
      px = p.position.x;
      py = p.position.y;
    } else {
      const minOrbit = 400 + i * 600;
      const pos = safePosition(rng, minOrbit, minOrbit + 800, 50);
      px = pos.x;
      py = pos.y;
    }
    pr = p.radius ?? (30 + rng() * 40);

    // Ensure clearance from station > 85
    const distFromStation = Math.hypot(px, py);
    if (distFromStation - pr <= 85) {
      const pushDist = pr + 200;
      const angle = Math.atan2(py, px);
      px = Math.cos(angle) * pushDist;
      py = Math.sin(angle) * pushDist;
    }

    const mu = 2000 + rng() * 8000;
    bodies.push({ x: px, y: py, r: pr, mu, kind: 'planet' });

    // At least one moon with parent and orbit info (on first planet)
    if (i === 0) {
      const moonOrbitR = pr + 60 + rng() * 40;
      const moonAngle = rng() * Math.PI * 2;
      const mx = px + Math.cos(moonAngle) * moonOrbitR;
      const my = py + Math.sin(moonAngle) * moonOrbitR;
      bodies.push({
        x: mx, y: my, r: 10 + rng() * 8, mu: 200 + rng() * 300, kind: 'moon',
        parent: bodies.length - 1,
        orbitRadius: moonOrbitR,
        orbitAngle: moonAngle,
        orbitSpeed: 0.3 + rng() * 0.5
      });
    }
  }

  // Additional moons for variety
  for (let i = 1; i < bodies.length; i++) {
    if (bodies[i].kind === 'planet' && rng() > 0.5) {
      const moonOrbitR = bodies[i].r + 40 + rng() * 60;
      const moonAngle = rng() * Math.PI * 2;
      const mx = bodies[i].x + Math.cos(moonAngle) * moonOrbitR;
      const my = bodies[i].y + Math.sin(moonAngle) * moonOrbitR;
      // Ensure moon clearance from station > 85
      if (Math.hypot(mx, my) - bodies[i].r <= 85) continue;
      bodies.push({
        x: mx, y: my, r: 8 + rng() * 6, mu: 100 + rng() * 200, kind: 'moon',
        parent: i,
        orbitRadius: moonOrbitR,
        orbitAngle: moonAngle,
        orbitSpeed: 0.2 + rng() * 0.6
      });
    }
  }

  const enemies: Enemy[] = [];

  // First enemy at (460,0) as required
  enemies.push({
    x: 460, y: 0, vx: 0, vy: 0,
    hp: 30, cooldown: 0, angle: Math.PI, mode: 'patrol'
  });

  // At least 3 more pirates from generator (total >= 4 enemies)
  for (let i = 0; i < enemiesData.length; i++) {
    const e = enemiesData[i];
    let ex: number, ey: number;
    if (e.position) {
      ex = e.position.x;
      ey = e.position.y;
    } else {
      const pos = safePosition(rng, 600, 2500, 20);
      ex = pos.x;
      ey = pos.y;
    }
    enemies.push({
      x: ex, y: ey, vx: 0, vy: 0,
      hp: 20 + Math.floor(rng() * 30), cooldown: 0,
      angle: rng() * Math.PI * 2, mode: 'patrol'
    });
  }

  // Ensure at least 4 enemies total (1 fixed + 3 from generator minimum)
  while (enemies.length < 4) {
    const pos = safePosition(rng, 700, 2500, 20);
    enemies.push({
      x: pos.x, y: pos.y, vx: 0, vy: 0,
      hp: 25 + Math.floor(rng() * 20), cooldown: 0,
      angle: rng() * Math.PI * 2, mode: 'patrol'
    });
  }

  // Wrecks (abandoned spacecraft)
  const wrecks: Wreck[] = [];
  for (let i = 0; i < 5; i++) {
    const pos = safePosition(rng, 300, 2800, 15);
    wrecks.push({
      x: pos.x, y: pos.y,
      salvage: {
        iron: Math.floor(rng() * 4),
        titanium: Math.floor(rng() * 3),
        crystal: Math.floor(rng() * 2),
        fuel: Math.floor(rng() * 5),
        rare: rng() > 0.7 ? 1 : 0
      },
      collected: false
    });
  }

  // Anomalies (hidden)
  const anomalies: Anomaly[] = [];
  const anomalyKinds = ['nebula', 'gravity_well', 'signal', 'debris_field'];
  for (let i = 0; i < 4; i++) {
    const pos = safePosition(rng, 500, 3000, 100);
    anomalies.push({
      x: pos.x, y: pos.y,
      kind: anomalyKinds[i % anomalyKinds.length],
      radius: 80 + rng() * 120,
      triggered: false
    });
  }

  const world: World = {
    seed,
    time: 0,
    x: 0, y: 0,
    vx: 0, vy: 0,
    angle: 0, omega: 0,
    hull: 100, shield: 50, fuel: 100, energy: 100,
    credits: 0, level: 1, kills: 0, mined: 0, zoom: 1,
    crashes: 0, pickups: 0,
    assist: true, docked: false, contract: false,
    cargo: { iron: 0, titanium: 0, crystal: 0, fuel: 0, rare: 0 },
    phase: 'play',
    station: { x: 0, y: 0 },
    rocks,
    enemies,
    bodies,
    shots: [],
    loot: [],
    particles: [],
    message: '',
    messageTime: 0,
    wrecks,
    anomalies,
    mission: {
      accepted: false,
      mineTarget: 3,
      killTarget: 1,
      creditTarget: 50,
      upgradeLevel: 2,
      returnedHome: false,
      jumped: false
    }
  };

  return world;
}

export function encode(w: World): string {
  const wrapper: SaveWrapper = { version: SAVE_VERSION, world: w };
  return JSON.stringify(wrapper);
}

export function decode(text: string): World {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return createWorld(12345);
  }

  if (parsed === null || typeof parsed !== 'object') {
    return createWorld(12345);
  }

  const wrapper = parsed as Partial<SaveWrapper>;

  if (wrapper.version !== SAVE_VERSION || !wrapper.world || typeof wrapper.world !== 'object') {
    return createWorld(12345);
  }

  const w = wrapper.world as unknown as Record<string, unknown>;

  // Validate required numeric fields
  const requiredNumbers = [
    'seed', 'time', 'x', 'y', 'vx', 'vy', 'angle', 'omega',
    'hull', 'shield', 'fuel', 'energy', 'credits', 'level',
    'kills', 'mined', 'zoom'
  ];

  for (const key of requiredNumbers) {
    if (typeof w[key] !== 'number' || !isFinite(w[key] as number)) {
      return createWorld(12345);
    }
  }

  // Validate required booleans
  const requiredBools = ['assist', 'docked', 'contract'];
  for (const key of requiredBools) {
    if (typeof w[key] !== 'boolean') {
      return createWorld(12345);
    }
  }

  // Validate phase
  const validPhases = ['play', 'lost', 'won'];
  if (!validPhases.includes(w.phase as string)) {
    return createWorld(12345);
  }

  // Validate cargo
  if (!w.cargo || typeof w.cargo !== 'object') {
    return createWorld(12345);
  }
  const cargoKeys = ['iron', 'titanium', 'crystal', 'fuel', 'rare'];
  for (const key of cargoKeys) {
    if (typeof (w.cargo as Record<string, unknown>)[key] !== 'number') {
      return createWorld(12345);
    }
  }

  // Validate arrays exist
  const requiredArrays = ['rocks', 'enemies', 'bodies', 'shots', 'loot', 'particles'];
  for (const key of requiredArrays) {
    if (!Array.isArray(w[key])) {
      return createWorld(12345);
    }
  }

  // Validate station
  if (!w.station || typeof w.station !== 'object') {
    return createWorld(12345);
  }

  // Validate message fields
  if (typeof w.message !== 'string' || typeof w.messageTime !== 'number') {
    return createWorld(12345);
  }

  // Reconstruct with defaults for optional fields that may be missing from old saves
  const result: World = {
    seed: w.seed as number,
    time: w.time as number,
    x: w.x as number,
    y: w.y as number,
    vx: w.vx as number,
    vy: w.vy as number,
    angle: w.angle as number,
    omega: w.omega as number,
    hull: w.hull as number,
    shield: w.shield as number,
    fuel: w.fuel as number,
    energy: w.energy as number,
    credits: w.credits as number,
    level: w.level as number,
    kills: w.kills as number,
    mined: w.mined as number,
    zoom: w.zoom as number,
    crashes: typeof w.crashes === 'number' ? (w.crashes as number) : 0,
    pickups: typeof w.pickups === 'number' ? (w.pickups as number) : 0,
    assist: w.assist as boolean,
    docked: w.docked as boolean,
    contract: w.contract as boolean,
    cargo: { ...(w.cargo as Record<string, number>) },
    phase: w.phase as 'play' | 'lost' | 'won',
    station: { x: (w.station as Point).x, y: (w.station as Point).y },
    rocks: w.rocks as Rock[],
    enemies: w.enemies as Enemy[],
    bodies: w.bodies as Body[],
    shots: w.shots as Shot[],
    loot: w.loot as Point[],
    particles: w.particles as Particle[],
    message: w.message as string,
    messageTime: w.messageTime as number,
    wrecks: Array.isArray(w.wrecks) ? (w.wrecks as Wreck[]) : [],
    anomalies: Array.isArray(w.anomalies) ? (w.anomalies as Anomaly[]) : [],
    mission: w.mission && typeof w.mission === 'object' ? (w.mission as MissionState) : {
      accepted: false,
      mineTarget: 3,
      killTarget: 1,
      creditTarget: 50,
      upgradeLevel: 2,
      returnedHome: false,
      jumped: false
    }
  };

  return result;
}

export function saveWorld(w: World): void {
  try {
    localStorage.setItem(SAVE_KEY, encode(w));
  } catch {
    // Storage unavailable or full — silently fail
  }
}

export function loadWorld(): World | null {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    if (!text) return null;
    return decode(text);
  } catch {
    return null;
  }
}

export function hasSave(): boolean {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    if (!text) return false;
    const wrapper = JSON.parse(text) as Partial<SaveWrapper>;
    return wrapper.version === SAVE_VERSION && !!wrapper.world;
  } catch {
    return false;
  }
}

export function deleteSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Silently fail
  }
}
