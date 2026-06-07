// Endless Runner — built with Clarity.js (clarity-js/game-loop).
import { createGameLoop } from '@ozsarman/clarityjs/game-loop';

const W = 480, H = 200, GROUND = 28, PLAYER = 30, GRAV = 2400, JUMP = -780;

export function mountRunner(host) {
  host.innerHTML = '';
  host.classList.add('game', 'game--runner');

  const stage = el('div', 'game-stage');
  stage.style.width = W + 'px';
  stage.style.height = H + 'px';

  const player = el('div', 'runner-player');
  const ground = el('div', 'runner-ground');
  const hud = el('div', 'game-hud');
  const overlay = el('div', 'game-overlay');
  overlay.innerHTML = '<div class="game-card"><strong>Runner</strong><p>Space or click to jump</p><button class="btn btn-primary">Start</button></div>';
  stage.append(ground, player, hud, overlay);
  host.append(stage);

  let obstacles = [], py, vy, onGround, score, best = 0, speed, since, spawnGap, state;

  function reset() {
    obstacles.forEach(o => o.el.remove());
    obstacles = []; py = 0; vy = 0; onGround = true; score = 0; speed = 260; since = 0; spawnGap = 1.3; state = 'ready';
    hud.textContent = '0';
    player.style.transform = 'translateY(0px)';
    overlay.style.display = 'grid';
    overlay.querySelector('strong').textContent = 'Runner';
    overlay.querySelector('p').textContent = 'Space or click to jump';
    overlay.querySelector('button').textContent = 'Start';
  }

  function jump() {
    if (state === 'ready') { state = 'play'; overlay.style.display = 'none'; }
    else if (state === 'over') { reset(); return; }
    if (onGround) { vy = JUMP; onGround = false; }
  }

  function spawn() {
    const h = 24 + Math.random() * 26;
    const o = el('div', 'runner-obstacle');
    o.style.height = h + 'px'; o.style.width = (16 + Math.random() * 14) + 'px';
    stage.append(o);
    obstacles.push({ x: W, h, el: o, passed: false });
  }

  function gameOver() {
    state = 'over'; best = Math.max(best, score);
    overlay.style.display = 'grid';
    overlay.querySelector('strong').textContent = 'Game over';
    overlay.querySelector('p').textContent = `Score ${score} · Best ${best}`;
    overlay.querySelector('button').textContent = 'Play again';
  }

  const loop = createGameLoop({
    fps: 60,
    update(dt) {
      if (state !== 'play') return;
      vy += GRAV * dt; py += vy * dt;
      if (py >= 0) { py = 0; vy = 0; onGround = true; }
      speed += 6 * dt; // gradually faster

      since += dt;
      if (since >= spawnGap) { since = 0; spawnGap = 0.9 + Math.random() * 0.9; spawn(); }

      const px = 50, pw = PLAYER, pbottom = H - GROUND, ptop = pbottom - PLAYER + py;
      for (const o of obstacles) {
        o.x -= speed * dt;
        if (!o.passed && o.x + 20 < px) { o.passed = true; score++; hud.textContent = String(score); }
        const ox = o.x, ow = parseFloat(o.el.style.width), otop = pbottom - o.h;
        if (px + pw > ox && px < ox + ow && ptop + PLAYER > otop) gameOver();
      }
      obstacles = obstacles.filter(o => { if (o.x < -40) { o.el.remove(); return false; } return true; });
    },
    render() {
      player.style.transform = `translateY(${py}px)`;
      for (const o of obstacles) o.el.style.left = o.x + 'px';
    },
  });

  // Keyboard only affects the game the pointer is over (so multiple games on a
  // page don't all react to the same Space press).
  let hovering = false;
  const onKey = (e) => { if (e.code === 'Space' && hovering) { e.preventDefault(); jump(); } };
  const onClick = () => jump();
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
