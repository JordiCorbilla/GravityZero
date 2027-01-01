import { InputManager } from '../systems/Input';
import { ParticleSystem } from '../systems/Particles';
import { Camera } from '../systems/Camera';
import { PhysicsEngine } from '../systems/Physics';

export interface GameState {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  entities: Entity[];
  particleSystem: ParticleSystem;
  camera: Camera;
  physicsEngine: PhysicsEngine;
  audioEngine: AudioEngine;
  input?: InputManager;
  lastTime: number;
  gameState: GameStateType;
  stats: GameStats;
  saveKey: string;
}

export type GameStateType = 'menu' | 'playing' | 'paused' | 'game_over' | 'victory';

export interface GameStats {
  credits: number;
  mission: string;
  objectivesComplete: number;
  totalResourcesCollected: number;
  enemiesDefeated: number;
}

class Vector2 {
  x: number;
  y: number;
  
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
}

export interface GameConfig {
  width?: number;
  height?: number;
  title: string;
  saveKey?: string;
}

class AudioEngine {
  init(): void {}
}

interface PhysicsEngine {
  step(dt: number): void;
}

export class Game {
  private config: GameConfig;
  private state: Partial<GameState> = {};
  private entities: Entity[] = [];
  private entityCount = 0;
  private gameState: GameStateType = 'menu';
  private stats: GameStats = {
    credits: 0,
    mission: '',
    objectivesComplete: 0,
    totalResourcesCollected: 0,
    enemiesDefeated: 0,
  };

  constructor(config?: Partial<GameConfig>) {
    this.config = {
      width: 1280,
      height: 720,
      title: 'GRAVITY ZERO',
      ...config,
    };
  }

  public async init(): Promise<void> {
    const canvas = document.createElement('canvas');
    this.state.canvas = canvas;
    this.state.context = canvas.getContext('2d')!;
    this.state.width = this.config.width ?? 1280;
    this.state.height = this.config.height ?? 720;

    canvas.style.imageRendering = 'pixelated';

    this.state.particleSystem = new ParticleSystem();
    this.state.camera = new Camera();

    const input = new InputManager();
    this.state.input = input;

    const physicsEngine: PhysicsEngine = new PhysicsEngine();
    this.state.physicsEngine = physicsEngine;

    const audioEngine: AudioEngine = new AudioEngine();
    this.state.audioEngine = audioEngine;
    
    await this.loadGame();
  }

  public resize(width: number, height: number): void {
    if (this.state.canvas) {
      this.state.canvas.width = width ?? this.config.width ?? 1280;
      this.state.canvas.height = height ?? this.config.height ?? 720;
    }
  }

  public start(): void {
    this.loop();
  }

  private async loop(): Promise<void> {
    const dt = performance.now() - (this.lastTime ?? 0);
    this.lastTime = performance.now();
    
    if (this.state.physicsEngine) {
      this.state.physicsEngine.step(dt);
    }
    
    if (this.state.camera) {
      this.state.camera.smoothMove(dt);
    }
    
    if (this.state.particleSystem) {
      this.state.particleSystem.update(dt);
    }
    
    this.render();
    requestAnimationFrame(() => this.loop());
  }

  private render(): void {
    const ctx = this.state.context;
    if (!ctx || !this.state.canvas) return;
    
    ctx.fillStyle = '#0a0a15';
    ctx.fillRect(0, 0, this.config.width ?? 1280, this.config.height ?? 720);
    
    this.drawStarfield(ctx);
    
    const renderableEntities = [
      ...this.entities.filter(e => e.isRenderable),
    ].sort((a, b) => (a.radius || 0) - (b.radius || 0));

    for (const entity of renderableEntities) {
      if (entity.draw && ctx) {
        entity.draw(ctx);
      }
    }
    
    const particles = this.state.particleSystem?.getParticles() ?? [];
    for (const particle of particles) {
      this.drawParticle(ctx, particle);
    }

    this.renderHUD(ctx);
  }

