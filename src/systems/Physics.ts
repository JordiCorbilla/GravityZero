import { Vector2Math, Vector2 } from '../math/Vector2';

export interface PhysicsConfig {
  timeStep: number;
  fixedTimeStep: number;
}

export class PhysicsEngine {
  private config: PhysicsConfig;
  private accumulator = 0;
  private gravityConstant: number = 6.674e-10; // Scaled for game units

  constructor(config?: Partial<PhysicsConfig>) {
    this.config = {
      timeStep: 1 / 60,
      fixedTimeStep: 1 / 120,
      ...config,
    };
  }

  public step(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0 || this.config.fixedTimeStep <= 0) return;
    this.accumulator += Math.min(dt, 0.05);
    while (this.accumulator >= this.config.fixedTimeStep) {
      this.stepFixed(this.config.fixedTimeStep);
      this.accumulator -= this.config.fixedTimeStep;
    }
  }

  private stepFixed(dt: number): void {
    // Substep physics calculations
    // This would integrate forces and update velocities/positions
  }

  public applyForce(position: Vector2, force: Vector2): number {
    const magnitude = Math.sqrt(force.x * force.x + force.y * force.y);
    return magnitude;
  }

  private massAtPosition(pos: Vector2): number {
    // Default mass of 1 for unknown objects
    return 1000; // Player ship mass
  }

  public calculateForce(position: Vector2, attractingBody: CelestialBody): Vector2 {
    const dx = position.x - attractingBody.position.x;
    const dy = position.y - attractingBody.position.y;
    const distanceSq = dx * dx + dy * dy;
    
    if (distanceSq === 0) return { x: 0, y: 0 };
    
    const distance = Math.sqrt(distanceSq);
    const forceMagnitude = (this.gravityConstant * attractingBody.mass) / distanceSq;
    
    const fx = -forceMagnitude * dx / distance;
    const fy = -forceMagnitude * dy / distance;
    
    return { x: fx, y: fy };
  }

  public calculateOrbitalVelocity(distance: number, centralMass: number): Vector2 {
    const velocity = Math.sqrt((this.gravityConstant * centralMass) / distance);
    return { x: velocity, y: 0 };
  }

  public escapeVelocity(distance: number, centralMass: number): number {
    return Math.SQRT2 * this.calculateOrbitalVelocity(distance, centralMass).x;
  }
}

export interface CelestialBody {
  position: Vector2;
  velocity: Vector2;
  mass: number;
  radius: number;
}

export interface PhysicsEntity extends Vector2 {
  velocity: Vector2;
  acceleration: Vector2;
  angularVelocity?: number;
}
