import { World, createWorld, encode, decode } from './flight/model';
import { interact, trade } from './flight/economy';
import { step } from './flight/simulation';
import { render } from './flight/scene';
import { createUI } from './flight/cockpit';

const SAVE_KEY = 'gravity-zero-v2';
const DT = 1 / 60;
const AUTOSAVE_INTERVAL = 30;

let world: World = createWorld(0);
let gameActive = false;
let canvas: HTMLCanvasElement;
let ctx: CanvasRenderingContext2D;
let keys = new Set<string>();
let screen = 'menu';
let running = false;
let lastTime = 0;
let accumulator = 0;
let autosaveTimer = 0;
let syncUI: ((s: string) => void) | null = null;
let muted = false;

let audioCtx: AudioContext | null = null;

function ensureAudio(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext();
  return audioCtx;
}

function playSound(type: string): void {
  if (muted) return;
  try {
    const ac = ensureAudio();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    const t = ac.currentTime;
    switch (type) {
      case 'fire':
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(200, t + 0.1);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        osc.start(t); osc.stop(t + 0.15);
        break;
      case 'mine':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, t);
        osc.frequency.exponentialRampToValueAtTime(600, t + 0.2);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.start(t); osc.stop(t + 0.25);
        break;
      case 'dock':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, t);
        osc.frequency.setValueAtTime(660, t + 0.1);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.start(t); osc.stop(t + 0.3);
        break;
      case 'undock':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, t);
        osc.frequency.exponentialRampToValueAtTime(330, t + 0.2);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.start(t); osc.stop(t + 0.25);
        break;
      case 'hit':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.15);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.start(t); osc.stop(t + 0.2);
        break;
      case 'explode':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.exponentialRampToValueAtTime(30, t + 0.4);
        gain.gain.setValueAtTime(0.25, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.start(t); osc.stop(t + 0.5);
        break;
      case 'trade':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523, t);
        osc.frequency.setValueAtTime(784, t + 0.08);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.start(t); osc.stop(t + 0.2);
        break;
      case 'win':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523, t);
        osc.frequency.setValueAtTime(659, t + 0.15);
        osc.frequency.setValueAtTime(784, t + 0.3);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
        osc.start(t); osc.stop(t + 0.6);
        break;
      case 'lose':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, t);
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.8);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
        osc.start(t); osc.stop(t + 0.9);
        break;
      default:
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.start(t); osc.stop(t + 0.1);
        break;
    }
  } catch (_) { /* audio not available */ }
}

function saveGame(): void {
  if (!gameActive) return;
  try {
    localStorage.setItem(SAVE_KEY, encode(world));
  } catch (_) { /* storage full or unavailable */ }
}

function loadGame(): World | null {
  try {
    const text = localStorage.getItem(SAVE_KEY);
    if (text) return decode(text);
  } catch (_) { /* corrupt save */ }
  return null;
}

function hasSave(): boolean {
  try {
    return localStorage.getItem(SAVE_KEY) !== null;
  } catch (_) { return false; }
}

function deleteSave(): void {
  try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
}

