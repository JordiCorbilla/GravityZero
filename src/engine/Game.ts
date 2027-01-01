import { InputManager } from '../systems/Input';
import { ParticleSystem, type Particle } from '../systems/Particles';
import { Camera } from '../systems/Camera';
import { PhysicsEngine } from '../systems/Physics';
import { Player } from '../entities/Player';
import type { Vector2 } from '../math/Vector2';

export type GameStateType = 'menu' | 'playing' | 'paused' | 'game_over' | 'victory';

export interface GameStats {
  credits: number;
  mission: string;
  objectivesComplete: number;
  totalResourcesCollected: number;
  enemiesDefeated: number;
}

export interface GameConfig {
  width?: number;
  height?: number;
  title: string;
  saveKey?: string;
}

interface GameState {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  pixelRatio: number;
  particleSystem: ParticleSystem;
  camera: Camera;
  physicsEngine: PhysicsEngine;
  input: InputManager;
}

export interface Entity {
  position?: Vector2;
  radius?: number;
  isRenderable?: boolean;
  isDead?: boolean;
  draw?: (ctx: CanvasRenderingContext2D) => void;
  update?: (dt: number) => void;
}

export class Game {
  private config: GameConfig;
  private state?: GameState;
  private entities: Entity[] = [];
  private player?: Player;
  private lastTime = 0;
  private frameId: number | null = null;
  private gameState: GameStateType = 'menu';
  private stats: GameStats = {
    credits: 0, mission: '', objectivesComplete: 0, totalResourcesCollected: 0, enemiesDefeated: 0,
  };

  constructor(config?: Partial<GameConfig>) {
    this.config = { width: 1280, height: 720, title: 'GRAVITY ZERO', ...config };
  }

  public async init(): Promise<void> {
    if (this.state) return;
    const canvas = document.createElement('canvas');
    canvas.id = 'game-canvas';
    canvas.setAttribute('aria-label', this.config.title);
    canvas.style.display = 'block';
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D rendering is unavailable.');
    const input = new InputManager();
    this.state = {
      canvas, context, width: 0, height: 0, pixelRatio: 1,
      particleSystem: new ParticleSystem(), camera: new Camera(),
      physicsEngine: new PhysicsEngine(), input,
    };
    this.resize(this.config.width ?? 1280, this.config.height ?? 720);
    document.body.prepend(canvas);
    input.init();
    this.loadGame();
  }

  public resize(width: number, height: number): void {
    if (!this.state) return;
    const state = this.state;
    state.width = Math.max(1, Math.floor(width));
    state.height = Math.max(1, Math.floor(height));
    state.pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    state.canvas.width = Math.round(state.width * state.pixelRatio);
    state.canvas.height = Math.round(state.height * state.pixelRatio);
    state.canvas.style.width = state.width + 'px';
    state.canvas.style.height = state.height + 'px';
    this.render();
  }

  public addEntities(entities: Entity[]): void {
    this.entities.push(...entities);
  }

  public setPlayer(player: Player): void {
    if (!this.state) throw new Error('Initialize the game before adding the player.');
    if (this.player) this.entities = this.entities.filter(entity => entity !== this.player);
    this.player = player;
    this.addEntities([player]);
    this.state.camera.setPosition(player.position.x, player.position.y);
  }

  public start(): void {
    if (!this.state) throw new Error('Initialize the game before starting.');
    if (this.frameId !== null) return;
    this.gameState = 'playing';
    this.lastTime = performance.now();
    this.render();
    this.frameId = requestAnimationFrame(this.loop);
  }

  public stop(): void {
    if (this.frameId !== null) cancelAnimationFrame(this.frameId);
    this.frameId = null;
  }

