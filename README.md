# Carom

A neon top-down paddle duel that runs entirely in the browser. Two paddles face each other across a dark field while a ball ricochets between them, off the walls, and off a pair of spinning, swaying obstacles in the middle of the field.

## Quick Start

```bash
npm ci
npm run build
```

Then serve the `dist/` directory with any static file server:

```bash
npx serve dist
```

## Development

```bash
npm ci
npm run dev
```

This starts a Vite dev server with hot module reloading.

## Game Modes

- **Solo** — Play against an AI opponent on the right paddle.
- **Versus** — Two local players share the keyboard.

## Controls

| Action | Key |
|--------|-----|
| Player 1 (left paddle) | `W` / `S` or `Up` / `Down` (Solo) |
| Player 1 (left paddle) | `W` / `S` (Versus) |
| Player 2 (right paddle) | `Up` / `Down` (Versus only) |
| Menu navigation | `Up` / `Down` or `W` / `S` |
| Confirm selection | `Enter` or `Space` |
| Pause | `Esc` or `P` |
| Mute | `M` |
| Debug overlay | `` ` `` (backtick) |

## How to Play

### Spin

Swipe your paddle at the moment of contact to curve the ball. Moving the paddle downward as you hit curves the ball one way; moving it upward curves it the other way. Use spin to bend shots around obstacles and wrong-foot your opponent.

### Obstacles

Two obstacles in the middle of the field sway up and down and rotate continuously. The ball bounces off their angled faces, creating bank-shot opportunities. Reading the moving, rotating obstacles is the heart of the game.

### Scoring

First player to 11 points wins. If the score reaches 10-10, play continues until one player leads by 2.

## Debug API

The game exposes `window.__carom` for debugging and automation:

```js
// Reset and start a match
window.__carom.reset({ seed: 42 });
window.__carom.startMatch('versus');
window.__carom.serve();

// Step the simulation manually
window.__carom.step(120); // advance 1 second

// Read the game state
const snap = window.__carom.snapshot();

// Control paddles and ball
window.__carom.setPaddle('left', { cy: 300, vy: 200 });
window.__carom.setBall(0, { x: 600, y: 360, vx: 500, vy: 0 });

// Return to real-time
window.__carom.setAutoStep(true);
```

Toggle the debug overlay in-game with the backtick key.

## Tech Stack

- TypeScript
- Canvas 2D rendering
- Vite bundler
- Web Audio API for synthesized sound effects
- Playwright for automated testing

## Build Output

`npm run build` produces a static site in `dist/` with an `index.html` entry point. The output is self-contained with no runtime dependencies or network calls.
