import { GameState, Screen, Mode } from './types';
import {
  W, H, PADDLE_W, PADDLE_H, PADDLE_LEFT_X, PADDLE_RIGHT_X,
  BALL_R, OBS_HW, OBS_HH, COLORS, FONT_MONO, TRAIL_DURATION, FIXED_DT,
} from './constants';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  resize() {
    const canvas = this.canvas;
    const dpr = window.devicePixelRatio || 1;
    const aspect = W / H;
    let w = window.innerWidth;
    let h = window.innerHeight;
    if (w / h > aspect) {
      w = h * aspect;
    } else {
      h = w / aspect;
    }
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(state: GameState, debugOverlay: boolean) {
    const ctx = this.ctx;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, W, H);

    switch (state.screen) {
      case 'title':
        this.drawTitle(state);
        break;
      case 'howto':
        this.drawHowTo();
        break;
      case 'countdown':
      case 'playing':
      case 'paused':
        this.drawGameplay(state);
        if (state.screen === 'countdown') {
          this.drawCountdown(state);
        }
        if (state.screen === 'paused') {
          this.drawPauseMenu(state);
        }
        break;
      case 'matchover':
        this.drawGameplay(state);
        this.drawMatchOver(state);
        break;
    }

    if (debugOverlay) {
      this.drawDebugOverlay(state);
    }
  }

  private drawNeonText(text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center') {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = `bold ${size}px ${FONT_MONO}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.shadowColor = color;
    ctx.shadowBlur = 20;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.shadowBlur = 40;
    ctx.globalAlpha = 0.3;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  private drawText(text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center') {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = `${size}px ${FONT_MONO}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  private drawTitle(state: GameState) {
    const ctx = this.ctx;
    this.drawNet();
    this.drawObstacles(state, 0.2);
    this.drawPaddleDim(PADDLE_LEFT_X, H / 2, COLORS.p1);
    this.drawPaddleDim(PADDLE_RIGHT_X, H / 2, COLORS.p2);

    this.drawNeonText('CAROM', W / 2, 160, 100, COLORS.textPrimary);
    this.drawNeonText('NEON PADDLE DUEL', W / 2, 270, 22, COLORS.textSecondary);

    const menuItems = ['SOLO', 'VERSUS', 'HOW TO PLAY'];
    const menuY = 380;
    const spacing = 55;
    for (let i = 0; i < menuItems.length; i++) {
      const y = menuY + i * spacing;
      if (i === state.menuIndex) {
        ctx.save();
        ctx.fillStyle = COLORS.p1;
        ctx.shadowColor = COLORS.p1;
        ctx.shadowBlur = 15;
        ctx.font = `bold 32px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`> ${menuItems[i]} <`, W / 2, y);
        ctx.restore();
      } else {
        this.drawText(menuItems[i], W / 2, y, 30, COLORS.textSecondary);
      }
    }

    this.drawText('Up/Down to navigate  •  Enter to select', W / 2, H - 50, 14, COLORS.textSecondary);
  }

  private drawHowTo() {
    const ctx = this.ctx;
    const cx = W / 2;

    this.drawNeonText('HOW TO PLAY', cx, 50, 44, COLORS.textPrimary);

    let y = 130;
    const lineH = 36;

    this.drawText('CONTROLS', cx, y, 28, COLORS.p1);
    y += lineH + 10;
    this.drawText('Player 1 (Left):  W / S  or  Up / Down', cx, y, 18, COLORS.textPrimary);
    y += lineH;
    this.drawText('Player 2 (Right):  Up / Down  (Versus only)', cx, y, 18, COLORS.textPrimary);
    y += lineH;
    this.drawText('Pause:  Esc  or  P       Mute:  M', cx, y, 18, COLORS.textPrimary);
    y += lineH + 20;

    this.drawText('SPIN', cx, y, 28, COLORS.p1);
    y += lineH + 10;
    this.drawText('Swipe your paddle at the moment of contact', cx, y, 18, COLORS.textPrimary);
    y += lineH;
    this.drawText('to curve the ball. Moving down curves one way,', cx, y, 18, COLORS.textPrimary);
    y += lineH;
    this.drawText('moving up curves the other. Use spin to bend', cx, y, 18, COLORS.textPrimary);
    y += lineH;
    this.drawText('shots around the obstacles!', cx, y, 18, COLORS.textPrimary);
    y += lineH + 20;

    this.drawText('OBSTACLES', cx, y, 28, COLORS.p1);
    y += lineH + 10;
    this.drawText('Two obstacles in the middle sway and spin.', cx, y, 18, COLORS.textPrimary);
    y += lineH;
    this.drawText('The ball bounces off their angled faces,', cx, y, 18, COLORS.textPrimary);
    y += lineH;
    this.drawText('creating bank-shot opportunities.', cx, y, 18, COLORS.textPrimary);
    y += lineH + 20;

    this.drawText('SCORING', cx, y, 28, COLORS.p1);
    y += lineH + 10;
    this.drawText('First to 11 wins. Must lead by 2.', cx, y, 18, COLORS.textPrimary);
    y += lineH;

    this.drawText('Press Enter or Esc to return', cx, H - 50, 16, COLORS.textSecondary);
  }

  private drawNet() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setLineDash([12, 12]);
    ctx.strokeStyle = COLORS.net;
    ctx.lineWidth = 3;
    ctx.shadowColor = COLORS.net;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.restore();
  }

  private drawPaddle(cx: number, cy: number, color: string) {
    const ctx = this.ctx;
    const x = cx - PADDLE_W / 2;
    const y = cy - PADDLE_H / 2;
    const r = PADDLE_W / 2;

    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, PADDLE_W, PADDLE_H, r);
    ctx.fill();
    ctx.restore();
  }

  private drawPaddleDim(cx: number, cy: number, color: string) {
    const ctx = this.ctx;
    const x = cx - PADDLE_W / 2;
    const y = cy - PADDLE_H / 2;
    const r = PADDLE_W / 2;

    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, PADDLE_W, PADDLE_H, r);
    ctx.fill();
    ctx.restore();
  }

  private drawBall(state: GameState) {
    const ctx = this.ctx;
    const b = state.ball;

    this.drawBallTrail(state);

    ctx.save();
    ctx.shadowColor = COLORS.ball;
    ctx.shadowBlur = 25;
    ctx.fillStyle = COLORS.ball;
    ctx.beginPath();
    ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawBallTrail(state: GameState) {
    const ctx = this.ctx;
    const trail = state.ballTrail;
    if (trail.length < 2) return;

    const b = state.ball;
    const trailLen = trail.length;

    ctx.save();
    for (let i = 1; i < trailLen; i++) {
      const t = i / trailLen;
      const alpha = t * 0.5;
      const radius = BALL_R * t * 0.7;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = COLORS.ball;
      ctx.beginPath();
      ctx.arc(trail[i].x, trail[i].y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawObstacle(obs: { cx: number; cy: number; theta: number }, opacity: number = 1) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(obs.cx, obs.cy);
    ctx.rotate(obs.theta);
    ctx.shadowColor = COLORS.obstacle;
    ctx.shadowBlur = 18;
    ctx.fillStyle = COLORS.obstacle;
    ctx.beginPath();
    ctx.roundRect(-OBS_HW, -OBS_HH, OBS_HW * 2, OBS_HH * 2, 6);
    ctx.fill();
    ctx.restore();
  }

  private drawObstacles(state: GameState, opacity: number = 1) {
    for (const obs of state.obstacles) {
      this.drawObstacle(obs, opacity);
    }
  }

  private drawGameplay(state: GameState) {
    this.drawNet();
    this.drawObstacles(state);
    this.drawPaddle(state.paddleLeft.cx, state.paddleLeft.cy, COLORS.p1);
    this.drawPaddle(state.paddleRight.cx, state.paddleRight.cy, COLORS.p2);

    if (!state.ball.held || state.screen !== 'countdown') {
      this.drawBall(state);
    }

    this.drawScores(state);
    this.drawModeLabel(state.mode);
  }

  private drawScores(state: GameState) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = `bold 76px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = COLORS.p1;
    ctx.shadowColor = COLORS.p1;
    ctx.shadowBlur = 15;
    ctx.fillText(String(state.score.p1), 520, 40);
    ctx.fillStyle = COLORS.p2;
    ctx.shadowColor = COLORS.p2;
    ctx.fillText(String(state.score.p2), 760, 40);
    ctx.restore();
  }

  private drawModeLabel(mode: Mode) {
    this.drawText(mode.toUpperCase(), 20, 10, 16, COLORS.textSecondary, 'left');
  }

  private drawCountdown(state: GameState) {
    const ctx = this.ctx;
    const seconds = Math.ceil(state.countdownTimer);
    const text = seconds > 0 ? String(seconds) : '';

    if (text) {
      ctx.save();
      ctx.font = `bold 120px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.textPrimary;
      ctx.shadowColor = COLORS.textPrimary;
      ctx.shadowBlur = 40;
      ctx.globalAlpha = Math.min(1, state.countdownTimer * 2);
      ctx.fillText(text, W / 2, H / 2);
      ctx.restore();
    }
  }

  private drawPauseMenu(state: GameState) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(11, 14, 20, 0.7)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    this.drawNeonText('PAUSED', W / 2, 240, 60, COLORS.textPrimary);

    const items = ['RESUME', 'RESTART', 'QUIT TO MENU'];
    const menuY = 360;
    const spacing = 55;
    for (let i = 0; i < items.length; i++) {
      const y = menuY + i * spacing;
      if (i === state.pauseMenuIndex) {
        ctx.save();
        ctx.fillStyle = COLORS.p1;
        ctx.shadowColor = COLORS.p1;
        ctx.shadowBlur = 15;
        ctx.font = `bold 28px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`> ${items[i]} <`, W / 2, y);
        ctx.restore();
      } else {
        this.drawText(items[i], W / 2, y, 26, COLORS.textSecondary);
      }
    }
  }

  private drawMatchOver(state: GameState) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(11, 14, 20, 0.75)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    const winnerColor = state.winner === 'left' ? COLORS.p1 : COLORS.p2;
    const winnerLabel = state.winner === 'left' ? 'PLAYER 1' : 'PLAYER 2';
    this.drawNeonText('GAME OVER', W / 2, 180, 60, COLORS.textPrimary);
    this.drawNeonText(`${winnerLabel} WINS`, W / 2, 260, 36, winnerColor);
    this.drawNeonText(`${state.score.p1}  —  ${state.score.p2}`, W / 2, 320, 48, COLORS.textPrimary);

    const items = ['PLAY AGAIN', 'MENU'];
    const menuY = 420;
    const spacing = 55;
    for (let i = 0; i < items.length; i++) {
      const y = menuY + i * spacing;
      if (i === state.matchOverMenuIndex) {
        ctx.save();
        ctx.fillStyle = COLORS.p1;
        ctx.shadowColor = COLORS.p1;
        ctx.shadowBlur = 15;
        ctx.font = `bold 28px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`> ${items[i]} <`, W / 2, y);
        ctx.restore();
      } else {
        this.drawText(items[i], W / 2, y, 26, COLORS.textSecondary);
      }
    }
  }

  private drawDebugOverlay(state: GameState) {
    const ctx = this.ctx;
    const lines = [
      `screen: ${state.screen}`,
      `mode: ${state.mode}`,
      `score: ${state.score.p1} - ${state.score.p2}`,
      `ball: (${state.ball.x.toFixed(1)}, ${state.ball.y.toFixed(1)})`,
      `ball vel: (${state.ball.vx.toFixed(1)}, ${state.ball.vy.toFixed(1)})`,
      `ball speed: ${state.ball.speed.toFixed(1)}`,
      `ball spin: ${state.ball.spin.toFixed(1)}`,
      `ball held: ${state.ball.held}`,
      `paddle L: cy=${state.paddleLeft.cy.toFixed(1)} vy=${state.paddleLeft.vy.toFixed(1)}`,
      `paddle R: cy=${state.paddleRight.cy.toFixed(1)} vy=${state.paddleRight.vy.toFixed(1)}`,
      `obstacle[0]: (${state.obstacles[0].cx.toFixed(1)}, ${state.obstacles[0].cy.toFixed(1)}) θ=${(state.obstacles[0].theta * 180 / Math.PI).toFixed(1)}°`,
      `obstacle[1]: (${state.obstacles[1].cx.toFixed(1)}, ${state.obstacles[1].cy.toFixed(1)}) θ=${(state.obstacles[1].theta * 180 / Math.PI).toFixed(1)}°`,
      `simTime: ${state.simTime.toFixed(3)}`,
      `obstacleClock: ${state.obstacleClock.toFixed(3)}`,
    ];

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(5, 5, 340, lines.length * 20 + 10);
    ctx.font = `14px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (let i = 0; i < lines.length; i++) {
      ctx.fillStyle = COLORS.textPrimary;
      ctx.fillText(lines[i], 12, 12 + i * 20);
    }
    ctx.restore();
  }
}
