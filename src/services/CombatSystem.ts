import { Vector2Math } from '../math/Vector2';
import { Player, PlayerStats } from './Player';
import { Projectile } from '../entities/Projectile';
import { Entity } from './Player';
import { Vector2 } from '../math/Vector2';

export class CombatSystem {
  private projectiles: Map<string, Projectile> = new Map();
  private entityHealth: Map<string, number> = new Map();
  private lastDamageTime: Map<string, number> = new Map();

  public addProjectile(projectile: Projectile): void {
    this.projectiles.set(projectile.position.hashCode(), projectile);
  }

  public removeProjectile(id: string): void {
    this.projectiles.delete(id);
  }

  public createExplosion(position: Vector2, radius: number = 50): void {
    // Explosion effect at position
    console.log(`Explosion at (${position.x.toFixed(1)}, ${position.y.toFixed(1)})`);
  }

  public checkEntityDamage(entity: Entity, damage: number): boolean {
    if (!entity) return false;

    const entityId = entity.position.hashCode();
    const currentHealth = this.entityHealth.get(entityId) ?? 100;
    
    if (currentHealth - damage <= 0) {
      // Entity destroyed
      this.entityHealth.set(entityId, 0);
      return true;
    }

    this.entityHealth.set(entityId, currentHealth - damage);
    return false;
  }

  public healEntity(entity: Entity, amount: number): void {
    if (!entity) return;

    const entityId = entity.position.hashCode();
    const currentHealth = this.entityHealth.get(entityId) ?? 0;
    
    this.entityHealth.set(entityId, Math.min(100, currentHealth + amount));
  }

  public getEntityHealth(entity: Entity): number {
    const entityId = entity.position.hashCode();
    return this.entityHealth.get(entityId) ?? 100;
  }
}

export interface Vector2 {
  x: number;
  y: number;
}
