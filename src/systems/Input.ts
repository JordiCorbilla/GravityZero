export class InputManager {
  private keys: Map<string, boolean> = new Map();
  private mouse: { x: number; y: number; down: boolean } = { x: 0, y: 0, down: false };
  
  constructor(private onKey?: (key: string, pressed: boolean) => void) {}
  
  public init(): void {
    window.addEventListener('keydown', (e) => {
      this.keys.set(e.code, true);
      if (this.onKey) {
        this.onKey(e.key.toLowerCase(), true);
      }
    });
    
    window.addEventListener('keyup', (e) => {
      this.keys.set(e.code, false);
      if (this.onKey) {
        this.onKey(e.key.toLowerCase(), false);
      }
    });
    
    window.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
    });
    
    window.addEventListener('mousedown', () => {
      this.mouse.down = true;
    });
    
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
    
    // Touch support
    let touchStartX = 0;
    let touchStartY = 0;
    
    const handleTouch = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        this.mouse.x = touch.clientX;
        this.mouse.y = touch.clientY;
      }
      
      for (const touch of e.changedTouches) {
        if (touch.identifier !== touchStartX && touch.identifier !== touchStartY) {
          if (e.type === 'touchend') {
            this.mouse.down = false;
          }
        } else {
          const x = touch.clientX;
          const y = touch.clientY;
          
          if (e.type === 'touchstart' || e.type === 'touchmove') {
            this.mouse.x = x;
            this.mouse.y = y;
            this.mouse.down = true;
            
            // Map to game world coordinates
            if (this.onKey) {
              const dx = x - touchStartX;
              const dy = y - touchStartY;
              
              this.onKey('left', Math.abs(dx) > Math.abs(dy));
              this.onKey('up', dy < 0);
              this.onKey('right', Math.abs(dx) > Math.abs(dy) && dx > 0);
              this.onKey('down', dy > 0);
            }
          }
        }
      }
      
      touchStartX = x;
      touchStartY = y;
    };
    
    window.addEventListener('touchstart', handleTouch);
    window.addEventListener('touchmove', handleTouch);
    window.addEventListener('touchend', (e: TouchEvent) => {
      for (const touch of e.changedTouches) {
        if (touch.identifier === touchStartX || touch.identifier === touchStartY) {
          this.mouse.down = false;
          touchStartX = 0;
          touchStartY = 0;
        }
      }
    });
    
    // Virtual joystick area setup for mobile
    const joypadArea = document.createElement('div');
    joypadArea.id = 'virtual-joypad';
    joypadArea.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 20px;
      width: 150px;
      height: 150px;
      background: rgba(30, 40, 50, 0.5);
      border-radius: 50%;
      border: 2px solid rgba(100, 120, 140, 0.5);
      touch-action: none;
    `;
    
    const stick = document.createElement('div');
    stick.id = 'joystick-stick';
    stick.style.cssText = `
      position: absolute;
      width: 60px;
      height: 60px;
      background: rgba(100, 150, 200, 0.6);
      border-radius: 50%;
      top: 45px;
      left: 45px;
    `;
    
    joypadArea.appendChild(stick);
    document.body.appendChild(joypadArea);
    
    let stickX = 0;
    let stickY = 0;
    
    const updateStick = (e: PointerEvent | TouchEvent) => {
      if ('clientX' in e && 'clientY' in e) {
        const touch = 'touches' in e ? e.touches[0] : { clientX: (e as PointerEvent).clientX, clientY: (e as PointerEvent).clientY };
        stickX = touch.clientX - 75; // Joypad center at 45 + 30 radius
        stickY = touch.clientY - 75;
      }
      
      stick.style.transform = `translate(${stickX}px, ${stickY}px)`;
    };
    
    const handleJoystickTouch = (e: TouchEvent | PointerEvent) => {
      e.preventDefault();
      if ('touches' in e && e.touches.length > 0) {
        updateStick(e);
      } else if ('clientX' in e) {
        updateStick(e);
      }
    };
    
    joypadArea.addEventListener('touchstart', handleJoystickTouch);
    joypadArea.addEventListener('pointerenter', handleJoystickTouch);
    joypadArea.addEventListener('touchmove', (e: TouchEvent) => {
      e.preventDefault();
      updateStick(e);
    });
  }
  
  public isDown(key: string): boolean {
    return this.keys.has(key.toLowerCase()) ? this.keys.get(key.toLowerCase()) || false : false;
  }
  
  public getMouseX(): number {
    return this.mouse.x;
  }
  
  public getMouseY(): number {
    return this.mouse.y;
  }
  
  public isMouseDown(): boolean {
    return this.mouse.down;
  }
}
