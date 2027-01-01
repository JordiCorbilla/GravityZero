import { Entity } from '../engine/Game';
import { Vector2Math, Vector2 } from '../math/Vector2';

export interface UniverseConfig {
  starCount?: number;
  planetCount?: number;
  asteroidCount?: number;
  enemyShipCount?: number;
}

export interface CelestialBody {
  position: Vector2;
  radius: number;
  type: 'star' | 'planet' | 'moon';
  rotationPeriod?: number;
  mass?: number;
}

export class UniverseGenerator {
  private randomSeed: number = Date.now();
  
  constructor(private config?: Partial<UniverseConfig>) {}
  
  public get seed(): number {
    return this.randomSeed;
  }
  
  public setSeed(seed: number): void {
    this.randomSeed = seed;
  }
  
  public generateStars(count: number = 100): Entity[] {
    const stars: Entity[] = [];
    
    for (let i = 0; i < count; i++) {
      const radius = Math.pow(
        ((this.randomSeed + i * 137) % 4096 - 2048) / 2,
        0.5
      ) * 3;
      
      stars.push({
        position: { 
          x: (i * 123.45) % 4000 - 2000,
          y: (i * 67.89) % 3000 - 1500,
        },
        radius,
        isRenderable: true,
        draw: (ctx) => drawStar(ctx, stars[i]?.position || { x: 0, y: 0 }),
      });
    }
    
    return stars;
  }
  
  public generatePlanets(count: number = 2, starPosition: Vector2 = { x: 0, y: 0 }): Entity[] {
    const planets: Entity[] = [];
    
    for (let i = 0; i < count; i++) {
      const distance = Math.pow(
        ((this.randomSeed + i * 234) % 5000 - 2500),
        1.5
      ) / 100 + 600;
      
      const angle = (i / count) * Math.PI * 2;
      
      planets.push({
        position: { 
          x: starPosition.x + Math.cos(angle) * distance,
          y: starPosition.y + Math.sin(angle) * distance,
        },
        radius: distance * 0.05,
        isRenderable: true,
        draw: (ctx) => drawPlanet(ctx, { x: this.getPlanetX(i), y: this.getPlanetY(i) }),
      });
    }
    
    return planets;
  }
  
  private getPlanetX(index: number): number {
    const distance = Math.pow(
      ((this.randomSeed + index * 234) % 5000 - 2500),
      1.5
    ) / 100 + 600;
    const angle = (index / 2) * Math.PI * 2;
    return this.randomSeed + Math.cos(angle) * distance;
  }
  
  private getPlanetY(index: number): number {
    const distance = Math.pow(
      ((this.randomSeed + index * 234) % 5000 - 2500),
      1.5
    ) / 100 + 600;
    const angle = (index / 2) * Math.PI * 2;
    return Math.sin(angle) * distance;
  }
  
  public generateAsteroids(count: number = 30): Entity[] {
    const asteroids: Entity[] = [];
    
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + this.randomSeed % Math.PI;
      const distOffset = ((this.randomSeed + i * 311) % 400 - 200);
      
      asteroids.push({
        position: { 
          x: Math.cos(angle) * (600 + distOffset),
          y: Math.sin(angle) * (600 + distOffset),
        },
        radius: Math.pow(((this.randomSeed + i * 123) % 50 - 25), 0.5) + 10,
        isRenderable: true,
        draw: (ctx) => drawAsteroid(ctx, asteroids[i]?.position || { x: 0, y: 0 }),
      });
    }
    
    return asteroids;
  }
  
  public generateEnemyShips(count: number = 3): Entity[] {
    const ships: Entity[] = [];
    
    for (let i = 0; i < count; i++) {
      const angle = ((i + this.randomSeed % count) / count) * Math.PI * 2;
      const distance = ((this.randomSeed + i * 456) % 1200 - 600);
      
      ships.push({
        position: { 
          x: Math.cos(angle) * (800 + distance),
          y: Math.sin(angle) * (800 + distance),
        },
        radius: ((this.randomSeed + i * 789) % 30 - 15) + 30,
        isRenderable: true,
        draw: (ctx) => drawEnemyShip(ctx, ships[i]?.position || { x: 0, y: 0 }),
      });
    }
    
    return ships;
  }
  
  public generateUniverse(): Entity[] {
    const starField = this.generateStars(100);
    const planets = this.generatePlanets();
    const asteroids = this.generateAsteroids();
    const enemies = this.generateEnemyShips();
    
    return [...starField, ...planets, ...asteroids, ...enemies];
  }
}

