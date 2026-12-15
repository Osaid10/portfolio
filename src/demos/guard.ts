// A simplified re-creation of AICOS's evidence guard: every claim in a model draft must trace to
// the ledger of verified facts, or the deterministic renderer refuses to print.
import { h, sleep, token, reduced } from './ui';

const LEDGER = [
  { id: 'L1', text: 'BS Artificial Intelligence, GIKI, 2022–2026' },
  { id: 'L2', text: 'LoRA from scratch: perplexity 59.15 → 36.04 (−39%)' },
  { id: 'L3', text: 'Smart Attendance: ~94% recognition, ~150 students' },
  { id: 'L4', text: 'Agentic AI Intern, Mercurial Minds, Jul–Sep 2026' },
  { id: 'L5', text: 'Skills: Python, PyTorch, LangGraph, RAG' },
];

type Claim = { text: string; ok: boolean; ref?: string; why?: string };
const DRAFT: Claim[] = [
  { text: 'Graduated in Artificial Intelligence from GIKI in 2026.', ok: true, ref: 'L1' },
  { text: 'Cut GPT-2 validation perplexity by 39% with a hand-written LoRA.', ok: true, ref: 'L2' },
  { text: 'Led a team of 12 engineers at Mercurial Minds.', ok: false, why: 'no ledger entry supports “led a team of 12”' },
  { text: 'Built face recognition reaching 99% accuracy.', ok: false, ref: 'L3', why: 'number contradicts ledger L3 (~94%)' },
  { text: 'Agentic AI internship at Mercurial Minds, 2026.', ok: true, ref: 'L4' },
  { text: 'Deep production experience with Kubernetes.', ok: false, why: 'no ledger entry mentions Kubernetes' },
  { text: 'Builds agents in Python with LangGraph.', ok: true, ref: 'L5' },
];

export function mount(root: HTMLElement) {
  root.innerHTML = '';
  let tk = token();

  const ledgerEls = new Map<string, HTMLElement>();
  const ledger = h(
    'ol',
    { class: 'g-ledger' },
    ...LEDGER.map((l) => {
      const li = h('li', {}, h('span', { class: 'mono', text: l.id }), ' ', l.text);
      ledgerEls.set(l.id, li);
      return li;
    }),
  );
  const claimEls = DRAFT.map((c) => h('li', { class: 'g-claim' }, h('span', { class: 'g-mark mono', text: '·' }), h('span', { class: 'g-text', text: c.text }), h('span', { class: 'g-why mono' })));
  const draft = h('ol', { class: 'g-draft' }, ...claimEls);
  const status = h('div', { class: 'd-status', 'aria-live': 'polite', text: 'Model draft received as structured JSON. Not yet checked.' });
  const run = h('button', { class: 'btn', type: 'button', text: 'Run the evidence guard' }) as HTMLButtonElement;
  const render = h('button', { class: 'btn btn--ghost', type: 'button', text: 'Drop blocked claims & render', disabled: true }) as HTMLButtonElement;
  const reset = h('button', { class: 'btn btn--ghost', type: 'button', text: 'Reset' });
  const out = h('div', { class: 'g-out', hidden: true });

  const bar = h('div', { class: 'd-bar' }, run, render, h('span', { class: 'grow' }), reset);
  const split = h(
    'div',
    { class: 'd-split' },
    h('div', { class: 'd-pane' }, h('h4', { text: 'Model draft (résumé lines)' }), draft, out),
    h('div', { class: 'd-pane' }, h('h4', { text: 'Ledger of verified facts' }), ledger),
  );
  root.append(h('div', { class: 'd-wrap' }, bar, split, status));

  const clear = () => {
    claimEls.forEach((el) => {
      el.className = 'g-claim';
      el.querySelector('.g-mark')!.textContent = '·';
      el.querySelector('.g-why')!.textContent = '';
      el.hidden = false;
    });
    ledgerEls.forEach((el) => el.classList.remove('lit'));
    out.hidden = true;
    out.innerHTML = '';
    render.disabled = true;
    run.disabled = false;
    status.className = 'd-status';
    status.textContent = 'Model draft received as structured JSON. Not yet checked.';
  };

  run.addEventListener('click', async () => {
    tk.cancel();
    tk = token();
    const t = tk;
    clear();
    run.disabled = true;
    let blocked = 0;
    for (let i = 0; i < DRAFT.length; i++) {
      const c = DRAFT[i];
      const el = claimEls[i];
      el.classList.add('checking');
      status.textContent = `Checking claim ${i + 1} of ${DRAFT.length} against the ledger…`;
      if (c.ref) ledgerEls.get(c.ref)!.classList.add('lit');
      await sleep(reduced() ? 0 : 520);
      if (!t.alive()) return;
      el.classList.remove('checking');
      if (c.ref) ledgerEls.get(c.ref)!.classList.remove('lit');
      if (c.ok) {
        el.classList.add('pass');
        el.querySelector('.g-mark')!.textContent = '✓';
        el.querySelector('.g-why')!.textContent = `← ${c.ref}`;
      } else {
        blocked++;
        el.classList.add('fail');
        el.querySelector('.g-mark')!.textContent = '✕';
        el.querySelector('.g-why')!.textContent = c.why!;
      }
    }
    status.className = 'd-status hot';
    status.textContent = `${blocked} claims blocked. The renderer will not print a document that contains them.`;
    render.disabled = false;
  });

  render.addEventListener('click', () => {
    claimEls.forEach((el, i) => (el.hidden = !DRAFT[i].ok));
    out.hidden = false;
    out.append(h('p', { class: 'mono', text: '→ cv.pdf and cv.docx rendered deterministically from 4 verified lines.' }));
    render.disabled = true;
    status.className = 'd-status';
    status.textContent = 'Rendered. Every line on the page traces back to the ledger.';
  });
  reset.addEventListener('click', () => {
    tk.cancel();
    clear();
  });

  return () => {
    tk.cancel();
    root.innerHTML = '';
  };
}
