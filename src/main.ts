import { Game, createCaromAPI } from './game';
import { Renderer } from './renderer';
import { InputManager } from './input';
import { AudioManager } from './audio';
import { FIXED_DT } from './constants';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const renderer = new Renderer(renderer_init(canvas));
const input = new InputManager(canvas);
const audio = new AudioManager();
const game = new Game(input, audio);

function renderer_init(c: HTMLCanvasElement): HTMLCanvasElement {
  return c;
}

renderer.resize();
window.addEventListener('resize', () => renderer.resize());

const api = createCaromAPI(game);
window.__carom = api;

let debugOverlay = false;

function handleMenuInput(code: string, type: 'down' | 'up') {
  if (type !== 'down') return;
  const s = game.state;

  if (s.screen === 'title') {
    if (code === 'ArrowUp' || code === 'KeyW') {
      s.menuIndex = (s.menuIndex + 2) % 3;
      audio.menuSelect();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      s.menuIndex = (s.menuIndex + 1) % 3;
      audio.menuSelect();
    } else if (code === 'Enter' || code === 'Space') {
      audio.init();
      if (s.menuIndex === 0) {
        game.startMatch('solo');
      } else if (s.menuIndex === 1) {
        game.startMatch('versus');
      } else {
        s.screen = 'howto';
      }
    }
  } else if (s.screen === 'howto') {
    if (code === 'Enter' || code === 'Space' || code === 'Escape') {
      s.screen = 'title';
      s.menuIndex = 0;
    }
  } else if (s.screen === 'playing' || s.screen === 'countdown') {
    if (code === 'Escape' || code === 'KeyP') {
      s.screen = 'paused';
      s.pauseMenuIndex = 0;
    } else if (code === 'KeyM') {
      s.muted = !s.muted;
      audio.setMuted(s.muted);
    } else if (code === 'Backquote') {
      debugOverlay = !debugOverlay;
    }
  } else if (s.screen === 'paused') {
    if (code === 'ArrowUp' || code === 'KeyW') {
      s.pauseMenuIndex = (s.pauseMenuIndex + 2) % 3;
      audio.menuSelect();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      s.pauseMenuIndex = (s.pauseMenuIndex + 1) % 3;
      audio.menuSelect();
    } else if (code === 'Enter' || code === 'Space') {
      if (s.pauseMenuIndex === 0) {
        s.screen = 'playing';
      } else if (s.pauseMenuIndex === 1) {
        game.startMatch(s.mode);
      } else {
        s.screen = 'title';
        s.menuIndex = 0;
      }
    } else if (code === 'Escape') {
      s.screen = 'playing';
    } else if (code === 'KeyM') {
      s.muted = !s.muted;
      audio.setMuted(s.muted);
    }
  } else if (s.screen === 'matchover') {
    if (code === 'ArrowUp' || code === 'KeyW') {
      s.matchOverMenuIndex = (s.matchOverMenuIndex + 1) % 2;
      audio.menuSelect();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      s.matchOverMenuIndex = (s.matchOverMenuIndex + 1) % 2;
      audio.menuSelect();
    } else if (code === 'Enter' || code === 'Space') {
      if (s.matchOverMenuIndex === 0) {
        game.startMatch(s.mode);
      } else {
        s.screen = 'title';
        s.menuIndex = 0;
      }
    } else if (code === 'KeyM') {
      s.muted = !s.muted;
      audio.setMuted(s.muted);
    }
  }
}

input.setOneShotHandler(handleMenuInput);

let lastTime = 0;
let accumulator = 0;

function gameLoop(now: number) {
  if (lastTime === 0) {
    lastTime = now;
  }
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  if (game.state.autoStep) {
    accumulator += dt;
    while (accumulator >= FIXED_DT) {
      game.updatePaddles(FIXED_DT);
      game.updateAI(FIXED_DT);
      game.physicsStep(FIXED_DT);
      accumulator -= FIXED_DT;
    }
  }

  renderer.render(game.state, debugOverlay);
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
