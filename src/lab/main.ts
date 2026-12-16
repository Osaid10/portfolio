import Lenis from 'lenis';
import { RAIN, think, type Reply } from './brain';
import { services, years, type Run } from '../data/services';
import { bot } from '../data/site';
import { createStage, type Stage } from './stage';
import { AT, HOLD, STOPS, YEAR_STEP, sceneAt } from './timeline';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const $$ = <T extends HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, reduced ? 0 : ms));
const isTall = () => innerWidth / innerHeight < 0.85;
const NOISE = '#$%&/\\<>[]{}=+*?!01∇Σλθ';
const noise = () => NOISE[Math.floor(Math.random() * NOISE.length)];

let stage: Stage | null = null;

/* ------------------------------------------------------------ text that arrives damaged */
// Words stream in like tokens; the newest few characters are still corrupted and settle as they go.
const running = new WeakMap<Element, symbol>();
async function stream(el: HTMLElement, text: string, each?: () => void) {
  const id = Symbol();
  running.set(el, id);
  if (reduced) {
    el.textContent = text;
    return true;
  }
  const full = document.createElement('span');
  full.className = 'vh';
  full.textContent = text; // screen readers get the clean sentence at once
  const show = document.createElement('span');
  show.setAttribute('aria-hidden', 'true');
  el.replaceChildren(full, show);
  for (let i = 0; i <= text.length + 5; i += 2) {
    if (running.get(el) !== id) return false;
    const clean = text.slice(0, Math.max(0, i - 5));
    const raw = text.slice(clean.length, i).replace(/\S/g, (c) => (Math.random() < 0.55 ? noise() : c));
    show.textContent = clean + raw;
    each?.();
    await new Promise((r) => setTimeout(r, /[.?!]\s?$/.test(clean) ? 90 : 17));
  }
  if (running.get(el) !== id) return false;
  el.textContent = text;
  return true;
}

/* ------------------------------------------------------------ chat */
const chat = $('.chat'), log = $('[data-log]'), form = $<HTMLFormElement>('[data-form]'), input = $<HTMLInputElement>('#ask');
const toggle = $<HTMLButtonElement>('[data-toggle]'), act = $('[data-act]'), note = $('[data-note]'), body = $('#chat-body');
let docked = false, openDock = false, busy = 0;

function line(cls: string) {
  const p = document.createElement('p');
  p.className = cls;
  log.append(p);
  return p;
}
async function answer(r: Reply) {
  const p = line('bot');
  busy++;
  if (stage) stage.state.talk = 1;
  await stream(p, r.text, () => (log.scrollTop = log.scrollHeight));
  if (--busy === 0 && stage) stage.state.talk = 0;
  const links = (r.links ?? []).map((l) => Object.assign(document.createElement('a'), { href: l.href, textContent: l.label }));
  if (r.go) {
    const to = r.go;
    const label = { about: 'Go and meet him', work: 'Take me to the projects', services: 'Show me it running', bench: 'Open the drawers' }[to];
    const a = Object.assign(document.createElement('a'), { href: `#${to}`, textContent: label });
    a.addEventListener('click', (e) => {
      e.preventDefault();
      go(AT[to]);
    });
    links.push(a);
  }
  if (links.length) p.append(document.createElement('br'), ...links);
  log.scrollTop = log.scrollHeight;
}
async function ask(q: string) {
  if (!q.trim()) return;
  line('you').textContent = q;
  log.scrollTop = log.scrollHeight;
  stage?.glitch(0.55);
  await wait(380);
  await answer(think(q));
}
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = input.value;
  input.value = '';
  void ask(q);
});
$('[data-chips]').addEventListener('click', (e) => {
  const b = (e.target as Element).closest('button');
  if (b) void ask(b.textContent!);
});
toggle.addEventListener('click', () => {
  if (!docked) return;
  openDock = !openDock;
  place();
  if (openDock) input.focus({ preventScroll: true });
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && docked && openDock) {
    openDock = false;
    place();
    toggle.focus();
  }
});

