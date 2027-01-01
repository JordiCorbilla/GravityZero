import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGameInstance } from '../src/services/Bootstrapper';
import { Player } from '../src/entities/Player';
import { Projectile } from '../src/entities/Projectile';
import { UniverseGenerator } from '../src/services/UniverseGeneration';
import { PhysicsEngine } from '../src/systems/Physics';
import { InputManager } from '../src/systems/Input';

afterEach(() => vi.unstubAllGlobals());

describe('world initialization', () => {
  it('produces finite positions and positive radii for different seeds', () => {
    const generator = new UniverseGenerator();
    for (const seed of [0, 1, -1, 2048, 2500, 4294967295, Date.now()]) {
      generator.setSeed(seed);
      const world = generator.generateUniverse();
      expect(world).toHaveLength(135);
      for (const entity of world) {
        expect(Number.isFinite(entity.position?.x)).toBe(true);
        expect(Number.isFinite(entity.position?.y)).toBe(true);
        expect(Number.isFinite(entity.radius)).toBe(true);
        expect(entity.radius).toBeGreaterThan(0);
      }
    }
  });

  it('honors configurable world counts', () => {
    expect(new UniverseGenerator({ starCount: 0, planetCount: 1, asteroidCount: 2, enemyShipCount: 0 }).generateUniverse()).toHaveLength(3);
  });

  it('initializes, draws, updates and resizes a canvas through the bootstrapper', async () => {
    const fillText = vi.fn();
    const gradient = { addColorStop: vi.fn() };
    const context = new Proxy({ fillText, createRadialGradient: () => gradient, createLinearGradient: () => gradient }, {
      get(target, key) { return Reflect.get(target, key) ?? (() => {}); },
    });
    const canvas = { width: 0, height: 0, style: {}, setAttribute: vi.fn(), getContext: () => context };
    const browser = Object.assign(new EventTarget(), { innerWidth: 960, innerHeight: 640, devicePixelRatio: 2 });
    const prepend = vi.fn();
    let nextFrame: FrameRequestCallback | undefined;
    vi.stubGlobal('window', browser);
    vi.stubGlobal('document', { createElement: () => canvas, body: { prepend } });
    vi.stubGlobal('navigator', { maxTouchPoints: 0 });
    vi.stubGlobal('localStorage', { getItem: () => null });
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { nextFrame = callback; return 1; });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    const game = await createGameInstance();
    expect(prepend).toHaveBeenCalledWith(canvas);
    expect(game.getCanvas()).toBe(canvas);
    expect([canvas.width, canvas.height]).toEqual([1920, 1280]);
    game.start();
    expect(game.getGameState()).toBe('playing');
    expect(fillText).toHaveBeenCalledWith('POS -500, 300', 16, 105);
    browser.dispatchEvent(Object.assign(new Event('keydown'), { code: 'KeyD', key: 'd' }));
    const start = performance.now();
    for (let frame = 1; frame <= 120; frame++) nextFrame?.(start + frame * (1000 / 60));
    const positions = fillText.mock.calls.filter(([text]) => String(text).startsWith('POS '));
    expect(Number(positions.at(-1)?.[0].match(/-?\d+/)?.[0])).toBeGreaterThan(-350);
    game.resize(800, 500);
    expect([canvas.width, canvas.height]).toEqual([1600, 1000]);
    game.stop();
  });
});

describe('repaired entity and simulation interfaces', () => {
  it('uses shields first and marks a destroyed player as non-renderable', () => {
    const player = new Player({ x: 0, y: 0 });
    player.takeDamage(60);
    expect(player.getStats()).toMatchObject({ hull: 90, shields: 0 });
    player.takeDamage(100);
    expect(player.isDead).toBe(true);
    expect(player.isRenderable).toBe(false);
  });

  it('integrates ship velocity in seconds', () => {
    const player = new Player({ x: 10, y: 20 });
    player.setVelocity(100, -50);
    player.update(0.5);
    expect(player.position).toEqual({ x: 60, y: -5 });
  });

  it('updates and expires projectiles with finite coordinates', () => {
    const projectile = new Projectile({ x: 0, y: 0 }, { x: 100, y: 50 }, undefined, { life: 0.2 });
    projectile.update(0.1);
    expect(projectile.position.x).toBeGreaterThan(0);
    expect(projectile.position.y).toBeGreaterThan(0);
    projectile.update(0.2);
    expect(projectile.isDead).toBe(true);
  });

  it('computes escape velocity consistently with orbital velocity', () => {
    const physics = new PhysicsEngine();
    expect(physics.escapeVelocity(100, 1e14)).toBeCloseTo(physics.calculateOrbitalVelocity(100, 1e14).x * Math.SQRT2);
  });

  it('tracks consistent keyboard codes and clears input on blur', () => {
    const browser = new EventTarget();
    vi.stubGlobal('window', browser);
    vi.stubGlobal('navigator', { maxTouchPoints: 0 });
    const input = new InputManager();
    input.init();
    browser.dispatchEvent(Object.assign(new Event('keydown'), { code: 'KeyW', key: 'w' }));
    expect(input.getMovement()).toEqual({ x: 0, y: -1 });
    browser.dispatchEvent(new Event('blur'));
    expect(input.getMovement()).toEqual({ x: 0, y: 0 });
  });
});
