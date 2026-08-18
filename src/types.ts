export type Screen = 'title' | 'howto' | 'countdown' | 'playing' | 'paused' | 'matchover';
export type Mode = 'solo' | 'versus';
export type Side = 'left' | 'right';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Paddle {
  cx: number;
  cy: number;
  vy: number;
  targetVy: number;
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  spin: number;
  held: boolean;
}

export interface Obstacle {
  baseX: number;
  baseY: number;
  cx: number;
  cy: number;
  theta: number;
}

export interface Score {
  p1: number;
  p2: number;
}

export interface AiState {
  targetY: number;
  delayTimer: number;
  predictedY: number;
}

export interface GameState {
  screen: Screen;
  mode: Mode;
  score: Score;
  winner: Side | null;
  muted: boolean;
  menuIndex: number;
  pauseMenuIndex: number;
  matchOverMenuIndex: number;
  howToPageIndex: number;

  paddleLeft: Paddle;
  paddleRight: Paddle;
  ball: Ball;
  obstacles: Obstacle[];

  obstacleClock: number;
  simTime: number;
  countdownTimer: number;
  lastScorer: Side;
  firstServe: boolean;

  ballTrail: Vec2[];
  ai: AiState;

  autoStep: boolean;
  driverControl: boolean;
  aiControl: boolean;
  obstacleClockFrozen: boolean;

  keysDown: Set<string>;
}

export interface Snapshot {
  version: 1;
  screen: Screen;
  mode: Mode;
  score: Score;
  winner: Side | null;
  muted: boolean;
  paddles: {
    left: { cy: number; vy: number };
    right: { cy: number; vy: number };
  };
  ball: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    speed: number;
    spin: number;
    held: boolean;
  };
  obstacles: Array<{ cx: number; cy: number; theta: number }>;
  simTime: number;
}

export interface CaromAPI {
  version: 1;
  reset(options?: { seed?: number }): void;
  step(ticks: number): void;
  setAutoStep(enabled: boolean): void;
  snapshot(): Snapshot;
  startMatch(mode: Mode): void;
  serve(): void;
  setScore(p1: number, p2: number): void;
  setPaddle(side: Side, state: { cy?: number; vy?: number }): void;
  setBall(index: number, state: { x?: number; y?: number; vx?: number; vy?: number; spin?: number }): void;
  setAiControl(enabled: boolean): void;
  setObstacleClock(t: number): void;
  keyDown(code: string): void;
  keyUp(code: string): void;
  press(code: string): void;
}

declare global {
  interface Window {
    __carom: CaromAPI;
  }
}
