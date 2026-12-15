// Six stages, two mandatory human checkpoints. Candidates are invented for the demo.
import { h, sleep, token, reduced } from './ui';

type Cand = { id: string; must: boolean; years: number; note: string; fit: number };
const CANDS: Cand[] = [
  { id: 'Candidate A', must: true, years: 3, note: 'Built two RAG systems; strong eval writing.', fit: 0.86 },
  { id: 'Candidate B', must: false, years: 6, note: 'Strong backend, no Python ML.', fit: 0.41 },
  { id: 'Candidate C', must: true, years: 1, note: 'Fine-tuning projects, thin production record.', fit: 0.63 },
  { id: 'Candidate D', must: true, years: 4, note: 'Shipped agent tooling at a startup.', fit: 0.81 },
  { id: 'Candidate E', must: false, years: 2, note: 'Data analyst, SQL heavy.', fit: 0.35 },
  { id: 'Candidate F', must: true, years: 2, note: 'Computer vision in production.', fit: 0.7 },
  { id: 'Candidate G', must: true, years: 5, note: 'Search relevance and ranking.', fit: 0.77 },
  { id: 'Candidate H', must: false, years: 1, note: 'Front-end focused.', fit: 0.22 },
  { id: 'Candidate I', must: true, years: 3, note: 'LangGraph contributor.', fit: 0.74 },
  { id: 'Candidate J', must: false, years: 8, note: 'Manager track, no hands-on ML.', fit: 0.3 },
];
const STAGES = ['Ingest', 'Parse', 'Screen', 'Rank', 'Summarise', 'Recommend'];
const CHECK_AFTER = [2, 4]; // human checkpoints after Screen and after Summarise

export function mount(root: HTMLElement) {
  root.innerHTML = '';
  let tk = token();

  const stageEls: HTMLElement[] = [];
  const counts: HTMLElement[] = [];
  const row = h('ol', { class: 'f-row' });
  STAGES.forEach((name, i) => {
    const count = h('span', { class: 'mono f-count', text: '–' });
    counts.push(count);
    const li = h('li', { class: 'f-stage' }, h('span', { class: 'mono', text: String(i + 1) }), h('strong', { text: name }), count);
    stageEls.push(li);
    row.append(li);
    if (CHECK_AFTER.includes(i)) row.append(h('li', { class: 'f-check', 'aria-label': 'Human checkpoint' }, h('span', { class: 'mono', text: 'HUMAN' })));
  });
  const checks = Array.from(row.querySelectorAll<HTMLElement>('.f-check'));

  const stage = h('div', { class: 'd-pane f-body' });
  const status = h('div', { class: 'd-status', 'aria-live': 'polite', text: 'Ten applications waiting.' });
  const run = h('button', { class: 'btn', type: 'button', text: 'Run the hiring pipeline' }) as HTMLButtonElement;
  const decisions = h('span', { class: 'mono', text: 'decisions made by the agent: 0' });
  root.append(h('div', { class: 'd-wrap' }, h('div', { class: 'd-bar' }, run, h('span', { class: 'grow' }), decisions), h('div', { class: 'd-pane' }, row), stage, status));

  const set = (i: number, n: number | null) => {
    stageEls.forEach((el, j) => el.classList.toggle('on', j === i));
    if (n !== null) counts[i].textContent = String(n);
  };
  const wait = (ms: number) => sleep(reduced() ? 0 : ms);

  function gate(idx: number, title: string, list: Cand[], allowEdit: boolean, labels: [string, string]) {
    return new Promise<Cand[] | null>((resolve) => {
      checks.forEach((c, j) => c.classList.toggle('on', j === idx));
      status.className = 'd-status hot';
      status.textContent = `Checkpoint ${idx + 1}: the pipeline is paused. Only you can move it on.`;
      stage.innerHTML = '';
      const boxes: [Cand, HTMLInputElement][] = [];
      const ul = h('ul', { class: 'f-list' });
      for (const c of list) {
        const box = h('input', { type: 'checkbox', checked: true, disabled: !allowEdit }) as HTMLInputElement;
        boxes.push([c, box]);
        ul.append(h('li', {}, h('label', {}, box, ' ', h('strong', { text: c.id }), h('span', { class: 'mono', text: ` fit ${c.fit.toFixed(2)} · ${c.years} yrs` }), h('br'), h('span', { text: `Agent note: ${c.note}` }))));
      }
      const ok = h('button', { class: 'btn', type: 'button', text: labels[0] });
      const back = h('button', { class: 'btn btn--ghost', type: 'button', text: labels[1], style: 'margin-left:6px' });
      ok.addEventListener('click', () => resolve(boxes.filter(([, b]) => b.checked).map(([c]) => c)));
      back.addEventListener('click', () => resolve(null));
      stage.append(h('h3', { text: title }), ul, h('div', { style: 'margin-top:12px' }, ok, back));
      ok.focus();
    });
  }

  run.addEventListener('click', async () => {
    tk.cancel();
    tk = token();
    const t = tk;
    run.disabled = true;
    counts.forEach((c) => (c.textContent = '–'));
    checks.forEach((c) => c.classList.remove('on', 'passed'));
    status.className = 'd-status';
    stage.innerHTML = '';

    set(0, CANDS.length);
    status.textContent = 'Ingesting 10 résumés.';
    await wait(700);
    set(1, CANDS.length);
    status.textContent = 'Parsing into structured fields: skills, years, projects.';
    await wait(700);
    const screened = CANDS.filter((c) => c.must);
    set(2, screened.length);
    status.textContent = `Screening on must-haves: ${screened.length} of 10 pass. The agent proposes a shortlist.`;
    await wait(800);
    if (!t.alive()) return;

    const shortlist = await gate(0, 'Approve the shortlist (untick anyone you disagree with)', screened, true, ['Approve shortlist', 'Send back']);
    if (!t.alive()) return;
    checks[0].classList.remove('on');
    if (!shortlist || shortlist.length === 0) {
      status.className = 'd-status';
      status.textContent = 'Sent back. The pipeline stops here, and nothing moves without a person.';
      stage.innerHTML = '';
      run.disabled = false;
      return;
    }
    checks[0].classList.add('passed');
    status.className = 'd-status';
    const ranked = [...shortlist].sort((a, b) => b.fit - a.fit);
    set(3, ranked.length);
    status.textContent = 'Ranking the approved shortlist.';
    stage.innerHTML = '';
    await wait(800);
    const top = ranked.slice(0, 3);
    set(4, top.length);
    status.textContent = 'Summarising the top 3 for the hiring manager.';
    await wait(800);
    if (!t.alive()) return;

    const rec = await gate(1, 'Review the recommendation', top, false, ['Approve recommendation', 'Reject']);
    if (!t.alive()) return;
    checks[1].classList.remove('on');
    if (!rec) {
      status.className = 'd-status';
      status.textContent = 'Rejected. The agent does not get to argue: it logs the reason and stops.';
      stage.innerHTML = '';
      run.disabled = false;
      return;
    }
    checks[1].classList.add('passed');
    set(5, rec.length);
    stage.innerHTML = '';
    stage.append(h('p', { text: `Recommendation sent: interview ${rec.map((c) => c.id).join(', ')}. The hiring decision itself stays with people.` }));
    status.className = 'd-status';
    status.textContent = 'Done. Two checkpoints, both passed by you.';
    run.disabled = false;
  });

  return () => {
    tk.cancel();
    root.innerHTML = '';
  };
}
