export class InputManager {
  private held = new Set<string>();
  private listeners: Array<{ down: (e: KeyboardEvent) => void; up: (e: KeyboardEvent) => void }> = [];
  private canvas: HTMLElement;

  constructor(canvas: HTMLElement) {
    this.canvas = canvas;
    const onKeyDown = (e: KeyboardEvent) => {
      this.held.add(e.code);
      this.handleOneShot(e.code, 'down');
    };
    const onKeyUp = (e: KeyboardEvent) => {
      this.held.delete(e.code);
      this.handleOneShot(e.code, 'up');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    this.listeners.push({
      down: onKeyDown,
      up: onKeyUp,
    });
  }

  private oneShotCallback: ((code: string, type: 'down' | 'up') => void) | null = null;

  setOneShotHandler(cb: (code: string, type: 'down' | 'up') => void) {
    this.oneShotCallback = cb;
  }

  private handleOneShot(code: string, type: 'down' | 'up') {
    if (this.oneShotCallback) {
      this.oneShotCallback(code, type);
    }
  }

  isHeld(code: string): boolean {
    return this.held.has(code);
  }

  syntheticDown(code: string) {
    this.held.add(code);
    this.handleOneShot(code, 'down');
  }

  syntheticUp(code: string) {
    this.held.delete(code);
    this.handleOneShot(code, 'up');
  }

  syntheticPress(code: string) {
    this.syntheticDown(code);
    this.syntheticUp(code);
  }

  isMovementKey(code: string): boolean {
    return code === 'ArrowUp' || code === 'ArrowDown' || code === 'KeyW' || code === 'KeyS';
  }

  getLeftPaddleVy(mode: 'solo' | 'versus'): number {
    let vy = 0;
    if (mode === 'versus') {
      if (this.isHeld('KeyW')) {
        if (!this.isHeld('KeyS')) {
          vy = -720;
        }
      } else if (this.isHeld('KeyS')) {
        vy = 720;
      }
    } else {
      if (this.isHeld('KeyW') || this.isHeld('ArrowUp')) {
        if (!this.isHeld('KeyS') && !this.isHeld('ArrowDown')) {
          vy = -720;
        }
      } else if (this.isHeld('KeyS') || this.isHeld('ArrowDown')) {
        vy = 720;
      }
    }
    return vy;
  }

  getRightPaddleVy(): number {
    let vy = 0;
    if (this.isHeld('ArrowUp')) {
      if (!this.isHeld('ArrowDown')) {
        vy = -720;
      }
    } else if (this.isHeld('ArrowDown')) {
      vy = 720;
    }
    return vy;
  }

  destroy() {
    for (const l of this.listeners) {
      window.removeEventListener('keydown', l.down);
      window.removeEventListener('keyup', l.up);
    }
  }
}
