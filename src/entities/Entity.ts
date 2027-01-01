import type { Vector2 } from '../math/Vector2';

/** Shared world-space entity; positions and velocities use canvas axes (y down). */
export class Entity {
  private static nextId = 0;
  public readonly id = String(Entity.nextId++);
  public isRenderable = true;
  public isDead = false;

  constructor(public position: Vector2, public radius = 10) {
    this.position = { ...position };
  }

  public getPos(): Readonly<Vector2> {
    return this.position;
  }

  public destroy(): void {
    this.isDead = true;
    this.isRenderable = false;
  }
}
