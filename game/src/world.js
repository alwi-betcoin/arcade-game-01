// VOID SALVAGE — the game world: state, spawning, movement, collisions,
// scoring, waves and pickups. Pure logic; rendering lives in render.js.
// Every random choice comes from the world's seeded rng, so a run from
// the same seed plays out the same way.
import { CONFIG, killScore, waveEnemyCount, waveTypePool, enemySpeed } from './config.js';
import { mulberry32, range, int, pick, chance } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    state: 'title', // 'title' | 'playing' | 'gameover'
    time: 0,
    shake: 0,
    score: 0,
    best: 0,
    lives: CONFIG.PLAYER.maxLives,
    wave: 0,
    waveState: 'idle', // 'idle' | 'banner' | 'active' | 'clear'
    waveTimer: 0,
    spawnQueue: [],
    spawnTimer: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    overdriveTimer: 0,
    shield: false,
    kills: 0,
    deathReason: '',
    player: null,
    bullets: [],
    enemyBullets: [],
    enemies: [],
    pickups: [],
    particles: [],
    floats: [],
    stars: [],
    muted: false,
    paused: false,
    stats: { shots: 0, hits: 0 },
  };
  buildStars(world);
  resetPlayer(world);
  return world;
}

function buildStars(world) {
  const { rng } = world;
  world.stars = [];
  CONFIG.STARS.forEach((count, layer) => {
    for (let i = 0; i < count; i++) {
      world.stars.push({
        x: rng() * CONFIG.W,
        y: rng() * CONFIG.H,
        layer,
        size: 0.6 + layer * 0.7 + rng() * 0.8,
        tw: rng() * Math.PI * 2,
      });
    }
  });
}

export function resetPlayer(world) {
  world.player = {
    x: CONFIG.W / 2,
    y: CONFIG.H / 2 + 60,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: CONFIG.PLAYER.radius,
    fireTimer: 0,
    invuln: 0,
    thrust: 0,
    alive: true,
  };
}

export function startGame(world, audio) {
  world.score = 0;
  world.lives = CONFIG.PLAYER.maxLives;
  world.wave = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.overdriveTimer = 0;
  world.shield = false;
  world.kills = 0;
  world.deathReason = '';
  world.bullets = [];
  world.enemyBullets = [];
  world.enemies = [];
  world.pickups = [];
  world.particles = [];
  world.floats = [];
  world.stats = { shots: 0, hits: 0 };
  resetPlayer(world);
  world.state = 'playing';
  beginWave(world, 1, audio);
}

export function beginWave(world, n, audio) {
  world.wave = n;
  world.waveState = 'banner';
  world.waveTimer = CONFIG.WAVE.intermission;
  const count = waveEnemyCount(n);
  const pool = waveTypePool(n);
  world.spawnQueue = [];
  for (let i = 0; i < count; i++) {
    // Early waves lean chaser-heavy; later waves mix freely.
    const type = n <= 1 ? 'chaser' : pick(world.rng, pool);
    world.spawnQueue.push(type);
  }
  world.spawnTimer = 0;
  if (audio) audio.waveStart();
}

function spawnEnemy(world, type) {
  const { rng } = world;
  const spec = CONFIG.ENEMIES[type];
  // Enter from a random edge, away from the player.
  const edge = int(rng, 0, 3);
  let x;
  let y;
  if (edge === 0) { x = range(rng, 40, CONFIG.W - 40); y = -30; }
  else if (edge === 1) { x = range(rng, 40, CONFIG.W - 40); y = CONFIG.H + 30; }
  else if (edge === 2) { x = -30; y = range(rng, 40, CONFIG.H - 40); }
  else { x = CONFIG.W + 30; y = range(rng, 40, CONFIG.H - 40); }
  const enemy = {
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: spec.hp,
    radius: spec.radius,
    speed: enemySpeed(type, world.wave),
    fireTimer: range(rng, 1.2, 2.6),
    wobble: rng() * Math.PI * 2,
    scored: false,
    nearMissed: false,
  };
  world.enemies.push(enemy);
}

function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, life: 1.1, vy: -34 });
}

export function addScore(world, base, x, y, label) {
  const gained = base * world.multiplier;
  world.score += gained;
  if (x !== undefined) addFloat(world, x, y, `+${gained}`, label || '#ffe45e');
  return gained;
}

