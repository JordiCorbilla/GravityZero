import { Vector2 } from '../math/Vector2';

interface Entity {
  position: Vector2;
  radius?: number;
  velocity: Vector2;
}

export class CollisionSystem {
  private entities: Map<string, any> = new Map();

  public addEntity(id: string, entity: { position: Vector2; radius?: number }): void {
    this.entities.set(id, entity);
  }

  public removeEntity(id: string): void {
    this.entities.delete(id);
  }

  public checkCircleCollision(entity1: Entity, entity2: Entity): boolean {
    const dx = entity2.position.x - entity1.position.x;
    const dy = entity2.position.y - entity1.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    const r1 = entity1.radius ?? 10;
    const r2 = entity2.radius ?? 10;
    
    return distance < (r1 + r2);
  }

  public checkAABBCollision(rect1: { x: number; y: number; width: number; height: number }, rect2: { x: number; y: number; width: number; height: number }): boolean {
    return !(
      rect1.x + rect1.width < rect2.x ||
      rect1.x > rect2.x + rect2.width ||
      rect1.y + rect1.height < rect2.y ||
      rect1.y > rect2.y + rect2.height
    );
  }

  public resolveCollision(entity1: Entity, entity2: Entity): void {
    const dx = entity2.position.x - entity1.position.x;
    const dy = entity2.position.y - entity1.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance === 0) return;

    const r1 = entity1.radius ?? 10;
    const r2 = entity2.radius ?? 10;
    const overlap = Math.max(0, (r1 + r2 - distance) / 2);

    const normalX = dx / distance;
    const normalY = dy / distance;

    entity1.position.x -= normalX * overlap;
    entity1.position.y -= normalY * overlap;
    entity2.position.x += normalX * overlap;
    entity2.position.y += normalY * overlap;
  }

  public pointInCircle(point: Vector2, center: Vector2, radius: number): boolean {
    const dx = point.x - center.x;
    const dy = point.y - center.y;
    return dx * dx + dy * dy <= radius * radius;
  }

  public getDistanceFromPoint(point: Vector2, lineStart: Vector2, lineEnd: Vector2): number {
    const A = point.x - lineStart.x;
    const B = point.y - lineStart.y;
    const C = lineEnd.x - lineStart.x;
    const D = lineEnd.y - lineStart.y;

    const dot = A * C + B * D;
    const lenSq = C * C + D * D;
    let param = -1;

    if (lenSq !== 0) {
      param = dot / lenSq;
    }

    let xx, yy;

    if (param < 0) {
      xx = lineStart.x;
      yy = lineStart.y;
    } else if (param > 1) {
      xx = lineEnd.x;
      yy = lineEnd.y;
    } else {
      xx = lineStart.x + param * C;
      yy = lineStart.y + param * D;
    }

    const dx2 = point.x - xx;
    const dy2 = point.y - yy;

    return Math.sqrt(dx2 * dx2 + dy2 * dy2);
  }
}
