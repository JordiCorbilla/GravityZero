export interface Vector2 {
  x: number;
  y: number;
}

export class Vector2Math {
  static add(v1: Vector2, v2: Vector2): Vector2 {
    return { x: v1.x + v2.x, y: v1.y + v2.y };
  }

  static subtract(v1: Vector2, v2: Vector2): Vector2 {
    return { x: v1.x - v2.x, y: v1.y - v2.y };
  }

  static multiply(v: Vector2, scalar: number): Vector2 {
    return { x: v.x * scalar, y: v.y * scalar };
  }

  static dot(v1: Vector2, v2: Vector2): number {
    return v1.x * v2.x + v1.y * v2.y;
  }

  static cross(v1: Vector2, v2: Vector2): number {
    return v1.x * v2.y - v1.y * v2.x;
  }

  static magnitude(v: Vector2): number {
    return Math.sqrt(v.x * v.x + v.y * v.y);
  }

  static normalize(v: Vector2): Vector2 {
    const mag = this.magnitude(v);
    return mag > 0 ? { x: v.x / mag, y: v.y / mag } : { x: 0, y: 0 };
  }

  static lengthSq(v: Vector2): number {
    return v.x * v.x + v.y * v.y;
  }

  static distance(v1: Vector2, v2: Vector2): number {
    const dx = v2.x - v1.x;
    const dy = v2.y - v1.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  static angle(v1: Vector2, v2: Vector2): number {
    const dx = v2.x - v1.x;
    const dy = v2.y - v1.y;
    return Math.atan2(dy, dx);
  }

  static rotate(v: Vector2, angle: number): Vector2 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      x: v.x * cos - v.y * sin,
      y: v.x * sin + v.y * cos,
    };
  }

  static toPolar(v: Vector2): { r: number; theta: number } {
    return {
      r: Math.sqrt(v.x * v.x + v.y * v.y),
      theta: Math.atan2(v.y, v.x),
    };
  }

  static fromPolar(r: number, theta: number): Vector2 {
    return { x: r * Math.cos(theta), y: r * Math.sin(theta) };
  }

  static clamp(v: Vector2, min: Vector2, max: Vector2): Vector2 {
    return { x: Math.max(min.x, Math.min(max.x, v.x)), y: Math.max(min.y, Math.min(max.y, v.y)) };
  }
}
