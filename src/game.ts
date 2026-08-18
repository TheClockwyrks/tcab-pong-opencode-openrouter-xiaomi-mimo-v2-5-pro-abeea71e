import {
  GameState, Screen, Mode, Side, Paddle, Ball, Obstacle, Score, AiState, Snapshot, CaromAPI,
} from './types';
import {
  W, H, PADDLE_W, PADDLE_H, PADDLE_SPEED, PADDLE_LEFT_X, PADDLE_RIGHT_X,
  PADDLE_CY_MIN, PADDLE_CY_MAX, BALL_R, SERVE_SPEED, SPEED_MULT, SPEED_CAP,
  OBS_HW, OBS_HH, OBS_A_BASE, OBS_B_BASE, OBS_AMP, OBS_PERIOD, OBS_ROT_SPEED,
  AI_MAX_SPEED, AI_DEADZONE, AI_DELAY, WIN_SCORE, DEUCE_SCORE, DEUCE_LEAD,
  COUNTDOWN_TIME, SERVE_ANGLE_MAX, FIXED_DT, SPIN_DECAY_HALF_LIFE, SPIN_MAX, SPIN_FACTOR,
  TRAIL_DURATION,
} from './constants';
import { SeededRNG } from './rng';
import { InputManager } from './input';
import { AudioManager } from './audio';

const DEG2RAD = Math.PI / 180;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function createInitialState(): GameState {
  return {
    screen: 'title',
    mode: 'solo',
    score: { p1: 0, p2: 0 },
    winner: null,
    muted: false,
    menuIndex: 0,
    pauseMenuIndex: 0,
    matchOverMenuIndex: 0,
    howToPageIndex: 0,

    paddleLeft: { cx: PADDLE_LEFT_X + PADDLE_W / 2, cy: H / 2, vy: 0, targetVy: 0 },
    paddleRight: { cx: PADDLE_RIGHT_X + PADDLE_W / 2, cy: H / 2, vy: 0, targetVy: 0 },
    ball: { x: W / 2, y: H / 2, vx: 0, vy: 0, speed: SERVE_SPEED, spin: 0, held: true },
    obstacles: [
      { baseX: OBS_A_BASE.x, baseY: OBS_A_BASE.y, cx: OBS_A_BASE.x, cy: OBS_A_BASE.y, theta: 0 },
      { baseX: OBS_B_BASE.x, baseY: OBS_B_BASE.y, cx: OBS_B_BASE.x, cy: OBS_B_BASE.y, theta: 0 },
    ],

    obstacleClock: 0,
    simTime: 0,
    countdownTimer: 0,
    lastScorer: 'left',
    firstServe: true,

    ballTrail: [],
    ai: { targetY: H / 2, delayTimer: 0, predictedY: H / 2 },

    autoStep: true,
    driverControl: false,
    aiControl: false,
    obstacleClockFrozen: false,

    keysDown: new Set(),
  };
}

export class Game {
  state: GameState;
  rng: SeededRNG;
  input: InputManager;
  audio: AudioManager;

  constructor(input: InputManager, audio: AudioManager) {
    this.state = createInitialState();
    this.rng = new SeededRNG(42);
    this.input = input;
    this.audio = audio;
  }

  reset(seed?: number) {
    this.state = createInitialState();
    if (seed !== undefined) {
      this.rng = new SeededRNG(seed);
    } else {
      this.rng = new SeededRNG(Date.now());
    }
    this.state.autoStep = false;
  }

  startMatch(mode: Mode) {
    this.state.mode = mode;
    this.state.score = { p1: 0, p2: 0 };
    this.state.winner = null;
    this.state.firstServe = true;
    this.state.lastScorer = 'left';
    this.state.obstacleClock = 0;
    this.state.simTime = 0;
    this.state.ballTrail = [];
    this.state.ai = { targetY: H / 2, delayTimer: 0, predictedY: H / 2 };
    this.state.driverControl = false;
    this.state.aiControl = false;
    this.state.obstacleClockFrozen = false;

    this.state.paddleLeft = { cx: PADDLE_LEFT_X + PADDLE_W / 2, cy: H / 2, vy: 0, targetVy: 0 };
    this.state.paddleRight = { cx: PADDLE_RIGHT_X + PADDLE_W / 2, cy: H / 2, vy: 0, targetVy: 0 };

    this.resetBall();
    this.state.screen = 'countdown';
    this.state.countdownTimer = COUNTDOWN_TIME;
  }

  resetBall() {
    this.state.ball = {
      x: W / 2, y: H / 2,
      vx: 0, vy: 0,
      speed: SERVE_SPEED,
      spin: 0,
      held: true,
    };
    this.state.ballTrail = [];
  }