// The chat lives on the glass of the monitor, then follows you in the corner.
function place() {
  const W = innerWidth, H = innerHeight, small = isTall();
  const expanded = !docked || openDock;
  chat.classList.toggle('docked', docked);
  body.inert = !expanded;
  body.style.visibility = expanded ? '' : 'hidden';
  toggle.setAttribute('aria-expanded', String(expanded));
  toggle.tabIndex = docked ? 0 : -1;
  act.textContent = docked ? (openDock ? 'Close' : 'Ask me') : '';
  const st = chat.style;
  const set = (x: number, y: number, w: number, h: number) => Object.assign(st, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  if (docked) {
    st.transform = st.fontSize = '';
    const gap = small ? 12 : 24;
    const w = Math.min(openDock ? 400 : 330, W - 24), h = openDock ? Math.min(480, H - 100) : 46;
    set(W - w - gap, H - h - gap, w, h);
    return;
  }
  const s = stage?.screen();
  if (!s || small) {
    const w = small ? W - 24 : Math.min(860, W * 0.62), h = small ? Math.min(H - 130, 660) : Math.min(H * 0.6, 560);
    set((W - w) / 2, small ? 66 : H * 0.47 - h / 2, w, h);
    st.setProperty('--name', `${((w - 34) / (small ? 10 : 17) / 0.62).toFixed(1)}px`); // two lines on a phone
    st.transform = st.fontSize = '';
  } else {
    set(s.x, s.y, s.w, s.h);
    st.setProperty('--name', `${((s.w * 0.932 - 2) / 17 / 0.62).toFixed(1)}px`);
    st.fontSize = `${Math.min(26, Math.max(14, s.w * 0.0178)).toFixed(1)}px`; // text grows with the monitor
    st.transform = `translate(${s.dx + (s.ox - s.x) * (1 - s.zoom)}px, ${s.dy + (s.oy - s.y) * (1 - s.zoom)}px) scale(${s.zoom})`;
  }
}

/* ------------------------------------------------------------ robot */
const topics: string[] = JSON.parse($('#topics').textContent!);
const say = $('[data-say]');
let told = -1;
async function tell(i: number) {
  told = i;
  $$('[data-topic]').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  if (stage) stage.state.talk = 1;
  const done = await stream(say, topics[i]);
  if (done && stage) stage.state.talk = 0;
}
$$('[data-topic]').forEach((b, i) => b.addEventListener('click', () => void tell(i)));

/* ------------------------------------------------------------ project wall */
const screens = $$<HTMLAnchorElement>('[data-screen]');
screens.forEach((a, i) => {
  a.style.setProperty('--i', String(i));
  const on = () => void (stage && (stage.state.hover = i));
  const off = () => void (stage && stage.state.hover === i && (stage.state.hover = -1));
  a.addEventListener('pointerenter', on);
  a.addEventListener('focus', on);
  a.addEventListener('pointerleave', off);
  a.addEventListener('blur', off);
  a.addEventListener('click', (e) => {
    const st = stage;
    if (!st || reduced || e.metaKey || e.ctrlKey || e.shiftKey || isTall()) return;
    e.preventDefault();
    st.state.diveTo = i; // fly into the screen, then open the page
    st.glitch(0.8);
    const t0 = performance.now();
    const step = (now: number) => {
      st.state.dive = Math.min(1, (now - t0) / 950);
      if (st.state.dive < 1) requestAnimationFrame(step);
      else {
        sessionStorage.setItem('lab-return', String(AT.work)); // the back button brings you back to the wall
        location.href = a.href;
      }
    };
    requestAnimationFrame(step);
  });
});
addEventListener('pageshow', () => stage && Object.assign(stage.state, { dive: 0, diveTo: -1 }));

/* ------------------------------------------------------------ scroll */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const lenis = new Lenis({ lerp: reduced ? 1 : 0.085, wheelMultiplier: 0.9, prevent: (n) => !!n.closest?.('.log') });
let moving = false;
function go(u: number) {
  const far = Math.abs(u - lenis.scroll / innerHeight);
  moving = true;
  lenis.scrollTo(u * innerHeight, {
    immediate: reduced,
    lock: true, // leftover wheel movement must not stall it half-way
    duration: Math.min(3.2, 0.95 + far * 0.42),
    easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    onComplete: () => (moving = false),
  });
}
const menu = $<HTMLButtonElement>('[data-menu]');
const openMenu = (open: boolean) => menu.setAttribute('aria-expanded', String(open));
menu.addEventListener('click', () => openMenu(menu.getAttribute('aria-expanded') !== 'true'));
addEventListener('click', (e) => !(e.target as Element).closest('[data-menu]') && openMenu(false));
addEventListener('keydown', (e) => e.key === 'Escape' && openMenu(false));
$$('[data-go]').forEach((a) =>
  a.addEventListener('click', (e) => {
    e.preventDefault();
    go(parseFloat(a.dataset.go!));
  }),
);
// nobody should be left standing halfway through a transition: carry on the way they were going
let idle = 0, heading = 1;
const settle = () => {
  const u = lenis.scroll / innerHeight;
  const at = STOPS.findLast((s) => s <= u + 0.001) ?? 0;
  const next = STOPS.find((s) => s > u) ?? AT.contact;
  const hold = next - at < 0.9 ? 0.12 : HOLD; // the years are packed closer together
  if (heading > 0 ? u - at > hold : next - u > 0.12 && u - at > 0.02) go(heading > 0 ? next : at);
  else if (next - u < 0.12 && next - u > 0.004) go(next);
};
lenis.on('scroll', () => {
  if (moving) return;
  if (lenis.direction) heading = lenis.direction;
  clearTimeout(idle);
  // the first move of the wheel is enough to leave the chat
  if (heading > 0 && lenis.scroll > 24 && lenis.scroll < innerHeight * 0.5 && matchMedia('(pointer: fine)').matches) return go(AT.about);
  idle = window.setTimeout(settle, 160);
});

/* ------------------------------------------------------------ services: pipelines you can break */
const rig = { text: $('[data-rig-text]'), flow: $('[data-flow]'), steps: $('[data-steps]'), caught: $('[data-catch]'), packet: $('[data-packet]'), end: $('[data-rig-end]'), proof: $('[data-proof]') };
const runs = $$<HTMLButtonElement>('[data-run]');
let current = 0, runId = 0, shown = false;
function showService(i: number) {
  current = i;
  runId++;
  const s = services[i];
  $$('[data-service]').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  rig.steps.replaceChildren(
    ...s.steps.map((name, k) => {
      const li = document.createElement('li');
      if (k === s.check) li.className = 'check';
      const b = document.createElement('b'), log = document.createElement('span');
      b.textContent = name;
      li.append(b, log);
      return li;
    }),
  );
  rig.flow.style.setProperty('--check', String(s.check + 1));
  const b = document.createElement('b');
  b.textContent = s.caught;
  rig.caught.replaceChildren(b);
  rig.proof.replaceChildren('Built for real: ', ...s.proof.map((l) => Object.assign(document.createElement('a'), { href: l.href, textContent: l.label })));
  rig.end.textContent = '';
  void stream(rig.text, s.text);
}
/** Walk one item through the pipeline. Resolves false if something else took over. */
async function run(kind: 'good' | 'bad') {
  const id = ++runId, s = services[current], r: Run = s[kind];
  const nodes = [...rig.steps.children] as HTMLElement[];
  const alive = () => id === runId;
  nodes.forEach((n) => {
    n.removeAttribute('data-state');
    n.querySelector('span')!.textContent = '';
  });
  rig.caught.removeAttribute('data-state');
  rig.end.textContent = '';
  runs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.run === kind)));
  const moveTo = (n: HTMLElement, jump = false) => {
    const f = rig.flow.getBoundingClientRect(), b = n.getBoundingClientRect();
    rig.packet.style.transition = jump || reduced ? 'none' : '';
    rig.packet.style.transform = `translate(${b.left - f.left}px, ${b.top - f.top}px) translateY(-50%)`;
  };
  rig.packet.textContent = r.packet;
  rig.packet.dataset.kind = 'ok';
  moveTo(nodes[0], true);
  rig.packet.style.opacity = '1';
  for (let k = 0; k < r.log.length; k++) {
    moveTo(nodes[k], k === 0);
    await wait(k ? 330 : 150);
    if (!alive()) return false;
    nodes[k].dataset.state = 'busy';
    nodes[k].querySelector('span')!.textContent = r.log[k];
    await wait(k === s.check ? 900 : 480);
    if (!alive()) return false;
    const stop = kind === 'bad' && k === s.check;
    nodes[k].dataset.state = stop ? 'stop' : 'ok';
    if (stop) {
      stage?.glitch(0.5);
      rig.packet.dataset.kind = 'bad';
      await wait(450);
      if (!alive()) return false;
      moveTo(rig.caught);
      rig.caught.dataset.state = 'stop';
      await wait(350);
    }
  }
  if (!alive()) return false;
  void stream(rig.end, r.end);
  return true;
}
/** The first time you arrive it shows both: one that works, then one that should not get through. */
async function demo() {
  if (!(await run('good'))) return;
  const id = runId;
  await wait(2600);
  if (id === runId && scene === 'services') void run('bad');
}
$$('[data-service]').forEach((b, i) =>
  b.addEventListener('click', () => {
    showService(i);
    void demo();
  }),
);
runs.forEach((b) => b.addEventListener('click', () => void run(b.dataset.run as 'good' | 'bad')));
showService(0);
addEventListener('resize', () => (rig.packet.style.opacity = '0'));

