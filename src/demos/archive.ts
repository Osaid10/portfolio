// A miniature multimodal retrieval toy: text chunks and images in one shared space, top-k wins.
// The archive below is invented for the demo; the real one had 13,933 chunks and 4,253 images.
import { h, reduced } from './ui';

type Item = { id: string; kind: 'text' | 'image'; title: string; tags: string[]; motif?: 'people' | 'map' | 'aerial' | 'hall' | 'track' };
const ITEMS: Item[] = [
  { id: 't1', kind: 'text', title: 'Convocation 2014: degrees conferred in the main auditorium, followed by a procession.', tags: ['convocation', 'ceremony', '2014'] },
  { id: 'i1', kind: 'image', title: 'Convocation procession, 2014', tags: ['convocation', 'photo', 'ceremony', 'people'], motif: 'people' },
  { id: 't2', kind: 'text', title: 'Admission requires the entry test, followed by a merit list and interviews.', tags: ['admission', 'test'] },
  { id: 'i2', kind: 'image', title: 'Campus map: faculty blocks A–F', tags: ['map', 'campus', 'faculty'], motif: 'map' },
  { id: 't3', kind: 'text', title: 'Hostel allocation for first-year students is by merit rank.', tags: ['hostel', 'admission'] },
  { id: 'i3', kind: 'image', title: 'Faculty group photograph, 1990s', tags: ['faculty', 'photo', 'history', 'people'], motif: 'people' },
  { id: 't4', kind: 'text', title: 'The computer science faculty was established in the early 1990s with six members.', tags: ['faculty', 'history'] },
  { id: 'i4', kind: 'image', title: 'Aerial view of the campus and the lake', tags: ['campus', 'photo', 'map'], motif: 'aerial' },
  { id: 't5', kind: 'text', title: 'Undergraduate fee structure and need-based scholarships.', tags: ['admission', 'fees'] },
  { id: 'i5', kind: 'image', title: 'Sports gala, track finals', tags: ['sports', 'photo', 'people'], motif: 'track' },
  { id: 't6', kind: 'text', title: 'Directions from the main gate to the academic blocks.', tags: ['map', 'campus'] },
  { id: 'i6', kind: 'image', title: 'Library reading hall', tags: ['library', 'photo'], motif: 'hall' },
  { id: 't7', kind: 'text', title: 'Convocation dress code and guest passes.', tags: ['convocation', 'ceremony'] },
  { id: 't8', kind: 'text', title: 'Library hours and how to request archive material.', tags: ['library'] },
  { id: 'i7', kind: 'image', title: 'Admissions open day, 2019', tags: ['admission', 'photo', 'people'], motif: 'people' },
  { id: 't9', kind: 'text', title: 'Founding faculty members and their departments.', tags: ['faculty', 'history', 'people'] },
];

const QUERIES = [
  { q: 'Photos from convocation', tags: ['convocation', 'photo', 'ceremony'], a: 'Convocation is held in the main auditorium and ends with a procession; here is the 2014 procession.' },
  { q: 'How do admissions work?', tags: ['admission', 'test'], a: 'Applicants sit the entry test, then a merit list and interviews decide admission; hostels follow merit rank.' },
  { q: 'Where are the faculty blocks?', tags: ['map', 'campus', 'faculty'], a: 'Blocks A–F sit past the main gate; the campus map and the aerial view show the route.' },
  { q: 'Who were the first faculty?', tags: ['faculty', 'history', 'people'], a: 'The faculty began in the early 1990s with six members; a group photograph from that decade survives.' },
];

function score(item: Item, tags: string[]) {
  const overlap = item.tags.filter((t) => tags.includes(t)).length;
  const base = overlap / Math.sqrt(item.tags.length * tags.length);
  const jitter = ((item.id.charCodeAt(1) * 37) % 17) / 400;
  return Math.min(0.97, 0.18 + base * 0.72 + jitter);
}