function resizeCanvas(): void {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function handleCommand(action: string): void {
  switch (action) {
    case 'new': {
      world = createWorld(Date.now());
      gameActive = true;
      saveGame();
      screen = 'play';
      playSound('dock');
      return;
    }
    case 'continue': {
      const loaded = loadGame();
      if (loaded) {
        world = loaded;
        gameActive = true;
        screen = 'play';
        playSound('dock');
      } else {
        world = createWorld(Date.now());
        gameActive = true;
        screen = 'play';
      }
      return;
    }
    case 'pause': {
      if (screen === 'play') {
        screen = 'paused';
        saveGame();
      } else if (screen === 'paused' || screen === 'inventory' || screen === 'map' || screen === 'journal' || screen === 'settings') {
        screen = 'play';
      }
      break;
    }
    case 'resume': {
      screen = 'play';
      break;
    }
    case 'menu': {
      screen = 'menu';
      gameActive = false;
      saveGame();
      break;
    }
    case 'settings': {
      screen = 'settings';
      break;
    }
    case 'inventory': {
      if (screen === 'play') screen = 'inventory';
      else if (screen === 'inventory') screen = 'play';
      break;
    }
    case 'map': {
      if (screen === 'play') screen = 'map';
      else if (screen === 'map') screen = 'play';
      break;
    }
    case 'journal': {
      if (screen === 'play') screen = 'journal';
      else if (screen === 'journal') screen = 'play';
      break;
    }
    case 'interact': {
      if (gameActive && world.phase === 'play') {
        const wasDocked = world.docked;
        interact(world);
        if (!wasDocked && world.docked) {
          playSound('dock');
          screen = 'dock';
        } else if (wasDocked && !world.docked) {
          playSound('undock');
          screen = 'play';
        }
        saveGame();
      }
      break;
    }
    case 'assist': {
      world.assist = !world.assist;
      saveGame();
      break;
    }
    case 'mute': {
      muted = !muted;
      break;
    }
    case 'accept':
    case 'sell':
    case 'fuel':
    case 'repair':
    case 'upgrade':
    case 'jump': {
      if (gameActive && world.docked) {
        trade(world, action);
        playSound('trade');
        if (world.phase === 'won') {
          screen = 'won';
          playSound('win');
        }
        saveGame();
      }
      break;
    }
  }
}

function onKeyDown(e: KeyboardEvent): void {
  if (e.repeat) return;

  if (e.code === 'Space' && screen === 'play') {
    e.preventDefault();
  }

  keys.add(e.code);

  switch (e.code) {
    case 'KeyE':
      handleCommand('interact');
      break;
    case 'Escape':
      if (screen === 'inventory' || screen === 'map' || screen === 'journal' || screen === 'settings') {
        screen = 'play';
      } else {
        handleCommand('pause');
      }
      break;
    case 'KeyI':
      handleCommand('inventory');
      break;
    case 'KeyM':
      handleCommand('map');
      break;
    case 'KeyJ':
      handleCommand('journal');
      break;
    case 'KeyF':
      handleCommand('assist');
      break;
  }
}

function onKeyUp(e: KeyboardEvent): void {
  keys.delete(e.code);
}

function onWheel(e: WheelEvent): void {
  if (!gameActive || screen !== 'play') return;
  e.preventDefault();
  const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
  world.zoom = Math.max(0.2, Math.min(3, world.zoom * zoomFactor));
}

function onPointerDown(e: PointerEvent): void {
  if (gameActive && screen === 'play') {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    if (dx !== 0 || dy !== 0) {
      world.angle = Math.atan2(dy, dx);
    }
  }
}

function gameLoop(timestamp: number): void {
  if (!running) return;

  if (lastTime === 0) lastTime = timestamp;
  const frameDt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  if (gameActive && screen === 'play') {
    const prevShots = world.shots.length;
    const prevEnemies = world.enemies.length;
    const prevHull = world.hull;
    const prevKills = world.kills;

    accumulator += frameDt;
    while (accumulator >= DT) {
      step(world, keys, DT);
      accumulator -= DT;
    }

    if (world.shots.length > prevShots) playSound('fire');
    if (world.enemies.length < prevEnemies || world.kills > prevKills) playSound('explode');
    if (world.hull < prevHull) playSound('hit');

    if (world.phase === 'lost') {
      screen = 'lost';
      gameActive = false;
      playSound('lose');
      deleteSave();
    } else if (world.phase === 'won') {
      screen = 'won';
      gameActive = false;
      playSound('win');
    }

    autosaveTimer += frameDt;
    if (autosaveTimer >= AUTOSAVE_INTERVAL) {
      autosaveTimer = 0;
      saveGame();
    }
  }

  const w = window.innerWidth;
  const h = window.innerHeight;
  ctx.fillStyle = '#060a18';
  ctx.fillRect(0, 0, w, h);

  if (gameActive) {
    render(ctx, world, w, h);
  } else {
    drawMenuStars(ctx, w, h, timestamp);
  }

  if (syncUI) syncUI(screen);

  requestAnimationFrame(gameLoop);
}

let menuStarSeed = 42;
let menuStars: Array<{ x: number; y: number; r: number; a: number }> | null = null;

function drawMenuStars(ctx2: CanvasRenderingContext2D, cw: number, ch: number, time: number): void {
  if (!menuStars) {
    menuStars = [];
    let s = menuStarSeed;
    const rng = () => { s = (s * 16807) % 2147483647; return (s & 0x7fffffff) / 2147483647; };
    for (let i = 0; i < 300; i++) {
      menuStars.push({
        x: rng() * cw,
        y: rng() * ch,
        r: 0.5 + rng() * 1.5,
        a: 0.3 + rng() * 0.7
      });
    }
  }
  const t = time / 1000;
  for (const star of menuStars) {
    const flicker = 0.8 + 0.2 * Math.sin(t * 2 + star.x * 0.1);
    ctx2.globalAlpha = star.a * flicker;
    ctx2.fillStyle = '#c8dce8';
    ctx2.beginPath();
    ctx2.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx2.fill();
  }
  ctx2.globalAlpha = 1;
}

function init(): void {
  document.getElementById('startup-status')?.remove();

  canvas = document.createElement('canvas');
  canvas.id = 'game-canvas';
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.zIndex = '0';
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d')!;

  resizeCanvas();

  const root = document.body;
  syncUI = createUI(root, () => world, handleCommand, keys);

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('resize', () => {
    resizeCanvas();
    menuStars = null;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  running = true;
  lastTime = 0;
  requestAnimationFrame(gameLoop);
}

init();
