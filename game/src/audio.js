// VOID SALVAGE — synthesized sound, no audio files.
// Everything is a WebAudio oscillator (or a short generated noise buffer)
// so the game ships zero audio assets and makes zero network requests.
// The context is created lazily on the first user gesture; in headless
// screenshot runs there is no gesture, so every call is a safe no-op.
// M toggles mute. The music is a quiet two-bar bass loop.
export function createAudio() {
  const audio = {
    muted: false,
    ctx: null,
    master: null,
    musicTimer: 0,
    musicStep: 0,
    musicOn: false,
  };

  function ensure() {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
      return audio.ctx;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audio.ctx = new Ctor();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = audio.muted ? 0 : 0.5;
      audio.master.connect(audio.ctx.destination);
    } catch {
      audio.ctx = null;
    }
    return audio.ctx;
  }

  // A single oscillator blip that slides from f0 to f1.
  function blip(f0, f1, dur, type, vol, delay = 0) {
    const ctx = ensure();
    if (!ctx || !audio.master) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, f0), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Short filtered noise burst, used for explosions.
  function noise(dur, vol, cutoff) {
    const ctx = ensure();
    if (!ctx || !audio.master) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    src.start();
  }

  audio.unlock = function unlock() {
    ensure();
  };

  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
    return audio.muted;
  };

  audio.shoot = function shoot() {
    blip(920, 320, 0.09, 'square', 0.10);
  };

  audio.enemyShoot = function enemyShoot() {
    blip(340, 180, 0.14, 'sawtooth', 0.07);
  };

  audio.explosion = function explosion(big) {
    noise(big ? 0.45 : 0.25, big ? 0.5 : 0.3, big ? 900 : 1400);
    blip(big ? 160 : 220, 40, big ? 0.4 : 0.22, 'sine', 0.35);
  };

  audio.hit = function hit() {
    noise(0.3, 0.4, 700);
    blip(200, 50, 0.3, 'sawtooth', 0.3);
  };

  audio.pickup = function pickup() {
    blip(660, 660, 0.07, 'sine', 0.18);
    blip(990, 990, 0.1, 'sine', 0.18, 0.07);
  };

  audio.overdrive = function overdrive() {
    blip(440, 880, 0.12, 'triangle', 0.2);
    blip(660, 1320, 0.14, 'triangle', 0.2, 0.1);
  };

  audio.waveStart = function waveStart() {
    blip(330, 330, 0.1, 'triangle', 0.2);
    blip(440, 440, 0.1, 'triangle', 0.2, 0.11);
    blip(660, 660, 0.16, 'triangle', 0.22, 0.22);
  };

  // Rising two-note chime when a wave is cleared.
  audio.waveClear = function waveClear() {
    blip(523, 523, 0.1, 'sine', 0.18);
    blip(784, 784, 0.18, 'sine', 0.2, 0.1);
  };

  audio.gameOver = function gameOver() {
    blip(392, 392, 0.22, 'triangle', 0.22);
    blip(311, 311, 0.22, 'triangle', 0.22, 0.22);
    blip(233, 180, 0.5, 'triangle', 0.24, 0.44);
  };

  // Two-bar bass loop, called from the game loop with dt while playing.
  const BASS = [55, 0, 65.41, 0, 55, 0, 49, 0, 55, 0, 65.41, 0, 73.42, 82.41, 65.41, 0];
  audio.updateMusic = function updateMusic(dt, playing) {
    if (!playing || audio.muted) {
      audio.musicOn = false;
      return;
    }
    audio.musicTimer += dt;
    if (audio.musicTimer >= 0.21) {
      audio.musicTimer -= 0.21;
      const freq = BASS[audio.musicStep % BASS.length];
      audio.musicStep += 1;
      if (freq > 0) blip(freq, freq, 0.19, 'triangle', 0.12);
    }
  };

  return audio;
}