function registerKill(world, enemy, audio) {
  world.kills += 1;
  world.combo += 1;
  world.comboTimer = CONFIG.COMBO_WINDOW;
  world.multiplier = Math.min(
    CONFIG.COMBO_MAX,
    1 + Math.floor(world.combo / CONFIG.COMBO_STEP),
  );
  // A kill refreshes the combo window and steps the multiplier up every
  // COMBO_STEP chained kills (capped at COMBO_MAX). The score text shows
  // the multiplied value the player actually banked.
  const gained = addScore(world, killScore(enemy.type, 1), enemy.x, enemy.y);
  void gained;
  burst(world, enemy.x, enemy.y, enemy.type === 'mini' ? 8 : 16,
    enemy.type === 'chaser' ? CONFIG.COLORS.chaser
      : enemy.type === 'shooter' ? CONFIG.COLORS.shooter
      : CONFIG.COLORS.splitter);
  if (audio) audio.explosion(enemy.type === 'splitter' || enemy.type === 'shooter');
  // Splitters break into two fast minis.
  if (enemy.type === 'splitter') {
    for (let i = 0; i < 2; i++) {
      world.enemies.push({
        type: 'mini',
        x: enemy.x + (i === 0 ? -14 : 14),
        y: enemy.y,
        vx: 0,
        vy: 0,
        hp: 1,
        radius: CONFIG.ENEMIES.mini.radius,
        speed: enemySpeed('mini', world.wave),
        fireTimer: 99,
        wobble: world.rng() * Math.PI * 2,
        scored: false,
        nearMissed: false,
      });
    }
  }
  // Drops: salvage orbs are the common reward; power-ups are rarer.
  const roll = world.rng();
  if (roll < CONFIG.PICKUPS.dropChance) {
    dropPickup(world, enemy.x, enemy.y, 'orb');
  } else if (roll < CONFIG.PICKUPS.dropChance + CONFIG.PICKUPS.overdriveChance) {
    dropPickup(world, enemy.x, enemy.y, 'overdrive');
  } else if (roll < CONFIG.PICKUPS.dropChance + CONFIG.PICKUPS.overdriveChance + CONFIG.PICKUPS.shieldChance) {
    dropPickup(world, enemy.x, enemy.y, 'shield');
  }
}

function dropPickup(world, x, y, kind) {
  world.pickups.push({
    kind,
    x: Math.max(24, Math.min(CONFIG.W - 24, x)),
    y: Math.max(24, Math.min(CONFIG.H - 24, y)),
    vx: range(world.rng, -30, 30),
    vy: range(world.rng, -30, 30),
    life: CONFIG.PICKUPS.lifeTime,
    pulse: world.rng() * Math.PI * 2,
  });
}

export function burst(world, x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const sp = range(world.rng, 40, 260);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: range(world.rng, 0.3, 0.8),
      maxLife: 0.8,
      size: range(world.rng, 1.5, 4),
      color,
    });
  }
}

