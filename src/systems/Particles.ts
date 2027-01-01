export interface Particle {
  position: Vector2;
  velocity: Vector2;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  type: ParticleType;
}

export type ParticleType = 'spark' | 'smoke' | 'explosion' | 'engine_exhaust' | 'starfield';

export class ParticleSystem {
  private particles: Map<string, Particle[]> = new Map();
  private particlePool: Record<ParticleType, Array<{ position: Vector2; velocity: Vector2 }>> = {};

  public init(): void {
    // Pre-allocate particle pools for performance
  }

  public spawn(
    position: Vector2,
    type: ParticleType,
    velocity?: Vector2,
    life?: number,
    sizeRange?: [number, number],
    color?: string
  ): void {
    if (!this.particles.has(type)) {
      this.particles.set(type, []);
    }
    
    const particles = this.particles.get(type)!;
    
    const vel = velocity ?? { x: (Math.random() - 0.5) * 100, y: (Math.random() - 0.5) * 100 };
    const lifeVal = life ?? (type === 'starfield' ? Infinity : 1);
    const size = sizeRange 
      ? Math.random() * (sizeRange[1] - sizeRange[0]) + sizeRange[0]
      : 5;
    const col = color ?? this.getRandomColor();

    particles.push({
      position: { ...position },
      velocity: { ...vel },
      life: lifeVal,
      maxLife: 1,
      size,
      color: col,
      type,
    });
  }

  private getRandomColor(): string {
    const colors = ['#ff4444', '#44ff44', '#4444ff', '#ffff44', '#ffffff'];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  public update(dt: number): void {
    for (const [type, particles] of this.particles.entries()) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        
        p.position.x += p.velocity.x * dt * 60;
        p.position.y += p.velocity.y * dt * 60;
        
        if (type !== 'starfield') {
          p.life -= dt;
          if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
        }
        
        // Apply some random drift
        p.velocity.x *= 0.99;
        p.velocity.y *= 0.99;
      }
    }
  }

  public clear(): void {
    for (const particles of this.particles.values()) {
      particles.length = 0;
    }
  }

  public getParticles(): Particle[] {
    const all: Particle[] = [];
    for (const particles of this.particles.values()) {
      all.push(...particles);
    }
    return all;
  }

  // Helper methods for specific particle effects
  public spawnExplosion(position: Vector2, count: number = 30): void {
    const colors = ['#ff4444', '#ff8844', '#ffaa44'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i + Math.random() * 0.5 - 0.25;
      const speed = Math.random() * 300 + 50;
      this.spawn(
        position,
        'explosion',
        {
          x: Math.cos(angle) * speed,
          y: Math.sin(angle) * speed,
        },
        1.5,
        [3, 8],
        colors[Math.floor(Math.random() * colors.length)]
      );
    }
  }

  public spawnEngineExhaust(position: Vector2, count: number = 3): void {
    const colors = ['#444466', '#555577'];
    for (let i = 0; i < count; i++) {
      this.spawn(
        position,
        'engine_exhaust',
        { x: -50 - Math.random() * 100, y: (Math.random() - 0.5) * 50 },
        1.2,
        [8, 15],
        colors[Math.floor(Math.random() * colors.length)]
      );
    }
  }

  public spawnSpark(position: Vector2): void {
    this.spawn(position, 'spark', null, 0.3);
  }

  public spawnSmoke(position: Vector2): void {
    this.spawn(position, 'smoke', null, 1.5);
  }

  public spawnStarfield(count: number = 10): void {
    for (let i = 0; i < count; i++) {
      this.spawn({ x: Math.random() * 4000 - 2000, y: Math.random() * 3000 - 1500 }, 'starfield');
    }
  }
}
