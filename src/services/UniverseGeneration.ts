import type { Entity } from '../engine/Game';
import type { Vector2 } from '../math/Vector2';
import { Asteroid } from '../entities/Asteroid';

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
  private randomSeed: number = Date.now() >>> 0;
  
  constructor(private config?: Partial<UniverseConfig>) {}
  
  public get seed(): number {
    return this.randomSeed;
  }
  
  public setSeed(seed: number): void {
    this.randomSeed = seed >>> 0;
  }
  
  public generateStars(count: number = 100): Entity[] {
    const stars: Entity[] = [];
    
    for (let i = 0; i < count; i++) {
      const radius = Math.pow(
        ((this.randomSeed + i * 137) % 4096) / 4096,
        0.5
      ) * 2 + 1;
      
      stars.push({
        position: { 
          x: (i * 123.45) % 4000 - 2000,
          y: (i * 67.89) % 3000 - 1500,
        },
        radius,
        isRenderable: true,
        draw: (ctx) => drawStar(ctx, stars[i].position!, radius),
      });
    }
    
    return stars;
  }
  
  public generatePlanets(count: number = 2, starPosition: Vector2 = { x: 0, y: 0 }): Entity[] {
    const planets: Entity[] = [];
    
    for (let i = 0; i < count; i++) {
      const distance = 520 + ((this.randomSeed + i * 234) % 850);
      const angle = (i / count) * Math.PI * 2 + 0.4;
      const position = {
        x: starPosition.x + Math.cos(angle) * distance,
        y: starPosition.y + Math.sin(angle) * distance,
      };
      const radius = 85 + ((this.randomSeed + i * 131) % 75);
      planets.push({
        position, radius, isRenderable: true,
        draw: (ctx) => drawPlanet(ctx, position, radius),
      });
    }
    return planets;
  }

  public generateAsteroids(count: number = 30): Entity[] {
    const asteroids: Entity[] = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + this.randomSeed % Math.PI;
      const distance = 600 + ((this.randomSeed + i * 311) % 400 - 200);
      asteroids.push(new Asteroid(
        { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance },
        12 + ((this.randomSeed + i * 123) % 40)
      ));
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
        draw: (ctx) => drawEnemyShip(ctx, ships[i].position!, ships[i].radius!),
      });
    }
    
    return ships;
  }
  
  public generateUniverse(): Entity[] {
    const starField = this.generateStars(this.config?.starCount ?? 100);
    const planets = this.generatePlanets(this.config?.planetCount ?? 2);
    const asteroids = this.generateAsteroids(this.config?.asteroidCount ?? 30);
    const enemies = this.generateEnemyShips(this.config?.enemyShipCount ?? 3);
    
    return [...starField, ...planets, ...asteroids, ...enemies];
  }
}

function drawStar(ctx: CanvasRenderingContext2D, position: Vector2, radius: number): void {
  ctx.save();
  ctx.fillStyle = '#dbeafe';
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(position.x, position.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlanet(ctx: CanvasRenderingContext2D, position: Vector2, radius: number): void {
  
  ctx.save();
  ctx.translate(position.x, position.y);
  
  // Planet atmosphere glow
  const grad = ctx.createRadialGradient(0, 0, radius * 0.8, 0, 0, radius * 1.5);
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
    const angle = j * 2.4;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * radius * 0.6, Math.sin(angle) * radius * 0.6, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawEnemyShip(ctx: CanvasRenderingContext2D, position: Vector2, radius: number): void {
  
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
