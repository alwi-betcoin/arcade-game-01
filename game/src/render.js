// VOID SALVAGE — everything drawn on the canvas.
// The HUD is painted on the canvas itself (not DOM) so it is visible in
// screenshots exactly as the player sees it: score across the top centre,
// lives top-right, wave top-left, combo and overdrive under the score.
import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, CONFIG.H);
  g.addColorStop(0, CONFIG.COLORS.bg);
  g.addColorStop(1, CONFIG.COLORS.bgFar);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.W, CONFIG.H);

  // Faint grid, for a derelict-sector feel.
  ctx.strokeStyle = CONFIG.COLORS.grid;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= CONFIG.W; x += 60) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CONFIG.H);
  }
  for (let y = 0; y <= CONFIG.H; y += 60) {
    ctx.moveTo(0, y);
    ctx.lineTo(CONFIG.W, y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Parallax starfield with a slow twinkle.
  for (const s of world.stars) {
    const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(s.tw));
    ctx.globalAlpha = a * (0.5 + s.layer * 0.25);
    ctx.fillStyle = s.layer === 2 ? '#cfe6ff' : '#8fa8d8';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, x, y, angle, scale, color, core, flame) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  // Hull: a swept dart.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Cockpit.
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(5, 0, 4.5, 0, TAU);
  ctx.fill();
  // Engine flame: flicker from the ship's own thrust, not Math.random,
  // so a frozen screenshot frame is the same on every capture.
  if (flame > 0.05) {
    const f = 10 + flame * 10 + Math.sin((x + y) * 0.35) * 2;
    ctx.fillStyle = '#ffb35e';
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - f, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.type === 'chaser') {
    ctx.rotate(Math.atan2(e.vy, e.vx));
    ctx.shadowColor = CONFIG.COLORS.chaser;
    ctx.shadowBlur = 12;
    ctx.fillStyle = CONFIG.COLORS.chaser;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd7de';
    ctx.beginPath();
    ctx.arc(4, 0, 3.5, 0, TAU);
    ctx.fill();
  } else if (e.type === 'shooter') {
    ctx.shadowColor = CONFIG.COLORS.shooter;
    ctx.shadowBlur = 12;
    ctx.fillStyle = CONFIG.COLORS.shooter;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + e.wobble * 0.3;
      const px = Math.cos(a) * 16;
      const py = Math.sin(a) * 16;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#efe2ff';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = CONFIG.COLORS.shooter;
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, TAU);
    ctx.fill();
  } else if (e.type === 'splitter') {
    ctx.rotate(e.wobble * 0.4);
    ctx.shadowColor = CONFIG.COLORS.splitter;
    ctx.shadowBlur = 12;
    ctx.fillStyle = CONFIG.COLORS.splitter;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffd9a8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#7a3c00';
    ctx.beginPath();
    ctx.arc(-5, -3, 3, 0, TAU);
    ctx.arc(6, 4, 3, 0, TAU);
    ctx.fill();
  } else {
    // mini shard
    ctx.rotate(e.wobble);
    ctx.shadowColor = CONFIG.COLORS.mini;
    ctx.shadowBlur = 8;
    ctx.fillStyle = CONFIG.COLORS.mini;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // Hit points: a second ring shows a damaged shooter/splitter.
  if (e.hp >= 2 && (e.type === 'shooter' || e.type === 'splitter')) {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 4, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPickup(ctx, pk) {
  const pulse = 1 + 0.18 * Math.sin(pk.pulse);
  ctx.save();
  ctx.translate(pk.x, pk.y);
  ctx.scale(pulse, pulse);
  if (pk.kind === 'orb') {
    ctx.shadowColor = CONFIG.COLORS.orb;
    ctx.shadowBlur = 14;
    ctx.fillStyle = CONFIG.COLORS.orb;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eafff0';
    ctx.beginPath();
    ctx.arc(-2, -2, 3, 0, TAU);
    ctx.fill();
  } else if (pk.kind === 'overdrive') {
    ctx.shadowColor = CONFIG.COLORS.overdrive;
    ctx.shadowBlur = 14;
    ctx.fillStyle = CONFIG.COLORS.overdrive;
    ctx.beginPath();
    ctx.moveTo(2, -11);
    ctx.lineTo(-6, 2);
    ctx.lineTo(0, 2);
    ctx.lineTo(-2, 11);
    ctx.lineTo(7, -3);
    ctx.lineTo(1, -3);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    // shield: a ring with a core
    ctx.shadowColor = CONFIG.COLORS.shield;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = CONFIG.COLORS.shield;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#dbeeff';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  // A pickup about to expire blinks.
  if (pk.life < 2.5) ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(pk.life * 6));
  ctx.restore();
}

export function drawHUD(ctx, world) {
  const C = CONFIG.COLORS;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Score, big, top centre.
  ctx.fillStyle = C.text;
  ctx.font = '700 34px "Courier New", monospace';
  ctx.shadowColor = '#37f6ff';
  ctx.shadowBlur = 10;
  ctx.fillText(`SCORE ${world.score.toLocaleString('en-US')}`, CONFIG.W / 2, 40);
  ctx.shadowBlur = 0;

  // Wave, top-left.
  ctx.textAlign = 'left';
  ctx.font = '700 22px "Courier New", monospace';
  ctx.fillStyle = C.player;
  ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, 18, 34);

  // Lives as hearts, top-right.
  ctx.textAlign = 'right';
  ctx.font = '700 20px "Courier New", monospace';
  ctx.fillStyle = C.danger;
  let hearts = '';
  for (let i = 0; i < CONFIG.PLAYER.maxLives; i++) {
    hearts += i < world.lives ? '♥' : '♡';
  }
  ctx.fillText(hearts, CONFIG.W - 18, 32);
  ctx.font = '400 13px "Courier New", monospace';
  ctx.fillStyle = C.dim;
  ctx.fillText('LIVES', CONFIG.W - 18, 52);

  // Combo meter + overdrive timer, under the score.
  ctx.textAlign = 'center';
  if (world.multiplier > 1) {
    ctx.font = '700 20px "Courier New", monospace';
    ctx.fillStyle = '#ffe45e';
    ctx.fillText(`COMBO x${world.multiplier}`, CONFIG.W / 2, 66);
    const frac = Math.max(0, world.comboTimer / CONFIG.COMBO_WINDOW);
    ctx.fillStyle = '#3a2f10';
    rr(ctx, CONFIG.W / 2 - 60, 74, 120, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#ffe45e';
    rr(ctx, CONFIG.W / 2 - 60, 74, 120 * frac, 7, 3);
    ctx.fill();
  }
  if (world.overdriveTimer > 0) {
    ctx.font = '700 16px "Courier New", monospace';
    ctx.fillStyle = C.overdrive;
    ctx.fillText(`OVERDRIVE ${Math.ceil(world.overdriveTimer)}s`, CONFIG.W / 2, 96);
  }
  if (world.shield) {
    ctx.font = '700 16px "Courier New", monospace';
    ctx.fillStyle = C.shield;
    ctx.fillText('SHIELD READY', CONFIG.W / 2, world.overdriveTimer > 0 ? 116 : 96);
  }
  if (world.muted) {
    ctx.textAlign = 'left';
    ctx.font = '400 13px "Courier New", monospace';
    ctx.fillStyle = C.dim;
    ctx.fillText('MUTED (M)', 18, CONFIG.H - 14);
  }
}

function centerText(ctx, text, y, font, color, blur = 0) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if (blur > 0) {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
  }
  ctx.fillText(text, CONFIG.W / 2, y);
  ctx.shadowBlur = 0;
}

export function drawTitle(ctx, world) {
  // A drifting hero ship under the title, flame swaying gently.
  const heroFlame = 0.7 + 0.1 * Math.sin(world.time * 2.2);
  drawShip(ctx, CONFIG.W / 2, 330, -Math.PI / 2 + Math.sin(world.time * 0.6) * 0.12, 1.6, CONFIG.COLORS.player, CONFIG.COLORS.playerCore, heroFlame);
  centerText(ctx, 'VOID SALVAGE', 150, '700 64px "Courier New", monospace', CONFIG.COLORS.player, 22);
  centerText(ctx, 'SALVAGE THE DERELICT  ·  SURVIVE THE SWARM', 186, '400 17px "Courier New", monospace', CONFIG.COLORS.dim);
  centerText(ctx, 'CLICK  or  PRESS ENTER TO START', 420, '700 22px "Courier New", monospace', '#ffe45e', 8);
  centerText(ctx, 'WASD / ARROWS — fly      MOUSE — aim      CLICK / SPACE — fire', 452, '400 16px "Courier New", monospace', CONFIG.COLORS.text);
  centerText(ctx, 'M — mute      P — pause      R — restart after game over', 476, '400 15px "Courier New", monospace', CONFIG.COLORS.dim);
  if (world.best > 0) {
    centerText(ctx, `BEST SCORE  ${world.best.toLocaleString('en-US')}`, 512, '700 18px "Courier New", monospace', CONFIG.COLORS.orb);
  } else {
    centerText(ctx, 'CHAIN KILLS FOR COMBO x8  ·  GRAB SALVAGE ORBS  ·  DODGE THE SWARM', 512, '400 15px "Courier New", monospace', CONFIG.COLORS.dim);
  }
}

export function drawWaveBanner(ctx, world) {
  if (world.waveState === 'banner') {
    const a = Math.min(1, (CONFIG.WAVE.intermission - world.waveTimer) * 3);
    ctx.globalAlpha = a;
    centerText(ctx, `WAVE ${world.wave}`, 220, '700 56px "Courier New", monospace', '#ffe45e', 18);
    const pool = world.wave >= 3 ? 'STINGERS · MITES · SPITTERS INBOUND'
      : world.wave >= 2 ? 'STINGERS · MITES INBOUND' : 'STINGERS INBOUND';
    centerText(ctx, pool, 258, '400 17px "Courier New", monospace', CONFIG.COLORS.text);
    ctx.globalAlpha = 1;
  } else if (world.waveState === 'clear') {
    centerText(ctx, 'WAVE CLEAR', 220, '700 44px "Courier New", monospace', CONFIG.COLORS.orb, 14);
  }
}

export function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5, 7, 15, 0.72)';
  ctx.fillRect(0, 0, CONFIG.W, CONFIG.H);
  centerText(ctx, 'GAME OVER', 168, '700 62px "Courier New", monospace', CONFIG.COLORS.danger, 24);
  centerText(ctx, 'FINAL SCORE', 232, '400 18px "Courier New", monospace', CONFIG.COLORS.dim);
  centerText(ctx, world.score.toLocaleString('en-US'), 292, '700 58px "Courier New", monospace', '#ffe45e', 16);
  centerText(ctx, `REACHED WAVE ${Math.max(1, world.wave)}  ·  ${world.kills} KILLS`, 332, '400 18px "Courier New", monospace', CONFIG.COLORS.text);
  if (world.best > 0 && world.score >= world.best) {
    centerText(ctx, 'NEW BEST SCORE!', 362, '700 20px "Courier New", monospace', CONFIG.COLORS.orb, 10);
  }
  if (world.deathReason) {
    centerText(ctx, world.deathReason, 408, '400 17px "Courier New", monospace', CONFIG.COLORS.danger);
  }
  centerText(ctx, 'PRESS R TO RESTART', 470, '700 22px "Courier New", monospace', '#ffe45e', 8);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 7, 15, 0.6)';
  ctx.fillRect(0, 0, CONFIG.W, CONFIG.H);
  centerText(ctx, 'PAUSED', 260, '700 48px "Courier New", monospace', CONFIG.COLORS.text, 12);
  centerText(ctx, 'PRESS P TO RESUME', 300, '400 17px "Courier New", monospace', CONFIG.COLORS.dim);
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, world);

  for (const pk of world.pickups) drawPickup(ctx, pk);

  for (const e of world.enemies) drawEnemy(ctx, e);

  // Player bullets.
  ctx.fillStyle = CONFIG.COLORS.bullet;
  ctx.shadowColor = CONFIG.COLORS.bullet;
  ctx.shadowBlur = 8;
  for (const b of world.bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, TAU);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Enemy bullets.
  ctx.fillStyle = CONFIG.COLORS.enemyBullet;
  ctx.shadowColor = CONFIG.COLORS.enemyBullet;
  ctx.shadowBlur = 10;
  for (const b of world.enemyBullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffd7de';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = CONFIG.COLORS.enemyBullet;
  }
  ctx.shadowBlur = 0;

  // The player: blink while invulnerable after a hit.
  const p = world.player;
  if (p.alive && world.state !== 'gameover') {
    const blink = p.invuln > 0 && Math.floor(world.time * 14) % 2 === 0;
    if (!blink) {
      // Flame length follows the ship's speed, with a slow deterministic wobble.
      const flame = p.thrust * (0.9 + 0.1 * Math.sin(world.time * 9));
      drawShip(ctx, p.x, p.y, p.angle, 1, CONFIG.COLORS.player, CONFIG.COLORS.playerCore, flame);
      if (world.shield) {
        ctx.strokeStyle = 'rgba(94, 168, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 24, 0, TAU);
        ctx.stroke();
      }
    }
  }

  // Particles.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating score text.
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = '700 15px "Courier New", monospace';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore();

  // HUD and overlays are drawn unshaken, on top.
  if (world.state === 'playing') {
    drawHUD(ctx, world);
    drawWaveBanner(ctx, world);
    if (world.paused) drawPaused(ctx);
  } else if (world.state === 'title') {
    drawTitle(ctx, world);
  } else if (world.state === 'gameover') {
    drawHUD(ctx, world);
    drawGameOver(ctx, world);
  }
}
