import { Vector2Math, Vector2 } from '../math/Vector2';
import { Entity } from './Player';

export class Projectile extends Entity implements Vector2 {
  public life: number;
  public maxLife: number;
  public damage: number;
  public isExplosive: boolean = false;
  private radius: number = 10;

  constructor(
    position: Vector2,
    velocity?: Vector2,
    owner?: Player | Ship,
    config?: Partial<ProjectileConfig>
  ) {
    super(position);
    
    this.velocity = velocity ?? Vector2Math.multiply({ x: (Math.random() - 0.5) * 500, y: (Math.random() - 0.5) * 500 }, 10);
    this.life = config?.life ?? 2;
    this.maxLife = this.life;
    this.damage = config?.damage ?? 25;
    this.isExplosive = config?.isExplosive ?? false;
    this.radius = config?.radius ?? 10;
    
    if (owner) {
      // Calculate angle from shooter to projectile position
      const dx = position.x - owner.position.x;
      const dy = position.y - owner.position.y;
      this.velocity.y -= Vector2Math.normalize({ x: dx, y: dy }) * config?.baseSpeed ?? 800;
    }
  }

  public update(dt: number): void {
    if (this.life > 0) {
      this.life -= dt;
      if (this.life <= 0) {
        this.destroy();
      }
    }

    // Apply drag
    this.velocity.x *= 0.995;
    this.velocity.y *= 0.995;

    this.position.x += this.velocity.x * dt * 60;
    this.position.y -= this.velocity.y * dt * 60; // Flip for canvas coords
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    
    // Glow effect
    const grad = ctx.createRadialGradient(
      this.position.x, 
      this.position.y, 
      0,
      this.position.x, 
      this.position.y, 
      this.radius * 2
    );
    grad.addColorStop(0, `rgba(100, 150, 255, ${this.life / this.maxLife})`);
    grad.addColorStop(0.5, `rgba(100, 150, 255, 0.3)`);
    grad.addColorStop(1, 'transparent');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this.radius * 2, 0, Math.PI * 2);
    ctx.fill();

    // Core projectile
    ctx.fillStyle = '#6699ff';
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
    ctx.fill();

    // Trail effect
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#4466aa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const trailLength = 3;
    for (let i = 1; i <= trailLength; i++) {
      const t = this.life / this.maxLife;
      const trailX = this.position.x - this.velocity.x * i * dt * 60;
      const trailY = this.position.y + this.velocity.y * i * dt * 60;
      ctx.moveTo(trailX, trailY);
    }
    ctx.stroke();

    ctx.restore();
  }

  public destroy(): void {
    // Mark for removal from entity list
  }

  private get velocity(): Vector2 {
    return this._velocity || { x: 0, y: 0 };
  }

  private set _velocity(v: Vector2 | undefined) {
    if (v) {
      Object.assign(this, v);
    }
  }
}

export interface ProjectileConfig {
  life?: number;
  damage?: number;
  radius?: number;
  isExplosive?: boolean;
  baseSpeed?: number;
}
