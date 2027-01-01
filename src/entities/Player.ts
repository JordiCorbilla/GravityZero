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

export class Player extends Ship implements Vector2 {
  private stats: PlayerStats;
  private components: PlayerComponents;
  public name: string;

  constructor(
    position: Vector2,
    config?: Partial<PlayerStats> & Partial<PlayerComponents>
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
    if (this.shields > 0) {
      const shieldDmg = Math.min(this.shields, amount);
      this.shields -= shieldDmg;
      amount -= shieldDmg;
      
      if (amount <= 0) return;
    }

    // Apply hull damage
    this.hull = Math.max(0, this.hull - amount);
    
    if (this.hull <= 0) {
      this.destroy();
    }
  }

  public heal(amount: number): void {
    this.hull = Math.min(this.stats.maxHull, this.hull + amount);
  }

  public chargeShields(): void {
    // Slowly regenerate shields
    if (this.shields < this.stats.maxShields) {
      this.shields = Math.min(
        this.stats.maxShields,
        this.shields + this.stats.energy * 0.1
      );
    }
  }

  public refuel(amount: number): void {
    this.fuel = Math.min(this.stats.maxFuel, this.fuel + amount);
  }

  public hasEnoughFuel(thrustLevel: number): boolean {
    const fuelConsumption = thrustLevel * 0.2; // Fuel per thrust level
    return this.fuel >= fuelConsumption;
  }

  public useFuel(amount: number): void {
    this.fuel = Math.max(0, this.fuel - amount);
  }

  public canAttack(): boolean {
    return this.hull > 0 && !this.isDead;
  }

  public getStats(): Readonly<PlayerStats> {
    return { ...this.stats };
  }

  public destroy(): void {
    super.destroy();
  }

  public getShieldColor(): string {
    const ratio = this.shields / this.stats.maxShields;
    if (ratio > 0.6) return '#44ffff';
    if (ratio > 0.3) return '#88ffff';
    return '#ff8888';
  }

  public getCargoSpace(): number {
    return this.stats.maxCargo - this.cargo;
  }

  public depositResource(amount: number, resourceType: Resource): void {
    if (this.cargo + amount <= this.stats.maxCargo) {
      this.cargo += amount;
      return true;
    }
    return false;
  }

  public hasResource(resourceType: Resource): boolean {
    return this.cargo > 0;
  }
}

export interface Resource {
  type: 'iron' | 'titanium' | 'crystal' | 'fuel' | 'depleted_uranium';
  value: number;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
}

export class Ship extends Entity {
  protected velocity: Vector2 = { x: 0, y: 0 };
  protected isDead: boolean = false;
  private rotation: number = 0;
  protected stats: Partial<PlayerStats>;

  constructor(
    position: Vector2,
    config?: Partial<ShipConfig> & Partial<PlayerStats>
  ) {
    super(position);
    this.stats = config ?? {};
  }

  public destroy(): void {
    this.isDead = true;
  }
}

export interface ShipConfig {
  radius: number;
  maxHull?: number;
  maxShields?: number;
}

export class Entity {
  protected position: Vector2;

  constructor(position: Vector2) {
    this.position = position;
  }

  public getPos(): Readonly<Vector2> {
    return this.position;
  }
}
