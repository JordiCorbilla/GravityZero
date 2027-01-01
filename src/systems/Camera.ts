export interface CameraConfig {
  position?: Vector2;
  zoom?: number;
}

export interface Vector2 {
  x: number;
  y: number;
}

class Vector2Impl {
  constructor(public x = 0, public y = 0) {}
}

export class Camera {
  private config: CameraConfig = { position: { x: 0, y: 0 }, zoom: 1 };
  private targetPosition: Vector2 | null = null;
  
  constructor(config?: Partial<CameraConfig>) {
    Object.assign(this.config, config);
  }
  
  public setPosition(x: number, y: number): void {
    this.config.position = { x, y };
    this.targetPosition = null;
  }
  
  public getPosition(): Vector2 | null {
    return this.config.position || this.targetPosition;
  }
  
  public smoothMove(dt: number): void {
    if (this.targetPosition) {
      const targetX = this.targetPosition.x;
      const targetY = this.targetPosition.y;
      const currentX = this.config.position?.x ?? 0;
      const currentY = this.config.position?.y ?? 0;
      
      const interpolationSpeed = 5 * dt;
      const newX = currentX + (targetX - currentX) * Math.min(1, interpolationSpeed);
      const newY = currentY + (targetY - currentY) * Math.min(1, interpolationSpeed);
      
      this.config.position = { x: newX, y: newY };
    }
  }
  
  public follow(targetPosition: Vector2, dt: number): void {
    this.targetPosition = targetPosition;
  }
  
  public getZoom(): number {
    return this.config.zoom ?? 1;
  }
}
