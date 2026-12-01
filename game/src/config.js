// VOID SALVAGE — tuning and constants.
// One place for every number that shapes how the game feels: arena size,
// ship handling, enemy behaviour, wave scaling and the scoring table.
// Nothing here touches the network; everything is plain data.
export const CONFIG = {
  // Arena: the canvas is 960x540 internally and scales with CSS.
  W: 960,
  H: 540,

  // Neon palette (deep-space background, cyan player, hot enemy colours).
  COLORS: {
    bg: '#05070f',
    bgFar: '#0a0f24',
    grid: '#12203f',
    player: '#37f6ff',
    playerCore: '#e8feff',
    bullet: '#ffe45e',
    enemyBullet: '#ff5d7a',
    chaser: '#ff5d7a',
    shooter: '#c77dff',
    splitter: '#ff9f43',
    mini: '#ffb35e',
    orb: '#7dff9e',
    overdrive: '#ffe45e',
    shield: '#5ea8ff',
    text: '#dfe9ff',
    dim: '#7d8db0',
    danger: '#ff3b5c',
  },

  PLAYER: {
    radius: 14,
    accel: 2400,
    maxSpeed: 330,
    drag: 4.2,
    fireInterval: 0.16,
    bulletSpeed: 640,
    bulletRadius: 4,
    bulletLife: 1.1, // seconds a shot stays on the field
    maxLives: 3,
    invulnTime: 1.6,
    overdriveTime: 8,
    overdriveRate: 0.065,
  },

  // Enemy catalogue. hp, speed, radius, score and behaviour per type.
  ENEMIES: {
    chaser:   { hp: 1, speed: 105, radius: 15, score: 50,  label: 'Stinger drone' },
    shooter:  { hp: 2, speed: 70,  radius: 16, score: 100, label: 'Spitter drone' },
    splitter: { hp: 2, speed: 80,  radius: 18, score: 75,  label: 'Mite drone' },
    mini:     { hp: 1, speed: 150, radius: 9,  score: 25,  label: 'Mite shard' },
  },

  ENEMY_BULLET_SPEED: 235,
  NEAR_MISS_DIST: 34,
  NEAR_MISS_SCORE: 25,

  // Combo: each kill refreshes a 2.5 s window. Multiplier steps up every
  // 3 chained kills and caps at x8. Taking a hit resets the chain.
  COMBO_WINDOW: 2.5,
  COMBO_STEP: 3,
  COMBO_MAX: 8,

  PICKUPS: {
    orbScore: 100,
    dropChance: 0.34,
    overdriveChance: 0.10,
    shieldChance: 0.08,
    magnetRadius: 110,
    collectRadius: 24,
    lifeTime: 9,
  },

  WAVE: {
    baseCount: 6,        // enemies in wave 1
    perWave: 3,          // extra enemies per wave
    speedPerWave: 9,     // flat speed added per wave
    spawnInterval: 0.55, // seconds between spawns
    clearBonus: 200,     // + 50 per wave number
    intermission: 2.6,   // seconds of banner before the next wave
  },

  // Starfield: three parallax layers, counts per layer.
  STARS: [70, 46, 26],
};

// Points for a kill, already multiplied by the current combo multiplier.
export function killScore(type, multiplier) {
  const base = CONFIG.ENEMIES[type]?.score ?? 50;
  return base * multiplier;
}

// How many enemies a wave throws at the player.
export function waveEnemyCount(wave) {
  return CONFIG.WAVE.baseCount + CONFIG.WAVE.perWave * (wave - 1);
}

// Which enemy types a wave may contain. New types unlock as waves rise.
export function waveTypePool(wave) {
  const pool = ['chaser'];
  if (wave >= 2) pool.push('splitter');
  if (wave >= 3) pool.push('shooter');
  return pool;
}

// Speed of an enemy of this type on this wave.
export function enemySpeed(type, wave) {
  const base = CONFIG.ENEMIES[type]?.speed ?? 90;
  return base + CONFIG.WAVE.speedPerWave * (wave - 1);
}
