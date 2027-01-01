import { Vector2Math, Vector2 } from '../math/Vector2';
import { Entity } from './Entity';

export class Ship extends Entity {
  private velocity: Vector2 = { x: 0, y: 0 };
  private angularVelocity = 0;
  public hasThrust = false;
  private rotation: number = 0;

  constructor(
    position: Vector2,
    radius?: number
  ) {
    super(position, radius ?? 30);
  }

  public setVelocity(x: number, y: number): void {
    this.velocity = { x, y };
  }

  public getVelocity(): Readonly<Vector2> {
    return this.velocity;
  }

  public getRotation(): number {
    return this.rotation;
  }

  public setRotation(angle: number): void {
    this.rotation = angle;
  }

  public addAngularVelocity(angularVel: number): void {
    this.angularVelocity += angularVel;
  }

  public applyForce(force: Vector2, dt: number): void {
    const acceleration = Vector2Math.multiply(force, 1 / (this.radius * 10));
    this.velocity.x += acceleration.x * dt;
    this.velocity.y += acceleration.y * dt;
  }

  public update(dt: number): void {
    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
    this.rotation += this.angularVelocity * dt;
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    if (this.isDead) return;
    const pos = this.position;
    const angle = this.rotation;

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(angle);

    // Main body - detailed silhouette
    const hull = ctx.createLinearGradient(-this.radius, -this.radius, this.radius, this.radius);
    hull.addColorStop(0, '#91a8bb');
    hull.addColorStop(1, '#2d3748');
    ctx.fillStyle = hull;
    ctx.beginPath();
    
    // Complex shape for spaceship silhouette
    const points = [
      { x: 0, y: -this.radius },   // Nose tip
      { x: this.radius * 0.3, y: -this.radius * 0.5 },   // Right wing forward
      { x: this.radius * 0.8, y: -this.radius * 0.2 },   // Right mid
      { x: this.radius, y: 0 },      // Right rear
      { x: this.radius * 0.8, y: this.radius * 0.2 },    // Rear right inner
      { x: this.radius * 0.3, y: this.radius * 0.5 },    // Rear left forward
      { x: 0, y: this.radius },      // Nose tip (symmetric)
      { x: -this.radius * 0.3, y: this.radius * 0.5 },   // Left wing forward
      { x: -this.radius * 0.8, y: this.radius * 0.2 },   // Left mid
      { x: -this.radius, y: 0 },     // Rear left
    ];

    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8ba9c7';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Cockpit
    ctx.fillStyle = '#3a7aca';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Engine glow (if active)
    if (this.hasThrust) {
      ctx.fillStyle = '#6699ff';
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.arc(-this.radius * 0.3, 0, this.radius * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Engine exhaust particles
      ctx.fillStyle = '#8888aa';
      for (let i = 0; i < 3; i++) {
        const offset = (i - 1) / 2 * this.radius * 0.2;
        ctx.beginPath();
        ctx.moveTo(-this.radius * 0.4, offset);
        ctx.lineTo(-this.radius * 0.8, offset - Math.random() * 20);
        ctx.lineTo(-this.radius * 0.5, offset);
        ctx.fill();
      }
    }

    // Wing details
    ctx.strokeStyle = '#5a6e7c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.radius * 0.5, -this.radius * 0.3);
    ctx.lineTo(this.radius * 0.7, 0);
    ctx.moveTo(this.radius * 0.5, this.radius * 0.3);
    ctx.lineTo(this.radius * 0.7, 0);
    ctx.stroke();

    // Engine fins
    ctx.fillStyle = '#4a5b6a';
    ctx.beginPath();
    ctx.moveTo(this.radius - this.radius * 0.2, -this.radius * 0.15);
    ctx.lineTo(this.radius, 0);
    ctx.lineTo(this.radius - this.radius * 0.2, this.radius * 0.15);
    ctx.fill();

    ctx.restore();
  }
}