  private loop = (now: number): void => {
    const dt = Math.max(0, Math.min(0.05, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.frameId = null;
    if (this.gameState === 'playing') this.update(dt);
    this.render();
    this.frameId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    const state = this.state;
    if (!state) return;
    state.physicsEngine.step(dt);
    const player = this.player;
    if (player && !player.isDead) {
      const movement = state.input.getMovement();
      const previousVelocity = player.getVelocity();
      const damping = Math.exp(-1.8 * dt);
      let vx = previousVelocity.x * damping + movement.x * 520 * dt;
      let vy = previousVelocity.y * damping + movement.y * 520 * dt;
      const speed = Math.hypot(vx, vy);
      if (speed > 300) { vx *= 300 / speed; vy *= 300 / speed; }
      player.setVelocity(vx, vy);
      player.hasThrust = Math.hypot(movement.x, movement.y) > 0.05;
      const cameraPos = state.camera.getPosition() ?? player.position;
      if (state.input.hasMousePosition()) {
        const dx = state.input.getMouseX() - state.width / 2 + cameraPos.x - player.position.x;
        const dy = state.input.getMouseY() - state.height / 2 + cameraPos.y - player.position.y;
        if (Math.hypot(dx, dy) > 1) player.setRotation(Math.atan2(dy, dx) + Math.PI / 2);
      } else if (player.hasThrust) {
        player.setRotation(Math.atan2(movement.y, movement.x) + Math.PI / 2);
      }
    }
    for (const entity of this.entities) if (!entity.isDead) entity.update?.(dt);
    this.entities = this.entities.filter(entity => !entity.isDead);
    if (player && !player.isDead) state.camera.follow(player.position, dt);
    state.camera.smoothMove(dt);
    state.particleSystem.update(dt);
  }

  private render(): void {
    const state = this.state;
    if (!state) return;
    const { context: ctx, width, height, pixelRatio } = state;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0a0a15';
    ctx.fillRect(0, 0, width, height);
    const cameraPos = state.camera.getPosition() ?? { x: 0, y: 0 };
    this.drawStarfield(ctx, width, height, cameraPos);

    // World-space render. HUD remains in screen-space.
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.translate(-cameraPos.x, -cameraPos.y);
    const renderable = this.entities.filter(e => e.isRenderable && !e.isDead && e !== this.player)
      .sort((a, b) => (b.radius ?? 0) - (a.radius ?? 0));
    for (const entity of renderable) entity.draw?.(ctx);
    for (const particle of state.particleSystem.getParticles()) this.drawParticle(ctx, particle);
    this.player?.draw(ctx);
    ctx.restore();

    this.renderHUD(ctx, width, height);
  }

  private drawStarfield(ctx: CanvasRenderingContext2D, width: number, height: number, camera: Vector2): void {
    const nebula = ctx.createRadialGradient(width * 0.2, height * 0.1, 0, width * 0.5, height * 0.5, Math.max(width, height));
    nebula.addColorStop(0, 'rgba(70, 40, 120, 0.25)');
    nebula.addColorStop(1, 'transparent');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, width, height);

    const wrap = (v: number, size: number) => ((v % size) + size) % size;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 500; i++) {
      const x = wrap((i * 157.73) % width - camera.x * 0.12, width);
      const y = wrap((i * 73.31) % height - camera.y * 0.12, height);
      ctx.globalAlpha = 0.35 + (Math.sin(i * 0.65) + 1) * 0.25;
      const size = i % 13 === 0 ? 2 : 1;
      ctx.fillRect(x, y, size, size);
    }
    ctx.globalAlpha = 1;
  }

  private drawParticle(ctx: CanvasRenderingContext2D, particle: Particle): void {
    ctx.save();
    ctx.fillStyle = particle.color;
    ctx.globalAlpha = Number.isFinite(particle.life) ? Math.max(0, Math.min(1, particle.life / particle.maxLife)) : 1;
    ctx.beginPath();
    ctx.arc(particle.position.x, particle.position.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private renderHUD(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.font = 'bold 17px monospace';
    ctx.fillStyle = '#44ff88';
    ctx.fillText(this.config.title, 16, 26);
    ctx.font = '12px monospace';
    ctx.fillStyle = '#c8d8e8';
    ctx.fillText('WASD / arrows to move', 16, 47);
    ctx.fillText('Mouse to aim', 16, 64);
    if (this.player) {
      const stats = this.player.getStats();
      ctx.fillText('HULL ' + stats.hull + '  SHIELD ' + stats.shields, 16, 87);
      ctx.fillText('POS ' + Math.round(this.player.position.x) + ', ' + Math.round(this.player.position.y), 16, 105);
      this.drawMinimap(ctx, width, height);
    }
    ctx.fillStyle = '#44ff88';
    ctx.textAlign = 'right';
    ctx.fillText(this.gameState.toUpperCase().replace('_', ' '), width - 16, height - 16);
    ctx.textAlign = 'left';
  }

  private drawMinimap(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.player) return;
    const mapWidth = Math.min(180, width * 0.4);
    const mapHeight = Math.min(120, height * 0.25);
    const left = width - mapWidth - 16;
    const top = 16;
    const scale = Math.min(mapWidth / 3200, mapHeight / 2200);
    ctx.save();
    ctx.fillStyle = 'rgba(15, 25, 40, 0.9)';
    ctx.fillRect(left, top, mapWidth, mapHeight);
    ctx.strokeStyle = '#536d87';
    ctx.strokeRect(left, top, mapWidth, mapHeight);
    ctx.beginPath();
    ctx.rect(left, top, mapWidth, mapHeight);
    ctx.clip();
    for (const entity of this.entities) {
      if (!entity.position || entity === this.player || (entity.radius ?? 0) < 5) continue;
      const x = left + mapWidth / 2 + (entity.position.x - this.player.position.x) * scale;
      const y = top + mapHeight / 2 + (entity.position.y - this.player.position.y) * scale;
      ctx.fillStyle = '#9aaec4';
      ctx.fillRect(x - 1, y - 1, 3, 3);
    }
    ctx.fillStyle = '#00ff88';
    ctx.beginPath();
    ctx.arc(left + mapWidth / 2, top + mapHeight / 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private loadGame(): void {
    try {
      const saved = localStorage.getItem(this.config.saveKey || 'gravity-zero-save');
      if (saved) {
        const data = JSON.parse(saved);
        if (data.stats && typeof data.stats === 'object') this.updateStats(data.stats);
      }
    } catch (e) {
      console.warn('Failed to load save game', e);
    }
  }

  public getCanvas(): HTMLCanvasElement | undefined { return this.state?.canvas; }
  public getGameState(): GameStateType { return this.gameState; }
  public setGameState(state: GameStateType): void { this.gameState = state; }
  public updateStats(updates: Partial<GameStats>): void { Object.assign(this.stats, updates); }
}