function thumb(motif: Item['motif'], seed: number) {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 110;
  const x = c.getContext('2d')!;
  let a = seed * 97 + 13;
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  x.fillStyle = '#05130b';
  x.fillRect(0, 0, 160, 110);
  x.fillStyle = '#d4f5e1';
  const dot = (px: number, py: number, s = 1.6) => x.fillRect(px, py, s, s);
  for (let i = 0; i < 500; i++) if (r() < 0.35) dot(r() * 160, 70 + r() * 40);
  if (motif === 'people')
    for (let i = 0; i < 7; i++) {
      const px = 14 + i * 21, py = 52 + r() * 6;
      x.beginPath();
      x.arc(px, py, 6, 0, Math.PI * 2);
      x.fill();
      x.fillRect(px - 6, py + 7, 12, 30);
    }
  if (motif === 'map') {
    x.strokeStyle = '#d4f5e1';
    for (let i = 0; i < 6; i++) x.strokeRect(12 + (i % 3) * 48, 12 + Math.floor(i / 3) * 44, 36, 30);
    x.fillStyle = '#3dff8a';
    x.fillRect(60, 56, 36, 30);
  }
  if (motif === 'aerial') {
    x.beginPath();
    x.ellipse(100, 50, 40, 22, 0.3, 0, Math.PI * 2);
    x.fill();
    for (let i = 0; i < 300; i++) dot(r() * 160, r() * 60, 1.2);
  }
  if (motif === 'hall')
    for (let i = 0; i < 5; i++) {
      x.beginPath();
      x.arc(18 + i * 31, 60, 12, Math.PI, 0);
      x.lineTo(30 + i * 31, 100);
      x.lineTo(6 + i * 31, 100);
      x.fill();
    }
  if (motif === 'track') {
    x.strokeStyle = '#d4f5e1';
    for (let i = 0; i < 5; i++) {
      x.beginPath();
      x.moveTo(0, 40 + i * 12);
      x.lineTo(160, 30 + i * 14);
      x.stroke();
    }
  }
  c.className = 'a-thumb';
  c.setAttribute('aria-hidden', 'true');
  return c;
}

export function mount(root: HTMLElement) {
  root.innerHTML = '';
  const tiles = new Map<string, HTMLElement>();
  const grid = h(
    'ol',
    { class: 'a-grid' },
    ...ITEMS.map((it, i) => {
      const li = h(
        'li',
        { class: `a-tile a-${it.kind}` },
        it.kind === 'image' ? thumb(it.motif, i + 1) : h('p', { class: 'a-snip', text: it.title }),
        h('span', { class: 'a-cap mono', text: it.kind === 'image' ? `image · ${it.title}` : 'text chunk' }),
        h('span', { class: 'a-score mono' }),
      );
      tiles.set(it.id, li);
      return li;
    }),
  );
  const answer = h('div', { class: 'd-status', 'aria-live': 'polite', text: 'Pick a question. Both text and images are candidates.' });
  const bar = h('div', { class: 'd-bar' });
  const buttons = QUERIES.map((q) => {
    const b = h('button', { class: 'btn btn--ghost', type: 'button', text: q.q, 'aria-pressed': 'false' });
    b.addEventListener('click', () => ask(q, b));
    return b;
  });
  bar.append(...buttons);
  root.append(h('div', { class: 'd-wrap' }, bar, h('div', { class: 'd-pane' }, grid), answer));

  function ask(q: (typeof QUERIES)[number], btn: HTMLElement) {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    const ranked = ITEMS.map((it) => ({ it, s: score(it, q.tags) })).sort((a, b) => b.s - a.s);
    const top = new Set(ranked.slice(0, 4).map((r) => r.it.id));
    ranked.forEach(({ it, s }, rank) => {
      const el = tiles.get(it.id)!;
      el.style.setProperty('--s', String(s));
      el.classList.toggle('top', top.has(it.id));
      el.querySelector('.a-score')!.textContent = top.has(it.id) ? `#${rank + 1} · ${s.toFixed(2)}` : s.toFixed(2);
      el.style.transitionDelay = reduced() ? '0ms' : `${rank * 35}ms`;
    });
    const cites = ranked
      .slice(0, 4)
      .map((r, i) => `[${i + 1}] ${r.it.kind === 'image' ? 'img' : 'txt'}`)
      .join(' ');
    answer.textContent = `Local vision model (simulated): ${q.a}  ${cites}`;
  }

  return () => {
    root.innerHTML = '';
  };
}
