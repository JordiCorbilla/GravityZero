import { Game, Entity } from '../engine/Game';

export interface PlayerStats {
  hull: number;
  maxHull: number;
  shields: number;
  maxShields: number;
  fuel: number;
  maxFuel: number;
  energy: number;
  maxEnergy: number;
  cargo: number;
  maxCargo: number;
  engineEfficiency: number;
}

interface Vector2 {
  x: number;
  y: number;
}

export interface PlayerConfig {
  position: Vector2;
  stats?: Partial<PlayerStats>;
}

export interface EnemyShipConfig {
  position: Vector2;
}

function random(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

export async function createGameInstance(): Promise<Game> {
  const game = new Game({
    width: window.innerWidth,
    height: window.innerHeight,
    title: 'GRAVITY ZERO',
    saveKey: 'gravity-zero-save',
  });

  // Create star field for background
  const stars: Entity[] = [];
  for (let i = 0; i < 100; i++) {
    stars.push({
      position: { x: random(-2000, 2000), y: random(-1500, 1500) },
      radius: random(1, 3),
      isRenderable: true,
      draw: (ctx) => drawStar(ctx, stars[i]?.position || { x: 0, y: 0 }),
    });
  }

  // Create player
  const player = createPlayer({
    position: { x: -500, y: 300 },
    stats: {
      hull: 100,
      maxHull: 100,
      shields: 50,
      maxShields: 50,
      fuel: 100,
      maxFuel: 100,
      energy: 100,
      maxEnergy: 100,
      cargo: 0,
      maxCargo: 100,
    },
  });

  // Create enemy ships  
  const enemies = [];
  for (let i = 0; i < 3; i++) {
    const distance = random(800, 2000);
    
    enemies.push({
      position: { 
        x: player.position.x + Math.cos(i * 2) * distance,
        y: player.position.y + Math.sin(i * 2) * distance,
      },
      radius: random(35, 50),
      isRenderable: true,
      draw: (ctx) => drawEnemyShip(ctx, enemies[i]?.position || { x: -200 + i * 100, y: 200 }),
    });
  }

  // Add all entities to game
  game.entities.push(player, ...enemies, ...stars);
  
  // Set initial camera position
  if (game.state.camera) {
    game.state.camera.setPosition(player.position.x, player.position.y);
  }

  return game;
}

function createPlayer(config: PlayerConfig): Entity {
  return {
    position: config.position,
    radius: 30,
    isRenderable: true,
    name: 'Explorer',
    draw: (ctx) => drawPlayer(ctx, config.position),
  };
}

function drawPlanet(ctx: CanvasRenderingContext2D, position: Vector2): void {
  ctx.save();
  const radius = Math.min(300, Math.max(50, Math.abs(position.y)));
  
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
    const rScale = random(0.6, 1.2);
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

function drawPlayer(ctx: CanvasRenderingContext2D, position: Vector2): void {
  const radius = Math.min(40, Math.max(25, Math.abs(position.y)));
  
  ctx.save();
  
  // Shield halo
  if (position.radius > 0) {
    const shieldRatio = 0.5;
    if (shieldRatio > 0) {
      const shieldColor = shieldRatio > 0.6 ? '#44ffff' : (shieldRatio > 0.3 ? '#88ffff' : '#ff8888');
      
      ctx.strokeStyle = shieldColor;
      ctx.lineWidth = 2;
      ctx.globalAlpha = shieldRatio * 0.5;
      ctx.beginPath();
      ctx.arc(position.x, position.y, radius * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      
      ctx.globalAlpha = 1;
    }
  }

  // Draw detailed spaceship silhouette
  ctx.translate(position.x, position.y);
  
  const grad = ctx.createLinearGradient(-radius, -radius, radius, radius);
  grad.addColorStop(0, '#4a5b6a');
  grad.addColorStop(0.5, '#2d3748');
  grad.addColorStop(1, '#1a202c');
  
  ctx.fillStyle = grad;
  
  // Ship body - detailed angular shape
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.8);           // Nose tip
  
  ctx.lineTo(radius * 0.3, -radius * 0.6);   
  ctx.lineTo(radius * 0.7, -radius * 0.3);   
  ctx.lineTo(radius * 1.0, 0);               
  ctx.lineTo(radius * 0.9, radius * 0.3);    
  ctx.lineTo(radius * 0.3, radius * 0.6);    
  ctx.lineTo(0, radius * 0.8);               
  ctx.lineTo(-radius * 0.3, radius * 0.6);   
  ctx.lineTo(-radius * 0.7, radius * 0.3);   
  ctx.lineTo(-radius * 1.0, 0);              
  
  ctx.closePath();
  ctx.fill();

  // Cockpit window
  ctx.fillStyle = '#3a7aca';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Engine glow (if thrusting) - simplified for demo
  ctx.fillStyle = 'rgba(100, 150, 255, 0.6)';
  ctx.beginPath();
  ctx.arc(-radius * 0.3, 0, radius * 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Wing details
  ctx.strokeStyle = '#6b8aaa';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(radius * 0.4, -radius * 0.3);
  ctx.lineTo(radius * 0.7, 0);
  ctx.moveTo(radius * 0.4, radius * 0.3);
  ctx.lineTo(radius * 0.7, 0);
  ctx.stroke();

  // Engine fins
  ctx.fillStyle = '#3a4a5a';
  ctx.beginPath();
  ctx.moveTo(radius - radius * 0.2, -radius * 0.15);
  ctx.lineTo(radius, 0);
  ctx.lineTo(radius - radius * 0.2, radius * 0.15);
  ctx.fill();

  ctx.restore();
}

function drawStar(ctx: CanvasRenderingContext2D, position: Vector2): void {
  const radius = Math.min(400, Math.max(200, 300));
  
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