/* ------------------------------------------------------------ timeline */
const yearEl = $('[data-year]'), moments = $$('[data-moment]'), ticks = $$('.ruler button');
let moment = -1;
async function showMoment(i: number) {
  if (i === moment) return;
  moment = i;
  moments.forEach((m, k) => m.classList.toggle('on', k === i));
  ticks.forEach((t, k) => (k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
  const to = years[i].y;
  yearEl.style.setProperty('--chars', String(Math.max(4, to.length)));
  for (let n = 0; n < (reduced ? 0 : 9); n++) {
    if (moment !== i) return;
    yearEl.textContent = [...to].map((c, k) => (n > 3 + k * 1.5 ? c : noise())).join('');
    await wait(38);
  }
  if (moment === i) yearEl.textContent = to;
}

/* ------------------------------------------------------------ drawers */
const drawers = $$('.bench h3 button');
drawers.forEach((b) =>
  b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    drawers.forEach((d) => d.setAttribute('aria-expanded', String(open && d === b)));
    if (stage && open) {
      stage.state.talk = 1; // it reads the label out
      setTimeout(() => stage && (stage.state.talk = 0), 900);
    }
  }),
);

const NOTES: Record<string, string> = { chat: 'memory damaged', about: 'memory 20%', work: 'memory 45%', services: 'memory 60%', years: 'memory 80%', bench: 'memory 95%', contact: 'memory restored' };
let scene = '';
function tick(now: number) {
  lenis.raf(now);
  requestAnimationFrame(tick);
  const u = lenis.scroll / innerHeight;
  if (stage) stage.state.u = u;
  const next = sceneAt(u);
  if (next !== scene) {
    scene = next;
    document.body.dataset.scene = scene;
    if (NOTES[scene]) note.textContent = NOTES[scene];
    $$('.top nav a').forEach((a) => (a.getAttribute('href') === `#${scene}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    if (scene === 'about') setTimeout(() => scene === 'about' && void tell(Math.max(0, told)), reduced ? 0 : 350);
    if (scene === 'services' && !shown) {
      shown = true;
      void demo();
    }
    else if (!busy && stage) stage.state.talk = 0;
  }
  if (scene === 'years') void showMoment(Math.min(years.length - 1, Math.max(0, Math.round((u - AT.years) / YEAR_STEP))));
  if (u > 0.08 !== docked) {
    docked = !docked;
    openDock = false;
    place();
  }
}

/* ------------------------------------------------------------ start */
async function boot() {
  const nameEl = $('[data-name]'), name = nameEl.textContent!;
  await Promise.all(['900 60px "Doto Variable"', '20px "Fragment Mono"'].map((f) => document.fonts.load(f))).catch(() => {});
  try {
    stage = await createStage($<HTMLCanvasElement>('#stage'), RAIN, reduced);
  } catch (e) {
    console.error(e);
  }
  place();
  chat.classList.add('placed');
  addEventListener('resize', place);
  stage?.onFrame(() => {
    if (!docked) place();
    if (scene === 'work' && !isTall()) {
      screens.forEach((a, i) => (a.style.transform = stage!.wallMatrix(i, 346, 193)));
      $('.work').style.opacity = String(Math.max(0, 1 - stage!.state.dive * 2.2));
    }
  });
  const hash = location.hash.slice(1);
  const back = sessionStorage.getItem('lab-return') ?? (hash in AT ? String(AT[hash as keyof typeof AT]) : null);
  sessionStorage.removeItem('lab-return');
  if (back) lenis.scrollTo(parseFloat(back) * innerHeight, { immediate: true, force: true });
  requestAnimationFrame(tick);

  // the name condenses out of noise
  if (!reduced) {
    const t0 = performance.now();
    await new Promise<void>((done) => {
      const f = (now: number) => {
        const t = (now - t0) / (isTall() ? 900 : 1500);
        nameEl.textContent = [...name].map((c, i) => (c === ' ' ? ' ' : t > 0.25 + (i / name.length) * 0.7 ? c : noise())).join('');
        if (t < 1) requestAnimationFrame(f);
        else done();
      };
      requestAnimationFrame(f);
    });
    if (!isTall()) stage?.glitch(1);
  }
  nameEl.textContent = name;
  await answer({ text: `I'm ${bot.name}, the assistant he built for this lab. Most of my memory is gone, but the part about him still works. Ask me something.` });
}
void boot();
