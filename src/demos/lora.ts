// LoRA rank explorer. Every number is a measured result from LoRa/results/rank_sweep.csv.
import { h, s, fmt } from './ui';

const TOTAL = 124_439_808;
const BASELINE = 59.15;
const NOISE = 0.45;
const SWEEP = [
  { r: 1, params: 101_376, ppl: 36.44 },
  { r: 2, params: 202_752, ppl: 35.87 },
  { r: 4, params: 405_504, ppl: 35.93 },
  { r: 8, params: 811_008, ppl: 35.77 },
  { r: 16, params: 1_622_016, ppl: 35.65 },
  { r: 32, params: 3_244_032, ppl: 35.71 },
];

export function mount(root: HTMLElement) {
  root.innerHTML = '';
  const range = h('input', {
    type: 'range',
    min: 0,
    max: SWEEP.length - 1,
    step: 1,
    value: 2,
    class: 'd-range',
    'aria-label': 'LoRA rank',
  }) as HTMLInputElement;
  const rankOut = h('span', { class: 'd-big' });
  const params = h('strong');
  const pct = h('strong');
  const ppl = h('strong');
  const delta = h('strong');

  const left = h(
    'div',
    { class: 'd-pane' },
    h('h3', { text: 'Rank r' }),
    rankOut,
    h('div', { style: 'margin:16px 0 18px' }, range),
    h('div', { class: 'd-stat' }, h('span', { text: 'Trainable weights' }), params),
    h('div', { class: 'd-stat' }, h('span', { text: 'Share of GPT-2 (124.4M)' }), pct),
    h('div', { class: 'd-stat' }, h('span', { text: 'Validation perplexity (WikiText-2)' }), ppl),
    h('div', { class: 'd-stat' }, h('span', { text: 'vs. frozen baseline 59.15' }), delta),
  );

  // matrices: W (frozen) + B·A (trained), widths scale with r
  const mat = s('svg', { viewBox: '0 0 440 220', class: 'd-svg', role: 'img', 'aria-label': 'W plus B times A, scaled by rank' });
  const W = 150;
  mat.append(
    s('rect', { x: 10, y: 40, width: W, height: W, fill: 'none', stroke: '#d4f5e1', 'stroke-width': 1.5 }),
    s('text', { x: 10, y: 30 }, 'W₀  frozen  768 × 2304'),
  );
  for (let i = 0; i < 90; i++) {
    mat.append(s('rect', { x: 12 + Math.random() * (W - 4), y: 42 + Math.random() * (W - 4), width: 2, height: 2, fill: '#d4f5e1', opacity: 0.25 + Math.random() * 0.6 }));
  }
  mat.append(s('text', { x: 172, y: 122, 'font-size': 22 }, '+'));
  const B = s('rect', { x: 200, y: 40, height: W, fill: '#3dff8a' });
  const A = s('rect', { x: 200, height: 4, fill: '#3dff8a' });
  const lb = s('text', { x: 200, y: 30 }, 'B');
  const la = s('text', { x: 200, y: 30 }, 'A');
  mat.append(B, A, lb, la);

  // chart: perplexity against rank, with the baseline and the run-to-run noise band
  const chart = s('svg', { viewBox: '0 0 360 220', class: 'd-svg', role: 'img', 'aria-label': 'Perplexity against rank' });
  const x = (i: number) => 40 + i * 58;
  const y = (p: number) => 20 + ((62 - p) / (62 - 32)) * 170;
  const best = Math.min(...SWEEP.map((d) => d.ppl));
  chart.append(
    s('rect', { x: 34, y: y(best + NOISE), width: 312, height: y(best - NOISE) - y(best + NOISE) + 0.01, fill: '#3dff8a', opacity: 0.14 }),
    s('line', { x1: 34, x2: 346, y1: y(BASELINE), y2: y(BASELINE), stroke: '#d4f5e1', 'stroke-dasharray': '4 4' }),
    s('text', { x: 346, y: y(BASELINE) - 6, 'text-anchor': 'end' }, 'baseline 59.15'),
    s('text', { x: 346, y: y(best - NOISE) + 16, 'text-anchor': 'end', fill: '#3dff8a' }, '± 0.45 noise floor'),
    s('line', { x1: 34, x2: 346, y1: 196, y2: 196, stroke: '#d4f5e1' }),
  );
  const path = SWEEP.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.ppl)}`).join(' ');
  chart.append(s('path', { d: path, fill: 'none', stroke: '#d4f5e1', 'stroke-width': 1.5 }));
  const dots = SWEEP.map((d, i) => {
    chart.append(s('text', { x: x(i), y: 212, 'text-anchor': 'middle' }, `r=${d.r}`));
    const c = s('circle', { cx: x(i), cy: y(d.ppl), r: 4, fill: '#05130b', stroke: '#d4f5e1', 'stroke-width': 1.5 });
    chart.append(c);
    return c;
  });

  const right = h('div', { class: 'd-pane' }, h('h3', { text: 'ΔW = B·A' }), mat, h('h3', { text: 'Perplexity by rank', style: 'margin-top:18px' }), chart);

  const update = () => {
    const i = Number(range.value);
    const d = SWEEP[i];
    rankOut.textContent = String(d.r);
    range.setAttribute('aria-valuetext', `rank ${d.r}`);
    params.textContent = fmt(d.params);
    pct.textContent = `${((d.params / TOTAL) * 100).toFixed(2)}%`;
    ppl.textContent = d.ppl.toFixed(2);
    delta.textContent = `−${(((BASELINE - d.ppl) / BASELINE) * 100).toFixed(1)}%`;
    const bw = 3 + d.r * 1.6;
    B.setAttribute('width', String(bw));
    A.setAttribute('width', String(W));
    A.setAttribute('x', String(200 + bw + 10));
    A.setAttribute('y', '40');
    A.setAttribute('height', String(bw));
    la.setAttribute('x', String(200 + bw + 10));
    dots.forEach((c, j) => {
      c.setAttribute('fill', j === i ? '#3dff8a' : '#05130b');
      c.setAttribute('r', j === i ? '6' : '4');
    });
  };
  range.addEventListener('input', update);
  update();

  root.append(h('div', { class: 'd-split' }, left, right));
  return () => {
    root.innerHTML = '';
  };
}