  private drawStarfield(ctx: CanvasRenderingContext2D): void {
    const width = this.config.width ?? 1280;
    const height = this.config.height ?? 720;
    
    ctx.fillStyle = '#ffffff';
    
    const numStars = 500;
    
    for (let i = 0; i < numStars; i++) {
      const x = Math.sin(i * 0.1) * 3000 - 1500;
      const y = Math.cos(i * 0.12) * 2000 - 1000;
      
      ctx.globalAlpha = 0.4 + Math.sin(i * 0.05) * 0.3;
      ctx.fillRect(x, y, 1, 1);
    }
    
    const nebulaGrad = ctx.createRadialGradient(
      width * 0.2, height * 0.1, 0,
      width * 0.8, height * 0.9, 2500
    );
    
    nebulaGrad.addColorStop(0, 'rgba(70, 40, 120, 0.1)');
    nebulaGrad.addColorStop(1, 'transparent');
    
    ctx.fillStyle = nebulaGrad;
    ctx.fillRect(0, 0, width, height);
    
    ctx.globalAlpha = 1;
  }

  private drawParticle(ctx: CanvasRenderingContext2D, particle: any): void {
    const x = particle.position?.x ?? 0;
    const y = particle.position?.y ?? 0;
    const size = particle.size ?? 2;
    
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderHUD(ctx: CanvasRenderingContext2D): void {
    if (!this.state.input) return;

    const width = this.config.width ?? 1280;
    const height = this.config.height ?? 720;
    
    this.drawMinimap(ctx);
    
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = '#00ff88';
    
    if (this.state.input) {
      const dx = this.state.input.getMouseX() - 75;
      const dy = this.state.input.getMouseY() - 75;
      
      ctx.fillText(`Controls: WASD to move, Mouse to aim`, 20, 30);
    }
    
    const stateText = {
      'menu': 'Main Menu',
      'playing': 'Playing...',
      'paused': 'Paused',
      'game_over': 'Game Over',
      'victory': 'Victory!',
    };
    
    ctx.fillStyle = '#44ff88';
    const stateLabel = stateText[this.gameState] || this.gameState;
    ctx.fillText(stateLabel, width - 120, height - 30);
  }

  private drawMinimap(ctx: CanvasRenderingContext2D): void {
    const scale = 0.5;
    
    if (!this.state.stats) return;
    
    ctx.save();
    ctx.translate(10, this.config.height ?? 720 - 180);
    ctx.scale(scale, scale);
    
    ctx.fillStyle = 'rgba(15, 25, 40, 0.9)';
    ctx.fillRect(-2000, -1500, 4000, 3000);
    
    const playerPos = new Vector2(-500, 300);
    ctx.fillStyle = '#00ff88';
    ctx.beginPath();
    ctx.arc(playerPos.x * scale, playerPos.y * scale, 5, 0, Math.PI * 2);
    ctx.fill();
    
    const defeatedCount = this.state.stats.enemiesDefeated ?? 0;
    for (let i = 0; i < 3; i++) {
      const angle = ((i + (defeatedCount % 3)) / 3) * Math.PI * 2;
      const distance = 800;
      const enemyPos = new Vector2(
        playerPos.x + Math.cos(angle) * distance,
        playerPos.y + Math.sin(angle) * distance
      );
      
      ctx.fillStyle = '#ff4444';
      ctx.beginPath();
      ctx.arc(enemyPos.x * scale, enemyPos.y * scale, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.restore();
  }

  private async loadGame(): Promise<void> {
    try {
      const saved = localStorage.getItem(this.config.saveKey || 'gravity-zero-save');
      if (saved) {
        const data = JSON.parse(saved);
        this.state.stats = data.stats;
        console.log('Game loaded:', this.state.stats);
      }
    } catch (e) {
      console.warn('Failed to load save game', e);
    }
  }

  public getCanvas(): HTMLCanvasElement | undefined {
    return this.state.canvas;
  }

  public getGameState(): GameStateType {
    return this.gameState;
  }

  public setGameState(state: GameStateType): void {
    this.gameState = state;
  }

  public updateStats(updates: Partial<GameStats>): void {
    Object.assign(this.stats, updates);
  }

  private nextId(): string {
    return `${this.entityCount++}`;
  }
}

export interface Entity {
  position?: Vector2;
  radius?: number;
  isRenderable?: boolean;
  draw?: (ctx: CanvasRenderingContext2D) => void;
}
