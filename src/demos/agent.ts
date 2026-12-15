// A scripted simulation of the onboarding agent graph. High-risk actions wait for a human.
import { h, s, sleep, token, reduced } from './ui';

const NODES: Record<string, [number, number, string]> = {
  hire: [60, 60, 'new hire'],
  coord: [200, 60, 'coordinator'],
  policy: [340, 20, 'policy RAG'],
  tasks: [340, 100, 'task status'],
  exec: [480, 60, 'executor'],
  human: [610, 60, 'human approval'],
};
const EDGES = [
  ['hire', 'coord'], ['coord', 'policy'], ['coord', 'tasks'], ['policy', 'exec'], ['tasks', 'exec'], ['exec', 'human'],
];

type Step = { node: string; text: string; approve?: string; done?: number };
const SCRIPT: Step[] = [
  { node: 'hire', text: 'EMP-031 created: Data Analyst, starts Monday. 22 onboarding tasks assigned.' },
  { node: 'coord', text: 'Coordinator (read-only) pulls profile and task list.' },
  { node: 'tasks', text: 'get_task_status → 14 done · 5 pending · 3 overdue.', done: 14 },
  { node: 'policy', text: 'query_onboarding_policy("I-9 deadline") → “within 3 business days of start” [handbook §2.1]' },
  { node: 'coord', text: 'Finding: I-9 is overdue and blocks payroll. Laptop request pending IT for 4 days.' },
  { node: 'exec', text: 'Executor plans: send_reminder_email(EMP-031, “Form I-9”).', approve: 'Send reminder to EMP-031 about Form I-9?' },
  { node: 'exec', text: 'Reminder sent. Task re-checked by exact name before acting.', done: 17 },
  { node: 'exec', text: 'Executor plans: create_escalation(IT, “Laptop setup”, 4 days overdue).', approve: 'Escalate the laptop delay to the IT manager?' },
  { node: 'exec', text: 'Escalation filed. Manager notified.', done: 20 },
  { node: 'coord', text: 'Asked about remote work: no policy found. Answer: “I don’t have that in the handbook.”' },
  { node: 'hire', text: 'END', done: 22 },
];

export function mount(root: HTMLElement) {
  root.innerHTML = '';
  let tk = token();

  const svg = s('svg', { viewBox: '0 0 680 130', class: 'd-svg', role: 'img', 'aria-label': 'Agent graph' });
  const edgeEls: Record<string, SVGElement> = {};
  for (const [a, b] of EDGES) {
    const [x1, y1] = NODES[a], [x2, y2] = NODES[b];
    const l = s('line', { x1, y1, x2, y2, stroke: '#d4f5e1', 'stroke-width': 1.2, opacity: 0.5 });
    edgeEls[`${a}-${b}`] = l;
    svg.append(l);
  }
  const nodeEls: Record<string, SVGElement> = {};
  for (const [k, [x, y, label]] of Object.entries(NODES)) {
    const c = s('circle', { cx: x, cy: y, r: 13, fill: '#05130b', stroke: '#d4f5e1', 'stroke-width': 1.5 });
    nodeEls[k] = c;
    svg.append(c, s('text', { x, y: y + 30, 'text-anchor': 'middle' }, label));
  }

  const log = h('ol', { class: 'd-log', 'aria-live': 'polite' });
  const bar = h('div', { class: 'd-bar' });
  const run = h('button', { class: 'btn', type: 'button', text: 'Onboard a simulated hire' }) as HTMLButtonElement;
  const progress = h('span', { class: 'mono', text: 'tasks 0 / 22' });
  bar.append(run, h('span', { class: 'grow' }), progress);
  const ask = h('div', { class: 'd-status', 'aria-live': 'assertive', text: 'Idle. Nothing happens without a run.' });
  const hours = h('div', { class: 'd-pane' }, h('h3', { text: 'HR coordination time per hire' }), h('div', { class: 'd-stat' }, h('span', { text: 'By hand' }), h('strong', { text: '15–20 h' })), h('div', { class: 'd-stat' }, h('span', { text: 'With the agent (simulated)' }), h('strong', { text: 'under 5 h' })));
  root.append(h('div', { class: 'd-wrap' }, bar, h('div', { class: 'd-pane' }, svg), h('div', { class: 'd-split' }, h('div', { class: 'd-pane' }, h('h3', { text: 'Trace' }), log), hours), ask));

  const light = (k: string | null) => {
    for (const [n, el] of Object.entries(nodeEls)) {
      el.setAttribute('fill', n === k ? '#3dff8a' : '#05130b');
      el.setAttribute('stroke', n === k ? '#3dff8a' : '#d4f5e1');
    }
  };

  const approval = (q: string) =>
    new Promise<boolean>((resolve) => {
      ask.className = 'd-status hot';
      ask.textContent = '';
      const yes = h('button', { class: 'chip', type: 'button', text: 'Approve' });
      const no = h('button', { class: 'chip', type: 'button', text: 'Reject', style: 'margin-left:4px' });
      yes.addEventListener('click', () => resolve(true));
      no.addEventListener('click', () => resolve(false));
      ask.append(`High-risk action, waiting for you: ${q}  `, yes, no);
      light('human');
      yes.focus();
    });

  run.addEventListener('click', async () => {
    tk.cancel();
    tk = token();
    const t = tk;
    run.disabled = true;
    log.innerHTML = '';
    progress.textContent = 'tasks 0 / 22';
    ask.className = 'd-status';
    ask.textContent = 'Running…';
    let approved = 0, rejected = 0;
    for (let i = 0; i < SCRIPT.length; i++) {
      const st = SCRIPT[i];
      light(st.node);
      if (st.approve) {
        const ok = await approval(st.approve);
        if (!t.alive()) return;
        ask.className = 'd-status';
        ask.textContent = ok ? 'Approved. Executing.' : 'Rejected. The executor drops the action and logs why.';
        if (ok) approved++;
        else rejected++;
        log.append(h('li', { class: 'hot', text: `human → ${ok ? 'approved' : 'rejected'}` }));
        if (!ok) {
          i++; // skip the "action done" step
          continue;
        }
        light(st.node);
      }
      const text = st.text === 'END' ? `Run complete. 22 tasks tracked · ${approved} action(s) approved, ${rejected} rejected by a human · 0 invented policies.` : st.text;
      log.append(h('li', { text }));
      log.scrollTop = log.scrollHeight;
      if (st.done !== undefined) progress.textContent = `tasks ${st.done} / 22`;
      await sleep(reduced() ? 0 : 900);
      if (!t.alive()) return;
    }
    light(null);
    ask.textContent = 'Done. Run it again and try rejecting an action.';
    run.disabled = false;
  });

  return () => {
    tk.cancel();
    root.innerHTML = '';
  };
}
