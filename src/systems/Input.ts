/** Keyboard and pointer input, expressed in CSS viewport pixels. */
export class InputManager {
  private keys = new Set<string>();
  private mouse = { x: 0, y: 0, down: false, moved: false };
  private touch = { x: 0, y: 0 };
  private initialized = false;

  constructor(private onKey?: (key: string, pressed: boolean) => void) {}

  public init(): void {
    if (this.initialized) return;
    this.initialized = true;
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code.toLowerCase());
      this.keys.add(e.key.toLowerCase());
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      this.onKey?.(e.key.toLowerCase(), true);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code.toLowerCase());
      this.keys.delete(e.key.toLowerCase());
      this.onKey?.(e.key.toLowerCase(), false);
    });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      this.mouse = { ...this.mouse, x: e.clientX, y: e.clientY, moved: true };
    });
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      this.mouse = { x: e.clientX, y: e.clientY, down: e.button === 0, moved: true };
    });
    window.addEventListener('pointerup', () => { this.mouse.down = false; });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
      this.touch = { x: 0, y: 0 };
    });

    // Only show the existing virtual joystick on touch devices.
    if (navigator.maxTouchPoints > 0) this.initJoystick();
  }

  private initJoystick(): void {
    const pad = document.createElement('div');
    pad.id = 'virtual-joypad';
    pad.style.cssText = 'position:fixed;bottom:20px;left:20px;width:120px;height:120px;background:rgba(30,40,50,.5);border:2px solid #64788c;border-radius:50%;touch-action:none;z-index:2;';
    const stick = document.createElement('div');
    stick.style.cssText = 'position:absolute;width:44px;height:44px;left:36px;top:36px;background:rgba(100,150,200,.6);border-radius:50%;pointer-events:none;';
    pad.append(stick);
    document.body.append(pad);

    let activePointer: number | null = null;
    const update = (e: PointerEvent) => {
      if (e.pointerId !== activePointer) return;
      const rect = pad.getBoundingClientRect();
      const dx = e.clientX - rect.left - rect.width / 2;
      const dy = e.clientY - rect.top - rect.height / 2;
      const radius = 38;
      const scale = Math.max(radius, Math.hypot(dx, dy));
      this.touch = { x: dx / scale, y: dy / scale };
      stick.style.transform = 'translate(' + this.touch.x * radius + 'px,' + this.touch.y * radius + 'px)';
    };
    const reset = (e: PointerEvent) => {
      if (e.pointerId !== activePointer) return;
      activePointer = null;
      this.touch = { x: 0, y: 0 };
      stick.style.transform = '';
    };
    pad.addEventListener('pointerdown', (e) => {
      if (activePointer !== null) return;
      activePointer = e.pointerId;
      pad.setPointerCapture(e.pointerId);
      update(e);
    });
    pad.addEventListener('pointermove', update);
    pad.addEventListener('pointerup', reset);
    pad.addEventListener('pointercancel', reset);
    pad.addEventListener('lostpointercapture', reset);
    window.addEventListener('blur', () => { activePointer = null; stick.style.transform = ''; });
  }

  public isDown(key: string): boolean { return this.keys.has(key.toLowerCase()); }
  public getMouseX(): number { return this.mouse.x; }
  public getMouseY(): number { return this.mouse.y; }
  public isMouseDown(): boolean { return this.mouse.down; }
  public hasMousePosition(): boolean { return this.mouse.moved; }
  public getMovement(): { x: number; y: number } {
    const x = Number(this.isDown('KeyD') || this.isDown('ArrowRight')) - Number(this.isDown('KeyA') || this.isDown('ArrowLeft')) + this.touch.x;
    const y = Number(this.isDown('KeyS') || this.isDown('ArrowDown')) - Number(this.isDown('KeyW') || this.isDown('ArrowUp')) + this.touch.y;
    const length = Math.max(1, Math.hypot(x, y));
    return { x: x / length, y: y / length };
  }
}
