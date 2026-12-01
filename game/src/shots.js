// VOID SALVAGE — scripted screenshot states.
// ?shot=start|play|wave|end&seed=1 renders ONE fixed, deterministic scene
// so screenshots are reproducible. These states are display-only: normal
// play (no ?shot=) never touches this module's builders.
import { CONFIG } from './config.js';
import { createWorld } from './world.js';

// A small shared helper: park an enemy at an exact spot, fully formed.
function placeEnemy(world, type, x, y, wobble) {
  const spec = CONFIG.ENEMIES[type];
  world.enemies.push({
    type, x, y, vx: 0, vy: 0,
    hp: spec.hp,
    radius: spec.radius,
    speed: spec.speed,
    fireTimer: 2,
    wobble: wobble ?? 0,
    scored: false,
    nearMissed: false,
  });
}

function placeBullet(world, x, y, angle) {
  world.bullets.push({
    x, y,
    vx: Math.cos(angle) * CONFIG.PLAYER.bulletSpeed,
    vy: Math.sin(angle) * CONFIG.PLAYER.bulletSpeed,
    radius: CONFIG.PLAYER.bulletRadius,
    life: 1.1,
  });
}

function placeOrb(world, kind, x, y) {
  world.pickups.push({ kind, x, y, vx: 0, vy: 0, life: 9, pulse: 0.7 });
}

// Title screen: the game name, controls and best score.
export function makeTitleWorld(seed) {
  const world = createWorld(seed);
  world.state = 'title';
  world.best = 8450;
  return world;
}

// Mid-action on wave 3: the ship firing, a mixed swarm, orbs on the
// field, combo x4, score on the board. Built from the seed so the exact
// layout is the same on every capture.
export function makePlayWorld(seed) {
  const world = createWorld(seed);
  world.state = 'playing';
  world.wave = 3;
  world.waveState = 'active';
  world.score = 2450;
  world.lives = 3;
  world.combo = 9;
  world.multiplier = 4;
  world.comboTimer = 1.9;
  world.kills = 31;
  world.player.x = 430;
  world.player.y = 320;
  world.player.angle = -0.5;
  world.player.thrust = 0.8;

  placeEnemy(world, 'chaser', 640, 170, 0.4);
  placeEnemy(world, 'chaser', 700, 330, 1.2);
  placeEnemy(world, 'shooter', 760, 130, 2.0);
  placeEnemy(world, 'splitter', 560, 110, 0.9);
  placeEnemy(world, 'mini', 610, 250, 1.7);
  placeEnemy(world, 'chaser', 250, 140, 2.6);
  placeEnemy(world, 'splitter', 330, 420, 0.2);
  world.enemyBullets.push({
    x: 600, y: 210, vx: -140, vy: 90, radius: 5, life: 4, nearMissed: false,
  });
  placeBullet(world, 470, 300, -0.5);
  placeBullet(world, 500, 288, -0.42);
  placeBullet(world, 530, 276, -0.55);
  placeOrb(world, 'orb', 520, 380);
  placeOrb(world, 'orb', 300, 250);
  placeOrb(world, 'overdrive', 700, 430);

  // A fresh explosion burst near the top-right kill.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    world.particles.push({
      x: 660, y: 200,
      vx: Math.cos(a) * (60 + i * 9),
      vy: Math.sin(a) * (60 + i * 9),
      life: 0.55, maxLife: 0.8,
      size: 2.5, color: '#ff5d7a',
    });
  }
  world.floats.push({ x: 660, y: 180, text: '+200', color: '#ffe45e', life: 0.9, vy: -34 });
  return world;
}

// Wave banner: "WAVE 4" over an incoming formation.
export function makeWaveWorld(seed) {
  const world = createWorld(seed);
  world.state = 'playing';
  world.wave = 4;
  world.waveState = 'banner';
  world.waveTimer = 1.8;
  world.score = 3750;
  world.lives = 2;
  world.combo = 0;
  world.multiplier = 1;
  world.kills = 46;
  world.player.x = 480;
  world.player.y = 400;
  world.player.angle = -Math.PI / 2;
  world.player.thrust = 0.4;
  // A neat incoming formation across the top of the arena.
  const spots = [
    ['chaser', 200, 90], ['chaser', 320, 70], ['splitter', 440, 90],
    ['shooter', 560, 70], ['chaser', 680, 90], ['mini', 780, 70],
    ['splitter', 120, 130], ['chaser', 840, 130],
  ];
  spots.forEach(([type, x, y], i) => placeEnemy(world, type, x, y, i * 0.8));
  return world;
}

// Game over: final score 12,450 on wave 6, with the death reason shown.
export function makeEndWorld(seed) {
  const world = createWorld(seed);
  world.state = 'gameover';
  world.wave = 6;
  world.score = 12450;
  world.best = 12450;
  world.lives = 0;
  world.kills = 87;
  world.deathReason = 'HULL BREACH — rammed by a Stinger drone';
  world.player.alive = false;
  world.player.x = 480;
  world.player.y = 300;
  // The wreck's last explosion, frozen mid-bloom.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    world.particles.push({
      x: 480, y: 300,
      vx: Math.cos(a) * (40 + i * 8),
      vy: Math.sin(a) * (40 + i * 8),
      life: 0.6, maxLife: 0.8,
      size: 3, color: i % 2 ? '#37f6ff' : '#ffe45e',
    });
  }
  placeEnemy(world, 'chaser', 640, 220, 0.5);
  placeEnemy(world, 'shooter', 300, 180, 1.4);
  placeEnemy(world, 'mini', 700, 380, 2.2);
  return world;
}

export function makeShotWorld(mode, seed) {
  if (mode === 'play') return makePlayWorld(seed);
  if (mode === 'wave') return makeWaveWorld(seed);
  if (mode === 'end') return makeEndWorld(seed);
  return makeTitleWorld(seed);
}
