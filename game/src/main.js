// VOID SALVAGE — entry point: the frame loop and the state machine.
// With ?shot=start|play|wave|end&seed=N the page renders one scripted,
// deterministic scene (for screenshots) and never advances it. Without
// that query the game runs normally: title -> playing -> game over,
// with R restarting instantly.
import { CONFIG } from './config.js';
import { createWorld, startGame, update } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawWorld } from './render.js';
import { makeShotWorld } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = CONFIG.W;
canvas.height = CONFIG.H;

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;

const input = createInput(canvas);
const audio = createAudio();

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

if (shotMode) {
  // Screenshot mode: one frozen frame, drawn immediately and repainted
  // unchanged every animation frame so a capture at any moment matches.
  const world = makeShotWorld(shotMode, seed);
  // No audio in screenshot mode: the context is never unlocked, so no
  // sound plays. world.muted stays false so the HUD stays clean.
  const draw = () => {
    drawWorld(ctx, world);
    requestAnimationFrame(draw);
  };
  draw();
  setStatus(`VOID SALVAGE screenshot: ${shotMode}`);
} else {
  // Normal play.
  const world = createWorld(Date.now() % 2147483647);
  world.best = 0;
  let last = performance.now();
  let announcedWave = 0;

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;

    if (input.pressedM) {
      audio.unlock();
      world.muted = audio.toggleMute();
    }
    if (input.pressedP && world.state === 'playing') {
      world.paused = !world.paused;
    }

    if (world.state === 'title') {
      audio.unlock();
      if (input.pressedEnter || input.pressedClick) {
        audio.unlock();
        startGame(world, audio);
        announcedWave = 1;
        setStatus('VOID SALVAGE: wave 1. Good hunting.');
      }
    } else if (world.state === 'playing') {
      if (!world.paused) {
        update(world, input, dt, audio);
        audio.updateMusic(dt, true);
        // Announce each new wave for screen readers.
        if (world.wave !== announcedWave) {
          announcedWave = world.wave;
          setStatus(`VOID SALVAGE: wave ${world.wave}, score ${world.score}.`);
        }
        if (world.state === 'gameover') {
          setStatus(`VOID SALVAGE: game over. Final score ${world.score}, wave ${world.wave}. Press R to restart.`);
        }
      }
    } else if (world.state === 'gameover') {
      if (input.pressedR || input.pressedEnter || input.pressedClick) {
        startGame(world, audio);
        setStatus('VOID SALVAGE: wave 1. Good hunting.');
      }
    }

    drawWorld(ctx, world);
    input.consumeEdges();
    requestAnimationFrame(frame);
  }

  setStatus('VOID SALVAGE: press Enter or click to start.');
  requestAnimationFrame(frame);
}
