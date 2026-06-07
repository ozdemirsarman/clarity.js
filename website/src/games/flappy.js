// Flappy Bird — built with Clarity.js (clarity-js/game-loop).
// DOM-based: absolutely-positioned divs, imperative per-frame updates.
import { createGameLoop } from '@ozsarman/clarityjs/game-loop';

const W = 360, H = 480, BIRD = 26, GRAV = 1300, FLAP = -380, GAP = 150, PIPE_W = 56, SPEED = 150, SPAWN = 1.5;

export function mountFlappy(host) {
  host.innerHTML = '';
  host.classList.add('game', 'game--flappy');

  const stage = el('div', 'game-stage');
  stage.style.width = W + 'px';
  stage.style.height = H + 'px';

  const bird = el('div', 'flappy-bird');
  const hud = el('div', 'game-hud');
  const overlay = el('div', 'game-overlay');
  overlay.innerHTML = '<div class="game-card"><strong>FLAPPY</strong><p>Click or press Space to flap</p><button class="btn btn-primary">Start</button></div>';

  stage.append(bird, hud, overlay);
  host.append(stage);

  let pipes = [], y, vy, score, best = 0, since, state; // state: 'ready'|'play'|'over'

  function reset() {
    pipes.forEach(p => p.a.remove() || p.b.remove());
    pipes = []; y = H / 2; vy = 0; score = 0; since = 0; state = 'ready';
    bird.style.transform = `translate(60px, ${y}px)`;
    hud.textContent = '0';
    overlay.style.display = 'grid';
    overlay.querySelector('strong').textContent = 'FLAPPY';
    overlay.querySelector('p').textContent = 'Click or press Space to flap';
    overlay.querySelector('button').textContent = 'Start';
  }

  function spawn() {
    const gapY = 60 + Math.random() * (H - GAP - 120);
    const a = el('div', 'flappy-pipe'), b = el('div', 'flappy-pipe');
    a.style.height = gapY + 'px'; a.style.top = '0';
    b.style.height = (H - gapY - GAP) + 'px'; b.style.bottom = '0';
    stage.append(a, b);
    pipes.push({ x: W, gapY, a, b, passed: false });
  }

  function flap() {
    if (state === 'ready') { state = 'play'; overlay.style.display = 'none'; }
    if (state === 'over') { reset(); return; }
    vy = FLAP;
  }

  function gameOver() {
    state = 'over';
    best = Math.max(best, score);
    overlay.style.display = 'grid';
    overlay.querySelector('strong').textContent = 'Game over';
    overlay.querySelector('p').textContent = `Score ${score} · Best ${best}`;
    overlay.querySelector('button').textContent = 'Play again';
  }

  const loop = createGameLoop({
    fps: 60,
    update(dt) {
      if (state !== 'play') return;
      vy += GRAV * dt; y += vy * dt;
      if (y < 0) { y = 0; vy = 0; }
      if (y + BIRD > H) { y = H - BIRD; gameOver(); }

      since += dt;
      if (since >= SPAWN) { since = 0; spawn(); }

      for (const p of pipes) {
        p.x -= SPEED * dt;
        if (!p.passed && p.x + PIPE_W < 60) { p.passed = true; score++; hud.textContent = String(score); }
        // collision
        const bx = 60, bw = BIRD;
        if (bx + bw > p.x && bx < p.x + PIPE_W && (y < p.gapY || y + BIRD > p.gapY + GAP)) gameOver();
      }
      pipes = pipes.filter(p => { if (p.x < -PIPE_W) { p.a.remove(); p.b.remove(); return false; } return true; });
    },
    render() {
      bird.style.transform = `translate(60px, ${y}px) rotate(${Math.max(-25, Math.min(70, vy / 12))}deg)`;
      for (const p of pipes) { p.a.style.left = p.x + 'px'; p.b.style.left = p.x + 'px'; }
    },
  });

  // Keyboard only affects the game the pointer is over, so multiple games on
  // one page don't all react to the same Space press.
  let hovering = false;
  const onKey = (e) => { if (e.code === 'Space' && hovering) { e.preventDefault(); flap(); } };
  const onClick = () => flap();
  const onEnter = () => { hovering = true; };
  const onLeave = () => { hovering = false; };
  window.addEventListener('keydown', onKey);
  stage.addEventListener('click', onClick);
  stage.addEventListener('pointerenter', onEnter);
  stage.addEventListener('pointerleave', onLeave);

  reset();
  loop.start();

  return {
    destroy() {
      loop.stop();
      window.removeEventListener('keydown', onKey);
      stage.removeEventListener('click', onClick);
      stage.removeEventListener('pointerenter', onEnter);
      stage.removeEventListener('pointerleave', onLeave);
      host.innerHTML = '';
    },
  };
}

function el(tag, cls) { const e = document.createElement(tag); if (cls) e.className = cls; return e; }