  serveBall() {
    const angleMax = SERVE_ANGLE_MAX * DEG2RAD;
    const angle = this.rng.nextRange(-angleMax, angleMax);
    let dir: number;
    if (this.state.firstServe) {
      dir = -1;
      this.state.firstServe = false;
    } else {
      dir = this.state.lastScorer === 'left' ? 1 : -1;
    }
    const speed = SERVE_SPEED;
    this.state.ball.vx = dir * speed * Math.cos(angle);
    this.state.ball.vy = speed * Math.sin(angle);
    this.state.ball.speed = speed;
    this.state.ball.spin = 0;
    this.state.ball.held = false;
  }

  updateObstacles(dt: number) {
    if (this.state.obstacleClockFrozen && this.state.driverControl) return;
    this.state.obstacleClock += dt;
    const t = this.state.obstacleClock;
    const thetaRad = ((OBS_ROT_SPEED * t) % 360) * DEG2RAD;

    this.state.obstacles[0].cy = OBS_A_BASE.y + OBS_AMP * Math.sin(2 * Math.PI * t / OBS_PERIOD);
    this.state.obstacles[0].cx = OBS_A_BASE.x;
    this.state.obstacles[0].theta = thetaRad;

    this.state.obstacles[1].cy = OBS_B_BASE.y - OBS_AMP * Math.sin(2 * Math.PI * t / OBS_PERIOD);
    this.state.obstacles[1].cx = OBS_B_BASE.x;
    this.state.obstacles[1].theta = thetaRad;
  }

  physicsStep(dt: number) {
    const s = this.state;
    if (s.screen !== 'playing' && s.screen !== 'countdown') return;

    this.updateObstacles(dt);
    s.simTime += dt;

    if (s.screen === 'countdown') {
      s.countdownTimer -= dt;
      if (s.countdownTimer <= 0) {
        s.screen = 'playing';
        s.countdownTimer = 0;
        this.serveBall();
      }
      return;
    }

    const b = s.ball;
    if (b.held) return;

    const spinDecay = Math.pow(0.5, dt / SPIN_DECAY_HALF_LIFE);
    b.spin *= spinDecay;
    if (Math.abs(b.spin) < 0.1) b.spin = 0;

    const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    if (speed > 0) {
      const perpX = -b.vy / speed;
      const perpY = b.vx / speed;
      b.vx += perpX * b.spin * dt;
      b.vy += perpY * b.spin * dt;
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;

    this.collideWalls();
    this.collidePaddles();
    this.collideObstacles();
    this.checkGoal();

    b.speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);

    s.ballTrail.push({ x: b.x, y: b.y });
    const trailMax = Math.ceil(TRAIL_DURATION / FIXED_DT);
    while (s.ballTrail.length > trailMax) {
      s.ballTrail.shift();
    }
  }

  collideWalls() {
    const b = this.state.ball;
    if (b.y - BALL_R < 0) {
      b.y = BALL_R;
      b.vy = -b.vy;
      this.audio.wallBounce();
    } else if (b.y + BALL_R > H) {
      b.y = H - BALL_R;
      b.vy = -b.vy;
      this.audio.wallBounce();
    }
  }

  collidePaddles() {
    this.collidePaddleSingle(this.state.paddleLeft, 'left');
    this.collidePaddleSingle(this.state.paddleRight, 'right');
  }

  collidePaddleSingle(p: Paddle, side: Side) {
    const b = this.state.ball;

    const paddleL = p.cx - PADDLE_W / 2;
    const paddleR = p.cx + PADDLE_W / 2;
    const paddleT = p.cy - PADDLE_H / 2;
    const paddleB = p.cy + PADDLE_H / 2;

    const closestX = clamp(b.x, paddleL, paddleR);
    const closestY = clamp(b.y, paddleT, paddleB);
    const dx = b.x - closestX;
    const dy = b.y - closestY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist >= BALL_R) return;

    if (side === 'left' && b.vx >= 0) return;
    if (side === 'right' && b.vx <= 0) return;

    const offset = clamp((b.y - p.cy) / (PADDLE_H / 2), -1, 1);
    const angle = offset * 55 * DEG2RAD;
    const newSpeed = Math.min(b.speed * SPEED_MULT, SPEED_CAP);

    const dir = side === 'left' ? 1 : -1;
    b.vx = dir * newSpeed * Math.cos(angle);
    b.vy = newSpeed * Math.sin(angle);
    b.speed = newSpeed;

    b.spin += p.vy * SPIN_FACTOR;
    b.spin = clamp(b.spin, -SPIN_MAX, SPIN_MAX);

