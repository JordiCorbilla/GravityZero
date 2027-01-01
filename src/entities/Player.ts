import type { Vector2 } from '../math/Vector2';
import { Ship } from './Ship';
export { Ship } from './Ship';
export { Entity } from './Entity';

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

export interface PlayerComponents {
  weapons: Weapon[];
  armorType: ArmorType;
}

export type Weapon = 'blaster' | 'railgun' | 'plasma_cannon';
export type ArmorType = 'light' | 'heavy';

export class Player extends Ship {
  private stats: PlayerStats;
  private components: PlayerComponents;
  public name: string;

  constructor(
    position: Vector2,
    config?: { stats?: Partial<PlayerStats>; components?: Partial<PlayerComponents> }
  ) {
    super(position);
    
    this.name = 'Explorer';
    
    const defaultStats: PlayerStats = {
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
      engineEfficiency: 1.0,
    };

    const defaultComponents: PlayerComponents = {
      weapons: ['blaster'],
      armorType: 'light',
    };

    this.stats = { ...defaultStats, ...config?.stats };
    this.components = { ...defaultComponents, ...config?.components };
  }

  public takeDamage(amount: number): void {
    // Shields take damage first
    if (this.stats.shields > 0) {
      const shieldDmg = Math.min(this.stats.shields, amount);
      this.stats.shields -= shieldDmg;
      amount -= shieldDmg;
      
      if (amount <= 0) return;
    }

    // Apply hull damage
    this.stats.hull = Math.max(0, this.stats.hull - amount);
    
    if (this.stats.hull <= 0) {
      this.destroy();
    }
  }

  public heal(amount: number): void {
    this.stats.hull = Math.min(this.stats.maxHull, this.stats.hull + amount);
  }

  public chargeShields(): void {
    // Slowly regenerate shields
    if (this.stats.shields < this.stats.maxShields) {
      this.stats.shields = Math.min(
        this.stats.maxShields,
        this.stats.shields + this.stats.energy * 0.1
      );
    }
  }

  public refuel(amount: number): void {
    this.stats.fuel = Math.min(this.stats.maxFuel, this.stats.fuel + amount);
  }

  public hasEnoughFuel(thrustLevel: number): boolean {
    const fuelConsumption = thrustLevel * 0.2; // Fuel per thrust level
    return this.stats.fuel >= fuelConsumption;
  }

  public useFuel(amount: number): void {
    this.stats.fuel = Math.max(0, this.stats.fuel - amount);
  }

  public canAttack(): boolean {
    return this.stats.hull > 0 && !this.isDead;
  }

  public getStats(): Readonly<PlayerStats> {
    return { ...this.stats };
  }

  public destroy(): void {
    super.destroy();
  }

  public override draw(ctx: CanvasRenderingContext2D): void {
    if (this.isDead) return;
    if (this.stats.shields > 0) {
      ctx.save();
      ctx.strokeStyle = this.getShieldColor();
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.position.x, this.position.y, this.radius * 1.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    super.draw(ctx);
  }

  public getShieldColor(): string {
    const ratio = this.stats.shields / this.stats.maxShields;
    if (ratio > 0.6) return '#44ffff';
    if (ratio > 0.3) return '#88ffff';
    return '#ff8888';
  }

  public getCargoSpace(): number {
    return this.stats.maxCargo - this.stats.cargo;
  }

  public depositResource(amount: number, resourceType: Resource): boolean {
    if (this.stats.cargo + amount <= this.stats.maxCargo) {
      this.stats.cargo += amount;
      return true;
    }
    return false;
  }

  public hasResource(resourceType: Resource): boolean {
    return this.stats.cargo > 0;
  }
}

export interface Resource {
  type: 'iron' | 'titanium' | 'crystal' | 'fuel' | 'depleted_uranium';
  value: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
}

export interface ShipConfig {
  radius: number;
  maxHull?: number;
  maxShields?: number;
}
