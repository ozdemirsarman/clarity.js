// Yelkovan: Storm Islands. A vertical flight game in six sectors, written with Clarity's runtime (h, signals),
// its game loop and its input: the sky is painted on a 2D canvas (sky.js), the rules are world.js, plain JS.
// Made by Codex in the workshop project; brought into the site's demos with its words in English.
import { h, mount, signal, computed, batch, onMount, onDispose } from '@ozsarman/clarityjs/runtime';
import { createGameLoop } from '@ozsarman/clarityjs/game-loop';
import { createInput } from '@ozsarman/clarityjs/input';
import { begin, clamp, H, newWorld, routes, startStage, tick, W } from './world.js';
import { drawGliderSpec, paint } from './sky.js';
import { FlightAudio } from './sound.js';
import { pilot } from './pilot.js';

const element = (tag, cls, children = []) => h(tag, { class: cls }, children);
const span = (cls, value) => element('span', cls, [value]);
const pad = (value, n = 2) => String(value).padStart(n, '0');
function storageBest() {
  try {
    return Number(localStorage.getItem('yelkovan-best')) || 0;
  } catch {
    return 0;
  }
}
function saveBest(score) {
  try {
    localStorage.setItem('yelkovan-best', String(score));
  } catch {}
}
function FlightDeck() {
  const qa = new URLSearchParams(location.search).get('qa') === '1';
  const g = newWorld(storageBest()),
    audio = new FlightAudio(),
    input = createInput();
  const mode = signal(g.mode),
    stage = signal(0),
    score = signal(0),
    hull = signal(4),
    gust = signal(0),
    phase = signal('route'),
    alert = signal(''),
    boss = signal(0),
    sound = signal(true),
    best = signal(g.best);
  const route = computed(() => routes[stage.get()]);
  let drag = null,
    pulseOnce = false,
    oldPadStart = false,
    qaManual = false;
  const xAxis = input.axis('x'),
    yAxis = input.axis('y');
  const canvas = h('canvas', { id: 'sky', 'aria-label': 'Yelkovan flight area' });
  const spec = h('canvas', { width: 304, height: 150, 'aria-label': 'Yelkovan scout plane' });
  const sync = () =>
    batch(() => {
      mode.set(g.mode);
      stage.set(g.stage);
      score.set(g.score);
      hull.set(g.hull);
      gust.set(Math.ceil(g.gustWait));
      phase.set(g.phase);
      boss.set(
        Math.round(
          (100 * (g.enemies.find((e) => e.kind === 'boss')?.hp || 0)) /
            (g.enemies.find((e) => e.kind === 'boss')?.maxHp || 1)
        )
      );
      alert.set(
        g.mode !== 'play'
          ? ''
          : g.phase === 'clear'
            ? 'Sector clear · route complete'
            : g.time < 1.7
              ? 'Sector ' + pad(g.stage + 1) + ' · ' + routes[g.stage].name
              : ''
      );
      if (g.best > best.peek()) {
        best.set(g.best);
        if (!qa) saveBest(g.best);
      }
    });
  function start() {
    if (!qaManual) audio.unlock();
    if (g.mode === 'pause') g.mode = 'play';
    else begin(g);
    drag = null;
    pulseOnce = false;
    sync();
    paint(canvas, g);
  }
  function pause() {
    if (g.mode === 'play' || g.mode === 'pause') {
      g.mode = g.mode === 'play' ? 'pause' : 'play';
      drag = null;
      pulseOnce = false;
      sync();
    }
  }
  function release() {
    drag = null;
  }
  function capture(e) {
    if ((e.pointerType === 'mouse' && e.button !== 0) || g.mode !== 'play' || drag) return;
    const rect = canvas.getBoundingClientRect();
    canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      px: g.player.x,
      py: g.player.y,
      tx: g.player.x,
      ty: g.player.y,
      rect
    };
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    drag.tx = clamp(drag.px + ((e.clientX - drag.x) * W) / drag.rect.width, 12, W - 12);
    drag.ty = clamp(drag.py + ((e.clientY - drag.y) * H) / drag.rect.height, 24, H - 15);
  }
  canvas.addEventListener('pointerdown', capture);
  canvas.addEventListener('pointermove', move);
  const endDrag = (e) => {
    if (drag?.id === e.pointerId) release();
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  const primary = h('button', { class: 'primary', 'on:click': start }, [
    () => (mode.get() === 'pause' ? 'Back to the flight' : mode.get() === 'title' ? 'Take off  →' : 'Fly again  →')
  ]);
  const overlay = h('div', { class: 'overlay', hidden: () => mode.get() === 'play' }, [
    element('div', 'overlay-card', [
      span('kicker', () =>
        mode.get() === 'title'
          ? 'STORM ISLANDS'
          : mode.get() === 'won'
            ? 'RUN COMPLETE'
            : mode.get() === 'lost'
              ? 'FLIGHT LOG'
              : 'ON HOLD'
      ),
      h('h2', {}, [
        () =>
          ({
            title: 'Into the wind.',
            pause: 'Flight paused.',
            lost: 'Signal lost.',
            won: 'The sky is clear again.'
          })[mode.get()] || ''
      ]),
      h('p', {}, [
        () =>
          ({
            title: 'Cross six sectors and silence the turbine at the heart of the storm.',
            pause: 'Carry on from the same point when you are ready.',
            lost: 'The flight ended over ' + routes[g.stage].name + '. Your score is ' + g.score + '.',
            won: 'The Eye Turbine is silent. The lanterns of all six islands are lit again. Your score is ' + g.score + '.'
          })[mode.get()] || ''
      ]),
      primary
    ])
  ]);
  const notices = h('div', { class: 'notice', hidden: () => !alert.get(), 'aria-live': 'polite' }, [
    () => alert.get()
  ]);
  const bossbar = h(
    'div',
    {
      class: 'bossbar',
      hidden: () => phase.get() !== 'boss' || mode.get() !== 'play',
      'aria-label': 'Guardian strength'
    },
    [h('i', { style: () => 'width:' + boss.get() + '%' })]
  );
  const soundButton = h(
    'button',
    {
      class: 'smallbtn',
      'on:click': () => {
        audio.unlock();
        sound.set(audio.mute());
      },
      'aria-pressed': () => String(sound.get())
    },
    [() => (sound.get() ? 'Sound on' : 'Sound off')]
  );
  const pauseButton = h(
    'button',
    { class: 'smallbtn', 'on:click': pause, disabled: () => mode.get() !== 'play' && mode.get() !== 'pause' },
    [() => (mode.get() === 'pause' ? 'Resume' : 'Pause')]
  );
  const panel = (cls, children) => element('section', 'card ' + cls, children);
  const glass = element('div', 'glass', [
    canvas,
    overlay,
    notices,
    bossbar,
    ...[1, 2, 3, 4].map((i) => span('corner c' + i, ''))
  ]);
  const scene = element('section', 'screen', [
    element('div', 'hudline', [
      element('b', '', [span('signal', ''), () => route.get().name.toUpperCase()]),
      span('alt', () => route.get().height + ' m')
    ]),
    glass,
    element('div', 'below', [
      span('hull', () => 'HULL ' + ('◆'.repeat(hull.get()) + '◇'.repeat(4 - hull.get()))),
      h(
        'button',
        {
          class: 'gustctl',
          'on:click': () => {
            pulseOnce = true;
          },
          disabled: () => mode.get() !== 'play' || gust.get() > 0
        },
        [() => (gust.get() ? 'GUST · ' + gust.get() + ' s' : 'GUST · READY')]
      )
    ])
  ]);
  const routeList = h(
    'ol',
    { class: 'routeList' },
    routes.map((r, i) =>
      h('li', { class: () => (stage.get() === i ? 'current' : stage.get() > i ? 'done' : '') }, [
        r.name,
        span('route-code', r.code)
      ])
    )
  );
  const ctl = (key, caption) => element('div', 'ctlrow', [span('', caption), span('key', key)]);
  const side = element('aside', 'right', [
    panel('', [
      element('div', 'card-head', [
        h('h2', {}, ['Flight route']),
        span('index', () => pad(stage.get() + 1) + ' / 06')
      ]),
      routeList
    ]),
    panel('', [
      element('div', 'card-head', [h('h2', {}, ['Scout plane'])]),
      element('div', 'airframe', [
        element('div', '', [element('strong', '', ['Yelkovan']), element('div', 'label', ['YK–01'])]),
        spec
      ]),
      element('p', 'notes', [() => route.get().note])
    ]),
    panel('controlsPanel', [
      element('div', 'card-head', [h('h2', {}, ['Flight controls'])]),
      element('div', 'controls', [
        ctl('WASD / ↑↓←→', 'Steer'),
        ctl('SPACE / J', 'Fire'),
        ctl('X / K', 'Gust of wind'),
        ctl('P / ESC', 'Pause')
      ]),
      element('p', 'touchhint', ['Drag to steer and fire. Tap the GUST button for a gust of wind.'])
    ])
  ]);
  const root = element('div', 'cab', [
    element('header', 'mast', [
      element('div', 'brand', [span('emblem', ''), 'STORM ISLANDS']),
      element('div', 'actions', [
        h(
          'a',
          {
            class: 'navlink',
            href: '/showcase'
          },
          ['← Showcase']
        ),
        soundButton,
        pauseButton
      ])
    ]),
    element('div', 'heading', [
      element('div', '', [
        element('p', 'kicker', ['A VERTICAL FLIGHT GAME']),
        h('h1', {}, ['Yelkovan']),
        element('p', 'sub', ['Storm Islands'])
      ]),
      element('div', 'scoreboard', [span('label', 'SCORE'), span('digits', () => pad(score.get(), 6))])
    ]),
    element('div', 'deck', [scene, side]),
    element('div', 'foot', ['Yelkovan · Storm Islands', span('mono', () => 'BEST  ' + pad(best.get(), 6))])
  ]);
  function drain(quiet = false) {
    if (!quiet) {
      for (const e of g.events) audio.event(e);
      audio.music(g);
    }
    g.events.length = 0;
  }
  function update(dt) {
    if (qaManual) return;
    const pad = input.gamepads.peek()[0],
      padStart = Boolean(pad?.buttons[9]);
    if (padStart && !oldPadStart) {
      if (g.mode === 'title' || g.mode === 'lost' || g.mode === 'won') start();
      else pause();
    }
    oldPadStart = padStart;
    const keys = {
      x: xAxis.get(),
      y: yAxis.get(),
      fire: input.isDown('Space') || input.isDown('KeyJ') || Boolean(pad?.buttons[0]),
      pulse: pulseOnce || input.isDown('KeyX') || input.isDown('KeyK') || Boolean(pad?.buttons[1])
    };
    if (drag) {
      keys.x = clamp((drag.tx - g.player.x) * 0.16, -1, 1);
      keys.y = clamp((drag.ty - g.player.y) * 0.16, -1, 1);
      keys.fire = true;
    }
    pulseOnce = false;
    tick(g, dt, keys);
    drain();
    sync();
  }
  const loop = createGameLoop({
    fps: 60,
    update,
    render: () => {
      if (!qaManual) paint(canvas, g);
    }
  });
  input.onPress('Enter', (e) => {
    if (e?.target?.closest?.('button,a')) return;
    if (g.mode !== 'play') start();
  });
  for (const key of ['KeyP', 'Escape']) input.onPress(key, pause);
  const hide = () => {
    if (document.hidden && g.mode === 'play' && !qaManual) pause();
  };
  document.addEventListener('visibilitychange', hide);
  onMount(() => {
    drawGliderSpec(spec);
    paint(canvas, g);
    loop.start();
  });
  onDispose(() => {
    loop.stop();
    audio.close();
    document.removeEventListener('visibilitychange', hide);
    if (qa) delete window.yelkovanQA;
  });
  if (qa) {
    const state = () => ({
      mode: g.mode,
      stage: g.stage + 1,
      name: routes[g.stage].name,
      phase: g.phase,
      time: +g.time.toFixed(3),
      hull: g.hull,
      score: g.score,
      kills: g.killed,
      deflected: g.deflected,
      shots: g.totalShots,
      enemyCount: g.enemies.length,
      bullets: g.bad.length,
      player: { x: g.player.x, y: g.player.y },
      gustWait: g.gustWait,
      bossHp: g.enemies.find((e) => e.kind === 'boss')?.hp || 0
    });
    function run(frames, getKeys) {
      qaManual = true;
      for (let i = 0; i < clamp(Math.floor(frames), 0, 36000); i++) {
        tick(g, 1 / 60, getKeys());
        drain(true);
      }
      sync();
      paint(canvas, g);
      return state();
    }
    window.yelkovanQA = {
      state,
      start() {
        qaManual = true;
        start();
        return state();
      },
      step: (frames, keys = {}) => run(frames, () => keys),
      auto: (frames) => run(frames, () => pilot(g)),
      stage(n) {
        if (g.mode !== 'play') start();
        startStage(g, clamp(n - 1, 0, 5));
        return run(0, () => ({}));
      },
      live() {
        qaManual = false;
      },
      pause,
      canvas
    };
  }
  return root;
}
mount(FlightDeck, document.getElementById('app'));
