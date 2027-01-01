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
    // Initialize systems
    const canvas = document.createElement('canvas');
    this.state.canvas = canvas;
    this.state.context = canvas.getContext('2d')!;
    this.state.width = this.config.width ?? 1280;
    this.state.height = this.config.height ?? 720;
    
    // Set up rendering context with pixel art scaling
    canvas.style.imageRendering = 'pixelated';
    
    if (this.state.canvas) {
      const input = new InputManager();
      this.state.input = input;
      
      await Promise.all([
        (async () => {
          const audioEngine: AudioEngine = new AudioEngine();
          audioEngine.init();
          this.state.audioEngine = audioEngine;
        })(),
        (async () => {
          const physicsEngine: PhysicsEngine = new PhysicsEngine();
          this.state.physicsEngine = physicsEngine;
        })(),
      ]);

      this.state.particleSystem = new ParticleSystem();
      this.state.camera = new Camera();
      
      // Load saved game if exists
      await this.loadGame();
    }
  }

  public resize(width: number, height: number): void {
    const canvas = this.state.canvas;
    if (canvas) {
      canvas.width = width ?? this.config.width ?? 1280;
      canvas.height = height ?? this.config.height ?? 720;
    }
  }

  public start(): void {
    this.loop();
  }

  private async loop(): Promise<void> {
    const dt = performance.now() - this.lastTime;
    this.lastTime = performance.now();
    
    // Process physics
    if (this.state.physicsEngine) {
      this.state.physicsEngine.step(dt);
    }
    
    // Update camera
    if (this.state.camera) {
      this.state.camera.smoothMove(dt);
    }
    
    // Update particles
    if (this.state.particleSystem) {
      this.state.particleSystem.update(dt);
    }
    
    // Render everything
    this.render();
    
    // Continue loop
    requestAnimationFrame(() => this.loop());
  }

  private render(): void {
    const ctx = this.state.context;
    if (!ctx) return;
    
    // Clear screen
    ctx.fillStyle = '#0a0a15';
    ctx.fillRect(0, 0, this.config.width ?? 1280, this.config.height ?? 720);
    
    // Draw starfield background
    this.drawStarfield(ctx);
    
    // Render entities sorted by depth
    const renderableEntities = [
      ...this.entities.filter(e => e.isRenderable),
    ].sort((a, b) => (a.radius || 0) - (b.radius || 0));

    for (const entity of renderableEntities) {
      if (entity.draw && ctx) {
        entity.draw(ctx);
      }
    }
    
    // Draw particles
    const particles = this.state.particleSystem?.getParticles() ?? [];
    for (const particle of particles) {
      this.drawParticle(ctx, particle);
    }

    // Render HUD
    this.renderHUD(ctx);
  }

  private drawStarfield(ctx: CanvasRenderingContext2D): void {
    const width = this.config.width ?? 1280;
    const height = this.config.height ?? 720;
    
    ctx.fillStyle = '#ffffff';
    
    // Create starfield with parallax
    const numStars = 500;
    
    for (let i = 0; i < numStars; i++) {
      const x = Math.sin(i * 0.1) * 3000 - 1500;
      const y = Math.cos(i * 0.12) * 2000 - 1000;
      
      ctx.globalAlpha = 0.4 + Math.sin(i * 0.05) * 0.3;
      ctx.fillRect(x, y, 1, 1);
    }
    
    // Nebula effect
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
    const grad = ctx.createRadialGradient(
      particle.position?.x ?? 0,
      particle.position?.y ?? 0,
      0,
      particle.position?.x ?? 0,
      particle.position?.y ?? 0,
      particle.size ?? 2
    );

    grad.addColorStop(0, '#fff');
    grad.addColorStop(1, 'transparent');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(particle.position?.x ?? 0, particle.position?.y ?? 0, particle.size ?? 2, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderHUD(ctx: CanvasRenderingContext2D): void {
    const width = this.config.width ?? 1280;
    const height = this.config.height ?? 720;
    
    // Draw minimap in corner
    this.drawMinimap(ctx);
    
    // Draw player stats overlay
    this.drawPlayerStats(ctx, 10, 10);

    ctx.globalAlpha = 0.8;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(10, 10, 250, 180);
    ctx.globalAlpha = 1;

    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = '#00ff88';
    
    if (this.state.input) {
      const dx = this.state.input.getMouseX() - 75;
      const dy = this.state.input.getMouseY() - 75;
      
      ctx.fillText(`Controls: WASD to move, Mouse to aim`, 20, 30);
    }
    
    // Game state indicator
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
    
    // Guard against undefined state
    if (!this.state.stats) return;
    
    ctx.save();
    ctx.translate(10, this.config.height ?? 720 - 180);
    ctx.scale(scale, scale);
    
    // Minimap background
    ctx.fillStyle = 'rgba(15, 25, 40, 0.9)';
    ctx.fillRect(-2000, -1500, 4000, 3000);
    
    // Player indicator (placeholder)
    const playerPos = new Vector2(-500, 300);
    ctx.fillStyle = '#00ff88';
    ctx.beginPath();
    ctx.arc(playerPos.x * scale, playerPos.y * scale, 5, 0, Math.PI * 2);
    ctx.fill();
    
    // Enemy indicators (placeholder)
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

  private drawPlayerStats(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    // Placeholder for future stats display
    // Would show: hull, shields, fuel, velocity, etc.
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

  private saveGame(): void {
    const data = JSON.stringify({ stats: this.stats });
    localStorage.setItem(this.config.saveKey || 'gravity-zero-save', data);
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

  // Generate unique entity ID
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
