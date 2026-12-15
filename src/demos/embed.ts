// Nearest-neighbour face matching, flattened to 2D. Drag the query face (or use arrow keys).
import { h, reduced } from './ui';

type Student = { id: string; cx: number; cy: number; thr: number; pts: [number, number][] };

function rng(seed: number) {
  let a = seed;
  return () => ((a = (a * 16807) % 2147483647) / 2147483647);
}

export function mount(root: HTMLElement) {
  root.innerHTML = '';
  const r = rng(77);
  const g = () => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-6))) * Math.cos(2 * Math.PI * r());
  const students: Student[] = [];
  for (let i = 0; i < 9; i++) {
    let cx = 0, cy = 0, tries = 0;
    do {
      cx = 0.12 + r() * 0.76;
      cy = 0.14 + r() * 0.72;
    } while (tries++ < 300 && students.some((s) => Math.hypot(s.cx - cx, s.cy - cy) < 0.24));
    const spread = 0.022 + r() * 0.02;
    const pts: [number, number][] = Array.from({ length: 14 }, () => [cx + g() * spread, cy + g() * spread]);
    students.push({ id: `Student ${String(i + 1).padStart(2, '0')}`, cx, cy, thr: 0.065 + r() * 0.03, pts });
  }
  const q = { x: 0.5, y: 0.5 };

  const canvas = h('canvas', {
    class: 'd-canvas',
    tabindex: 0,
    role: 'application',
    'aria-label': 'Embedding space. Drag the red query face, or use the arrow keys to move it.',
  }) as HTMLCanvasElement;
  const status = h('div', { class: 'd-status', 'aria-live': 'polite' });
  const drop = h('button', { class: 'btn btn--ghost', type: 'button', text: 'New frame from the camera' });
  const bar = h('div', { class: 'd-bar' }, h('span', { class: 'mono grow', text: '9 enrolled students · 14 embeddings each · per-student thresholds' }), drop);
  root.append(h('div', { class: 'd-wrap' }, bar, canvas, status));

  const ctx = canvas.getContext('2d')!;
  let W = 0, H = 0;
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = Math.round(Math.min(520, Math.max(320, W * 0.5)));
    canvas.style.height = `${H}px`;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  };

  function nearest() {
    let best = students[0], bd = Infinity;
    for (const s of students) {
      const d = Math.hypot(s.cx - q.x, (s.cy - q.y) * (H / W));
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return { s: best, d: bd };
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const { s: n, d } = nearest();
    const match = d < n.thr;
    for (const s of students) {
      const near = s === n;
      ctx.fillStyle = near && match ? '#3dff8a' : '#d4f5e1';
      for (const [x, y] of s.pts) {
        ctx.globalAlpha = near ? 0.95 : 0.55;
        ctx.beginPath();
        ctx.arc(x * W, y * H, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.font = '11px "Fragment Mono", monospace';
      ctx.fillStyle = '#8fb8a1';
      ctx.fillText(s.id, s.cx * W - 26, s.cy * H - 34);
    }
    // threshold ring of the nearest student
    ctx.strokeStyle = match ? '#3dff8a' : '#d4f5e1';
    ctx.setLineDash(match ? [] : [5, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(n.cx * W, n.cy * H, n.thr * W, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // line to the centroid
    ctx.strokeStyle = '#d4f5e1';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(q.x * W, q.y * H);
    ctx.lineTo(n.cx * W, n.cy * H);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // query face
    ctx.fillStyle = '#3dff8a';
    ctx.strokeStyle = '#d4f5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(q.x * W, q.y * H, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const dist = (d / n.thr) * 0.6;
    status.className = `d-status${match ? ' hot' : ''}`;
    status.textContent = match
      ? `Recognised: ${n.id} · distance ${dist.toFixed(2)} < threshold 0.60 → marked present, email sent`
      : `Unknown face · nearest is ${n.id} at ${dist.toFixed(2)} > threshold 0.60 → not marked`;
  }

  let dragging = false;
  const toQ = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    q.x = Math.min(0.98, Math.max(0.02, (e.clientX - b.left) / b.width));
    q.y = Math.min(0.97, Math.max(0.03, (e.clientY - b.top) / b.height));
    draw();
  };
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    toQ(e);
  });
  canvas.addEventListener('pointermove', (e) => dragging && toQ(e));
  canvas.addEventListener('pointerup', () => (dragging = false));
  canvas.addEventListener('keydown', (e) => {
    const k = 0.02;
    if (e.key === 'ArrowLeft') q.x -= k;
    else if (e.key === 'ArrowRight') q.x += k;
    else if (e.key === 'ArrowUp') q.y -= k;
    else if (e.key === 'ArrowDown') q.y += k;
    else return;
    e.preventDefault();
    q.x = Math.min(0.98, Math.max(0.02, q.x));
    q.y = Math.min(0.97, Math.max(0.03, q.y));
    draw();
  });

  let anim = 0;
  drop.addEventListener('click', () => {
    // a new face: usually near someone enrolled, sometimes a stranger
    const s = students[Math.floor(Math.random() * students.length)];
    const stranger = Math.random() < 0.3;
    const tx = stranger ? 0.1 + Math.random() * 0.8 : s.cx + (Math.random() - 0.5) * 0.06;
    const ty = stranger ? 0.1 + Math.random() * 0.8 : s.cy + (Math.random() - 0.5) * 0.06;
    cancelAnimationFrame(anim);
    if (reduced()) {
      q.x = tx;
      q.y = ty;
      draw();
      return;
    }
    const sx = q.x, sy = q.y, t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / 600);
      const e = 1 - Math.pow(1 - t, 3);
      q.x = sx + (tx - sx) * e;
      q.y = sy + (ty - sy) * e;
      draw();
      if (t < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  });

  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  size();
  return () => {
    ro.disconnect();
    cancelAnimationFrame(anim);
    root.innerHTML = '';
  };
}