function damagePlayer(world, reason, audio) {
  const p = world.player;
  if (p.invuln > 0 || world.state !== 'playing') return;
  if (world.shield) {
    world.shield = false;
    p.invuln = 1.2;
    world.shake = 10;
    burst(world, p.x, p.y, 14, CONFIG.COLORS.shield);
    addFloat(world, p.x, p.y - 24, 'SHIELD DOWN', CONFIG.COLORS.shield);
    if (audio) audio.hit();
    return;
  }
  world.lives -= 1;
  world.combo = 0;
  world.multiplier = 1;
  world.comboTimer = 0;
  world.shake = 16;
  p.invuln = CONFIG.PLAYER.invulnTime;
  burst(world, p.x, p.y, 22, CONFIG.COLORS.player);
  if (audio) audio.hit();
  if (world.lives <= 0) {
    p.alive = false;
    world.state = 'gameover';
    world.deathReason = reason;
    world.best = Math.max(world.best, world.score);
    burst(world, p.x, p.y, 46, CONFIG.COLORS.player);
    if (audio) audio.gameOver();
  }
}

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function update(world, input, dt, audio) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 34);

  // Starfield always drifts, even on the title screen.
  for (const s of world.stars) {
    s.y += (6 + s.layer * 10) * dt;
    s.tw += dt * 2;
    if (s.y > CONFIG.H + 4) {
      s.y = -4;
      s.x = world.rng() * CONFIG.W;
    }
  }

  // Particles and floating score text animate in every state.
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.98;
    pt.vy *= 0.98;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floats) {
    f.y += f.vy * dt;
    f.life -= dt;
  }
  world.floats = world.floats.filter((f) => f.life > 0);

  if (world.state !== 'playing' || world.paused) return;

  const p = world.player;

  // Combo window decays; the chain breaks when it runs out.
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }
  if (world.overdriveTimer > 0) world.overdriveTimer -= dt;
  if (p.invuln > 0) p.invuln -= dt;

  // --- Wave flow -------------------------------------------------------
  if (world.waveState === 'banner') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) world.waveState = 'active';
  } else if (world.waveState === 'active') {
    if (world.spawnQueue.length > 0) {
      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0) {
        world.spawnTimer = CONFIG.WAVE.spawnInterval;
        spawnEnemy(world, world.spawnQueue.shift());
      }
    } else if (world.enemies.length === 0) {
      // Wave cleared: bonus, a short jingle, then the next banner.
      const bonus = CONFIG.WAVE.clearBonus + 50 * world.wave;
      world.score += bonus;
      addFloat(world, CONFIG.W / 2, CONFIG.H / 2 - 40, `WAVE BONUS +${bonus}`, '#7dff9e');
      if (audio) audio.waveClear();
      world.waveState = 'clear';
      world.waveTimer = 1.4;
    }
  } else if (world.waveState === 'clear') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) beginWave(world, world.wave + 1, audio);
  }

  // --- Player movement -------------------------------------------------
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(ax, ay) || 1;
  p.vx += (ax / len) * CONFIG.PLAYER.accel * dt;
  p.vy += (ay / len) * CONFIG.PLAYER.accel * dt;
  const drag = Math.max(0, 1 - CONFIG.PLAYER.drag * dt);
  p.vx *= drag;
  p.vy *= drag;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > CONFIG.PLAYER.maxSpeed) {
    p.vx = (p.vx / speed) * CONFIG.PLAYER.maxSpeed;
    p.vy = (p.vy / speed) * CONFIG.PLAYER.maxSpeed;
  }
  p.x = Math.max(p.radius, Math.min(CONFIG.W - p.radius, p.x + p.vx * dt));
  p.y = Math.max(p.radius, Math.min(CONFIG.H - p.radius, p.y + p.vy * dt));
  p.angle = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);
  p.thrust = Math.min(1, speed / CONFIG.PLAYER.maxSpeed);
  // Engine trail.
  if (speed > 60 && world.rng() < 0.6) {
    world.particles.push({
      x: p.x - Math.cos(p.angle) * 16,
      y: p.y - Math.sin(p.angle) * 16,
      vx: -p.vx * 0.15 + range(world.rng, -12, 12),
      vy: -p.vy * 0.15 + range(world.rng, -12, 12),
      life: 0.35, maxLife: 0.35,
      size: range(world.rng, 1.5, 3),
      color: CONFIG.COLORS.player,
    });
  }

  // --- Player firing ---------------------------------------------------
  p.fireTimer -= dt;
  const interval = world.overdriveTimer > 0
    ? CONFIG.PLAYER.overdriveRate
    : CONFIG.PLAYER.fireInterval;
  if (input.firing && p.fireTimer <= 0 && p.alive) {
    p.fireTimer = interval;
    const spread = world.overdriveTimer > 0 ? 0.09 : 0;
    const a = p.angle + (world.rng() - 0.5) * spread;
    world.bullets.push({
      x: p.x + Math.cos(a) * 20,
      y: p.y + Math.sin(a) * 20,
      vx: Math.cos(a) * CONFIG.PLAYER.bulletSpeed,
      vy: Math.sin(a) * CONFIG.PLAYER.bulletSpeed,
      radius: CONFIG.PLAYER.bulletRadius,
      life: CONFIG.PLAYER.bulletLife,
    });
    world.stats.shots += 1;
    if (audio) audio.shoot();
  }

  // --- Bullets ---------------------------------------------------------
  for (const b of world.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  world.bullets = world.bullets.filter(
    (b) => b.life > 0 && b.x > -20 && b.x < CONFIG.W + 20 && b.y > -20 && b.y < CONFIG.H + 20,
  );

  // --- Enemies ---------------------------------------------------------
  for (const e of world.enemies) {
    e.wobble += dt * 3;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    if (e.type === 'chaser' || e.type === 'mini') {
      // Steer toward the player, with a wobble so paths are not straight.
      const wob = Math.sin(e.wobble) * 0.5;
      const nx = dx / d;
      const ny = dy / d;
      e.vx += ((nx - Math.sin(wob) * ny) * e.speed - e.vx) * Math.min(1, dt * 3);
      e.vy += ((ny + Math.sin(wob) * nx) * e.speed - e.vy) * Math.min(1, dt * 3);
    } else if (e.type === 'shooter') {
      // Hold a ring around the player and fire aimed shots.
      const want = 230;
      const radial = d < want ? -1 : 1;
      e.vx += ((dx / d) * radial * e.speed * 0.6 - e.vx) * Math.min(1, dt * 2);
      e.vy += ((dy / d) * radial * e.speed * 0.6 - e.vy) * Math.min(1, dt * 2);
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && d < 520 && p.alive) {
        e.fireTimer = range(world.rng, 1.6, 2.4);
        world.enemyBullets.push({
          x: e.x, y: e.y,
          vx: (dx / d) * CONFIG.ENEMY_BULLET_SPEED,
          vy: (dy / d) * CONFIG.ENEMY_BULLET_SPEED,
          radius: 5, life: 4, nearMissed: false,
        });
        if (audio) audio.enemyShoot();
      }
    } else if (e.type === 'splitter') {
      // Slow drift toward the player, pulsing sideways.
      const wob = Math.sin(e.wobble) * 0.8;
      e.vx += (((dx / d) - Math.sin(wob) * (dy / d)) * e.speed - e.vx) * Math.min(1, dt * 2);
      e.vy += (((dy / d) + Math.sin(wob) * (dx / d)) * e.speed - e.vy) * Math.min(1, dt * 2);
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.x = Math.max(-40, Math.min(CONFIG.W + 40, e.x));
    e.y = Math.max(-40, Math.min(CONFIG.H + 40, e.y));
  }

  // --- Enemy bullets ---------------------------------------------------
  for (const b of world.enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    // Near miss: a bullet that whips past the hull pays +25.
    if (!b.nearMissed && p.alive) {
      const dd = Math.hypot(b.x - p.x, b.y - p.y);
      if (dd < CONFIG.NEAR_MISS_DIST && dd > p.radius + b.radius) {
        b.nearMissed = true;
        world.score += CONFIG.NEAR_MISS_SCORE;
        addFloat(world, p.x, p.y - 22, `NEAR MISS +${CONFIG.NEAR_MISS_SCORE}`, '#9ecbff');
      }
    }
  }
  world.enemyBullets = world.enemyBullets.filter(
    (b) => b.life > 0 && b.x > -30 && b.x < CONFIG.W + 30 && b.y > -30 && b.y < CONFIG.H + 30,
  );

  // --- Pickups ---------------------------------------------------------
  for (const pk of world.pickups) {
    pk.pulse += dt * 5;
    pk.life -= dt;
    const ddx = p.x - pk.x;
    const ddy = p.y - pk.y;
    const dd = Math.hypot(ddx, ddy) || 1;
    if (dd < CONFIG.PICKUPS.magnetRadius && p.alive) {
      pk.x += (ddx / dd) * 190 * dt;
      pk.y += (ddy / dd) * 190 * dt;
    } else {
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      pk.vx *= 0.98;
      pk.vy *= 0.98;
    }
    if (dd < CONFIG.PICKUPS.collectRadius && p.alive) {
      pk.life = 0;
      if (pk.kind === 'orb') {
        addScore(world, CONFIG.PICKUPS.orbScore, pk.x, pk.y, '#7dff9e');
      } else if (pk.kind === 'overdrive') {
        world.overdriveTimer = CONFIG.PLAYER.overdriveTime;
        addFloat(world, pk.x, pk.y - 10, 'OVERDRIVE!', CONFIG.COLORS.overdrive);
        if (audio) audio.overdrive();
      } else if (pk.kind === 'shield') {
        world.shield = true;
        addFloat(world, pk.x, pk.y - 10, 'SHIELD UP', CONFIG.COLORS.shield);
        if (audio) audio.pickup();
      }
      if (pk.kind === 'orb' && audio) audio.pickup();
    }
  }
  world.pickups = world.pickups.filter((pk) => pk.life > 0);

  // --- Collisions: player bullets vs enemies ---------------------------
  for (const b of world.bullets) {
    for (const e of world.enemies) {
      if (e.hp <= 0) continue;
      const rr = b.radius + e.radius;
      if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
        b.life = 0;
        e.hp -= 1;
        world.stats.hits += 1;
        burst(world, b.x, b.y, 4, '#ffe45e');
        if (e.hp <= 0) registerKill(world, e, audio);
        break;
      }
    }
  }
  world.enemies = world.enemies.filter((e) => e.hp > 0);

  // --- Collisions: enemies vs player -----------------------------------
  if (p.alive && p.invuln <= 0) {
    for (const e of world.enemies) {
      const rr = p.radius + e.radius - 4;
      if (dist2(p.x, p.y, e.x, e.y) < rr * rr) {
        const label = CONFIG.ENEMIES[e.type]?.label ?? 'drone';
        e.hp = 0;
        burst(world, e.x, e.y, 12, '#ff5d7a');
        damagePlayer(world, `HULL BREACH — rammed by a ${label}`, audio);
        break;
      }
    }
    world.enemies = world.enemies.filter((e) => e.hp > 0);
  }

  // --- Collisions: enemy bullets vs player -----------------------------
  if (p.alive && p.invuln <= 0) {
    for (const b of world.enemyBullets) {
      const rr = p.radius + b.radius - 2;
      if (dist2(p.x, p.y, b.x, b.y) < rr * rr) {
        b.life = 0;
        damagePlayer(world, 'HULL BREACH — hit by Spitter plasma', audio);
        break;
      }
    }
    world.enemyBullets = world.enemyBullets.filter((b) => b.life > 0);
  }
}
