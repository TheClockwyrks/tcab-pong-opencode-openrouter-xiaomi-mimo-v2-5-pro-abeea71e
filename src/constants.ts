export const W = 1280;
export const H = 720;

export const PADDLE_W = 16;
export const PADDLE_H = 110;
export const PADDLE_SPEED = 720;

export const PADDLE_LEFT_X = 48;
export const PADDLE_RIGHT_X = 1216;
export const PADDLE_CY_MIN = 55;
export const PADDLE_CY_MAX = 665;

export const BALL_R = 11;
export const SERVE_SPEED = 520;
export const SPEED_MULT = 1.04;
export const SPEED_CAP = 980;

export const OBS_W = 20;
export const OBS_H = 140;
export const OBS_HW = 10;
export const OBS_HH = 70;
export const OBS_A_BASE = { x: 490, y: 220 };
export const OBS_B_BASE = { x: 790, y: 500 };
export const OBS_AMP = 80;
export const OBS_PERIOD = 3.6;
export const OBS_ROT_SPEED = 60;

export const AI_MAX_SPEED = 560;
export const AI_DEADZONE = 10;
export const AI_DELAY = 0.12;

export const WIN_SCORE = 11;
export const DEUCE_SCORE = 10;
export const DEUCE_LEAD = 2;

export const COUNTDOWN_TIME = 1.0;
export const SERVE_ANGLE_MAX = 30;

export const FIXED_DT = 1 / 120;
export const FIXED_HZ = 120;

export const SPIN_DECAY_HALF_LIFE = 0.8;
export const SPIN_MAX = 900;
export const SPIN_FACTOR = 0.85;

export const TRAIL_DURATION = 0.15;

export const COLORS = {
  bg: '#0b0e14',
  p1: '#3ae7c4',
  p2: '#ff5c8a',
  ball: '#f2f5f7',
  obstacle: '#ffb454',
  net: '#243044',
  textPrimary: '#e6edf3',
  textSecondary: '#8a94a6',
} as const;

export const FONT_MONO = '"Courier New", Courier, monospace';
