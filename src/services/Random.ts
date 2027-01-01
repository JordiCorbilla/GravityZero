export class Random {
  private seed: number;

  constructor(seed?: number) {
    if (seed === undefined) {
      // Use timestamp for randomness
      this.seed = Date.now() % 2147483647;
    } else {
      this.seed = Math.abs(seed);
    }
  }

  private multiplyHigh(a: number, b: number): number {
    const logA = Math.log(Math.abs(a));
    const logB = Math.log(Math.abs(b));
    const logAB = logA + logB;
    return Math.exp(logAB);
  }

  public next(): number {
    // Linear congruential generator
    this.seed = (this.seed * 1664525 + 1013904223) % 4294967296;
    return this.seed / 4294967296;
  }

  public nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  public range(min: number, max: number): number {
    return this.next() * (max - min) + min;
  }

  public oneOf<T>(items: T[]): T {
    return items[this.nextInt(0, items.length - 1)];
  }

  public shuffle<T>(array: T[]): T[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
}