    if (side === 'left') {
      b.x = paddleR + BALL_R;
    } else {
      b.x = paddleL - BALL_R;
    }

    this.audio.paddleHit();
  }

  collideObstacles() {
    const b = this.state.ball;
    for (const obs of this.state.obstacles) {
      this.collideObstacleSingle(b, obs);
    }
  }

  collideObstacleSingle(b: Ball, obs: Obstacle) {
    const cosT = Math.cos(obs.theta);
    const sinT = Math.sin(obs.theta);

    const dx = b.x - obs.cx;
    const dy = b.y - obs.cy;
    const lx = dx * cosT + dy * sinT;
    const ly = -dx * sinT + dy * cosT;

    const qx = clamp(lx, -OBS_HW, OBS_HW);
    const qy = clamp(ly, -OBS_HH, OBS_HH);

    const ddx = lx - qx;
    const ddy = ly - qy;
    const dist = Math.sqrt(ddx * ddx + ddy * ddy);

    if (dist >= BALL_R) return;

    let nlx: number, nly: number;
    if (dist > 0.001) {
      nlx = ddx / dist;
      nly = ddy / dist;
    } else {
      const penX = OBS_HW - Math.abs(lx);
      const penY = OBS_HH - Math.abs(ly);
      if (penX < penY) {
        nlx = lx > 0 ? 1 : -1;
        nly = 0;
      } else {
        nlx = 0;
        nly = ly > 0 ? 1 : -1;
      }
    }

    const nx = nlx * cosT - nly * sinT;
    const ny = nlx * sinT + nly * cosT;

    const vDotN = b.vx * nx + b.vy * ny;
    if (vDotN < 0) {
      b.vx -= 2 * vDotN * nx;
      b.vy -= 2 * vDotN * ny;
    }

    const overlap = BALL_R - dist;
    b.x += nx * (overlap + 0.5);
    b.y += ny * (overlap + 0.5);

    this.audio.obstacleBounce();
  }

  checkGoal() {
    const b = this.state.ball;
    if (b.x - BALL_R < 0) {
      this.state.score.p2++;
      this.state.lastScorer = 'right';
      this.audio.scorePoint();
      this.afterPoint();
    } else if (b.x + BALL_R > W) {
      this.state.score.p1++;
      this.state.lastScorer = 'left';
      this.audio.scorePoint();
      this.afterPoint();
    }
  }

  afterPoint() {
    const s = this.state;
    if (s.score.p1 >= WIN_SCORE || s.score.p2 >= WIN_SCORE) {
      const lead = Math.abs(s.score.p1 - s.score.p2);
      if ((s.score.p1 >= DEUCE_SCORE || s.score.p2 >= DEUCE_SCORE) && lead < DEUCE_LEAD) {
        // deuce - continue
      } else if (lead >= DEUCE_LEAD) {
        s.winner = s.score.p1 > s.score.p2 ? 'left' : 'right';
        s.screen = 'matchover';
        return;
      }
    }
    this.resetBall();
    s.screen = 'countdown';
    s.countdownTimer = COUNTDOWN_TIME;
  }

  updateAI(dt: number) {
    const s = this.state;
    if (s.mode !== 'solo') return;
    if (s.aiControl) return;
    if (s.screen !== 'playing') return;
    if (s.ball.held) return;

    const b = s.ball;
    const ai = s.ai;
    const rightPaddle = s.paddleRight;

    if (b.vx > 0) {
      ai.delayTimer += dt;
      if (ai.delayTimer >= AI_DELAY) {
        ai.delayTimer = 0;
        ai.predictedY = b.y;
      }
      ai.targetY = ai.predictedY;
    } else {
      ai.targetY = H / 2;
    }

    const diff = ai.targetY - rightPaddle.cy;
    if (Math.abs(diff) > AI_DEADZONE) {
      const desiredVy = diff > 0 ? AI_MAX_SPEED : -AI_MAX_SPEED;
      rightPaddle.targetVy = desiredVy;
    } else {
      rightPaddle.targetVy = 0;
    }
  }

  updatePaddles(dt: number) {
    const s = this.state;

    if (!s.driverControl) {
      if (s.screen === 'playing' || s.screen === 'countdown') {
        s.paddleLeft.targetVy = this.input.getLeftPaddleVy(s.mode);
        if (s.mode === 'versus') {
          s.paddleRight.targetVy = this.input.getRightPaddleVy();
        }
      }
    }

    this.updatePaddlePosition(s.paddleLeft, dt);
    this.updatePaddlePosition(s.paddleRight, dt);
  }

  updatePaddlePosition(p: Paddle, dt: number) {
    p.vy = p.targetVy;
    p.cy += p.vy * dt;
    p.cy = clamp(p.cy, PADDLE_CY_MIN, PADDLE_CY_MAX);
  }

  takeSnapshot(): Snapshot {
    const s = this.state;
    return {
      version: 1,
      screen: s.screen,
      mode: s.mode,
      score: { ...s.score },
      winner: s.winner,
      muted: s.muted,
      paddles: {
        left: { cy: s.paddleLeft.cy, vy: s.paddleLeft.vy },
        right: { cy: s.paddleRight.cy, vy: s.paddleRight.vy },
      },
      ball: {
        x: s.ball.x, y: s.ball.y,
        vx: s.ball.vx, vy: s.ball.vy,
        speed: s.ball.speed, spin: s.ball.spin,
        held: s.ball.held,
      },
      obstacles: s.obstacles.map(o => ({ cx: o.cx, cy: o.cy, theta: o.theta })),
      simTime: s.simTime,
    };
  }
}

