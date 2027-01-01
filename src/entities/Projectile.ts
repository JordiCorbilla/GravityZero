import { Vector2Math, Vector2 } from '../math/Vector2';
import { Entity } from './Entity';
import type { Ship } from './Ship';

export class Projectile extends Entity {
  public life: number;
  public maxLife: number;
  public damage: number;
  public isExplosive: boolean = false;
  private velocity: Vector2;

  constructor(
    position: Vector2,
    velocity?: Vector2,
    owner?: Ship,
    config?: Partial<ProjectileConfig>
  ) {
    super(position, config?.radius ?? 10);
    
    this.velocity = velocity ?? Vector2Math.multiply({ x: (Math.random() - 0.5) * 500, y: (Math.random() - 0.5) * 500 }, 10);
    this.life = config?.life ?? 2;
    this.maxLife = this.life;
    this.damage = config?.damage ?? 25;
    this.isExplosive = config?.isExplosive ?? false;
    this.radius = config?.radius ?? 10;
    
    if (owner && !velocity) {
      const direction = Vector2Math.normalize(Vector2Math.subtract(position, owner.position));
      this.velocity = Vector2Math.multiply(direction, config?.baseSpeed ?? 800);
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

    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    if (this.isDead) return;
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
    ctx.moveTo(this.position.x, this.position.y);
    ctx.lineTo(this.position.x - this.velocity.x * 0.025, this.position.y - this.velocity.y * 0.025);
    ctx.stroke();

    ctx.restore();
  }

}

export interface ProjectileConfig {
  life?: number;
  damage?: number;
  radius?: number;
  isExplosive?: boolean;
  baseSpeed?: number;
}
