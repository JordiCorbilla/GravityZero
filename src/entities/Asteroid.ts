import { Vector2Math } from '../math/Vector2';
import { Entity } from './Player';

export class Asteroid extends Entity implements Vector2 {
  public size: number;
  public resourceValue: number;
  public mineralType: MineralType;
  private shapePoints: Vector2[];

  constructor(
    position: Vector2,
    radius?: number,
    type?: MineralType
  ) {
    super(position);
    this.radius = radius ?? (this.generateSize() * 0.8);
    this.size = this.radius;
    this.mineralType = type ?? 'iron';
    
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random() * 300) * 10; // Random rotation offset
    
    // Generate irregular asteroid shape
    this.shapePoints = [];
    const segments = 12;
    for (let i = 0; i <= segments; i++) {
      const theta = (Math.PI * 2 * i) / segments + angle + dist * Math.cos(Math.random() * Math.PI);
      const r = this.radius * (0.7 + Math.random() * 0.4);
      this.shapePoints.push({
        x: Math.cos(theta) * r,
        y: Math.sin(theta) * r,
      });
    }

    // Calculate resource value based on size and type
    const baseValues = {
      iron: 10,
      titanium: 25,
      crystal: 50,
      depleted_uranium: 100,
    };
    
    this.resourceValue = Math.round(
      (baseValues[this.mineralType] || baseValues.iron) * 
      (this.size / 20) *
      (0.8 + Math.random() * 0.4)
    );
  }

  private generateSize(): number {
    return Math.random() * 150 + 20;
  }

  public calculateCenter(): Vector2 {
    let cx = 0, cy = 0;
    for (const p of this.shapePoints) {
      cx += p.x;
      cy += p.y;
    }
    return { x: cx / this.shapePoints.length, y: cy / this.shapePoints.length };
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    const points = this.shapePoints.map(p => ({ x: this.position.x + p.x, y: this.position.y + p.y }));
    
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.closePath();
    
    // Fill with gradient based on mineral type
    const grad = ctx.createRadialGradient(
      this.position.x - this.size * 0.3, 
      this.position.y - this.size * 0.3, 
      0,
      this.position.x, 
      this.position.y, 
      this.size
    );

    switch (this.mineralType) {
      case 'iron':
        grad.addColorStop(0, '#6b7280');
        grad.addColorStop(1, '#374151');
        break;
      case 'titanium':
        grad.addColorStop(0, '#9ca3af');
        grad.addColorStop(1, '#4b5563');
        break;
      case 'crystal':
        grad.addColorStop(0, '#818cf8');
        grad.addColorStop(1, '#3730a3');
        break;
      case 'depleted_uranium':
        grad.addColorStop(0, '#eab308');
        grad.addColorStop(1, '#b45309');
        break;
    }

    ctx.fillStyle = grad;
    ctx.fill();
    
    // Add rocky texture
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Highlight for mining indicator
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(this.position.x, this.position.y, this.size * 1.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  public getType(): MineralType {
    return this.mineralType;
  }

  public getResourceValue(): number {
    return this.resourceValue;
  }
}

export type MineralType = 'iron' | 'titanium' | 'crystal' | 'depleted_uranium';