export function createCaromAPI(game: Game): CaromAPI {
  return {
    version: 1,

    reset(options?: { seed?: number }) {
      game.reset(options?.seed);
    },

    step(ticks: number) {
      if (!Number.isInteger(ticks) || ticks < 0) {
        throw new Error('step(ticks): ticks must be a non-negative integer');
      }
      game.state.autoStep = false;
      for (let i = 0; i < ticks; i++) {
        game.updatePaddles(FIXED_DT);
        game.updateAI(FIXED_DT);
        game.physicsStep(FIXED_DT);
      }
    },

    setAutoStep(enabled: boolean) {
      game.state.autoStep = enabled;
    },

    snapshot() {
      return game.takeSnapshot();
    },

    startMatch(mode: Mode) {
      game.startMatch(mode);
      game.state.driverControl = true;
      game.state.aiControl = false;
      game.state.obstacleClockFrozen = true;
    },

    serve() {
      if (game.state.screen === 'countdown') {
        game.state.screen = 'playing';
        game.state.countdownTimer = 0;
        game.serveBall();
      } else if (game.state.screen === 'playing') {
        game.serveBall();
      }
    },

    setScore(p1: number, p2: number) {
      game.state.score.p1 = p1;
      game.state.score.p2 = p2;
    },

    setPaddle(side: Side, state: { cy?: number; vy?: number }) {
      const p = side === 'left' ? game.state.paddleLeft : game.state.paddleRight;
      if (state.cy !== undefined) p.cy = clamp(state.cy, PADDLE_CY_MIN, PADDLE_CY_MAX);
      if (state.vy !== undefined) {
        p.vy = state.vy;
        p.targetVy = state.vy;
      }
      game.state.driverControl = true;
    },

    setBall(index: number, state: { x?: number; y?: number; vx?: number; vy?: number; spin?: number }) {
      if (index !== 0) throw new Error('Only one ball in play (index 0)');
      const b = game.state.ball;
      if (state.x !== undefined) b.x = state.x;
      if (state.y !== undefined) b.y = state.y;
      if (state.vx !== undefined) b.vx = state.vx;
      if (state.vy !== undefined) b.vy = state.vy;
      if (state.spin !== undefined) b.spin = clamp(state.spin, -SPIN_MAX, SPIN_MAX);
      b.speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      b.held = false;
      game.state.driverControl = true;
    },

    setAiControl(enabled: boolean) {
      if (game.state.mode !== 'solo') return;
      game.state.aiControl = enabled;
      if (enabled) {
        game.state.driverControl = false;
      }
    },

    setObstacleClock(t: number) {
      game.state.obstacleClock = t;
      game.state.obstacleClockFrozen = true;
      const thetaRad = ((OBS_ROT_SPEED * t) % 360) * DEG2RAD;
      game.state.obstacles[0].cy = OBS_A_BASE.y + OBS_AMP * Math.sin(2 * Math.PI * t / OBS_PERIOD);
      game.state.obstacles[0].cx = OBS_A_BASE.x;
      game.state.obstacles[0].theta = thetaRad;
      game.state.obstacles[1].cy = OBS_B_BASE.y - OBS_AMP * Math.sin(2 * Math.PI * t / OBS_PERIOD);
      game.state.obstacles[1].cx = OBS_B_BASE.x;
      game.state.obstacles[1].theta = thetaRad;
    },

    keyDown(code: string) {
      game.input.syntheticDown(code);
    },

    keyUp(code: string) {
      game.input.syntheticUp(code);
    },

    press(code: string) {
      game.input.syntheticPress(code);
    },
  };
}