function drawStar(ctx: CanvasRenderingContext2D, position: Vector2): void {
  const radius = Math.min(400, Math.max(100, 300));
  
  ctx.save();
  ctx.translate(position.x, position.y);
  
  // Hot inner star
  const grad = ctx.createRadialGradient(0, 0, 0.3, 0, 0, 1.2);
  grad.addColorStop(0, '#ffffaa');
  grad.addColorStop(0.3, '#ffcc00');
  grad.addColorStop(0.7, '#ff8800');
  grad.addColorStop(1, 'transparent');
  
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Corona glow
  const coronaGrad = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 2);
  coronaGrad.addColorStop(0, 'rgba(255, 150, 50, 0.3)');
  coronaGrad.addColorStop(1, 'transparent');
  
  ctx.fillStyle = coronaGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPlanet(ctx: CanvasRenderingContext2D, position: Vector2): void {
  const radius = Math.min(300, Math.max(80, Math.abs(position.y)));
  
  ctx.save();
  ctx.translate(position.x, position.y);
  
  // Planet atmosphere glow
  const grad = ctx.createRadialGradient(0, 0, 0.7, 0, 0, 1.5);
  grad.addColorStop(0, 'rgba(100, 140, 200, 0.3)');
  grad.addColorStop(1, 'transparent');
  
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Planet body
  const planetGrad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 0, 0, 0, radius);
  planetGrad.addColorStop(0, '#6b7c8a');
  planetGrad.addColorStop(0.5, '#3a4b5a');
  planetGrad.addColorStop(1, '#1a2b3a');
  
  ctx.fillStyle = planetGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Atmosphere layers
  ctx.strokeStyle = 'rgba(100, 180, 255, 0.4)';
  ctx.lineWidth = 2;
  for (let i = radius; i > 0; i -= radius * 0.1) {
    ctx.beginPath();
    ctx.arc(0, 0, i, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Surface details
  ctx.strokeStyle = 'rgba(100, 120, 140, 0.3)';
  for (let j = 0; j < 5; j++) {
    const angle = Math.random() * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * radius * 0.6, Math.sin(angle) * radius * 0.6, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawAsteroid(ctx: CanvasRenderingContext2D, position: Vector2): void {
  const radius = Math.min(60, Math.max(15, Math.abs(position.y)));
  
  const points: Vector2[] = [];
  const segments = 12;
  
  for (let i = 0; i <= segments; i++) {
    const angle = (Math.PI * 2 * i) / segments + Math.random() * Math.PI;
    const rScale = Math.random();
    points.push({
      x: position.x + Math.cos(angle) * radius * rScale,
      y: position.y + Math.sin(angle) * radius * rScale,
    });
  }
  
  ctx.save();
  ctx.fillStyle = '#5a6b7a';
  ctx.strokeStyle = '#3a4b5a';
  ctx.lineWidth = 1;
  
  ctx.beginPath();
  ctx.moveTo(points[0].x - position.x, points[0].y - position.y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x - position.x, points[i].y - position.y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Mining highlight ring
  const grad = ctx.createRadialGradient(position.x, position.y, 0, position.x, position.y, radius * 1.1);
  grad.addColorStop(0, 'rgba(255, 200, 100, 0.2)');
  grad.addColorStop(1, 'transparent');
  
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(position.x, position.y, radius * 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawEnemyShip(ctx: CanvasRenderingContext2D, position: Vector2): void {
  const radius = Math.min(50, Math.max(30, Math.abs(position.y)));
  
  ctx.save();
  ctx.translate(position.x, position.y);
  
  ctx.fillStyle = '#5a1a1a';
  ctx.strokeStyle = '#7a3a3a';
  ctx.lineWidth = 2;
  
  // Enemy ship - jagged menacing shape
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.9);           // Nose
  
  ctx.lineTo(radius * 0.5, -radius * 0.6); 
  ctx.lineTo(radius * 0.85, -radius * 0.3); 
  ctx.lineTo(radius * 0.7, radius * 0.3);   
  ctx.lineTo(radius * 0.4, radius * 0.6);   
  ctx.lineTo(0, radius * 0.85);             
  ctx.lineTo(-radius * 0.4, radius * 0.6);  
  ctx.lineTo(-radius * 0.7, radius * 0.3);   
  ctx.lineTo(-radius * 0.85, -radius * 0.3); 
  ctx.lineTo(-radius * 0.5, -radius * 0.6); 

  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Enemy indicator warning light
  const warnGrad = ctx.createRadialGradient(0, -radius * 0.8, 0, 0, -radius * 0.8, radius * 0.2);
  warnGrad.addColorStop(0, '#ff4444');
  warnGrad.addColorStop(1, 'transparent');
  
  ctx.fillStyle = warnGrad;
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.85);
  ctx.lineTo(radius * 0.35, -radius * 0.6);
  ctx.lineTo(-radius * 0.35, -radius * 0.6);
  ctx.closePath();
  ctx.fill();

  // Warning stripes
  for (let i = 0; i < 3; i++) {
    const y = -radius * 0.6 + i * radius * 0.2;
    ctx.fillRect(-radius * 0.4, y, radius * 0.2, radius * 0.1);
  }

  // Engine glow
  const engineGrad = ctx.createRadialGradient(-radius * 0.3, 0, 0, -radius * 0.3, 0, radius * 0.15);
  engineGrad.addColorStop(0, 'rgba(150, 50, 50, 0.8)');
  engineGrad.addColorStop(1, 'transparent');
  
  ctx.fillStyle = engineGrad;
  ctx.beginPath();
  ctx.arc(-radius * 0.3, 0, radius * 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
