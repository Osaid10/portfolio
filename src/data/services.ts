// What Osaid offers, and the smaller builds that back it up.
// Sources: his n8n-automation-suite, leadgen, documind-rag, voiceassist, employee-onboarding-agent,
// smart-attendance-system, multi-agent-research-report-team and xis-object-measurement READMEs.
const gh = (repo: string) => `https://github.com/Osaid10/${repo}`;

/** One run through a pipeline. `log` has a line per step; a broken run stops at `check` and goes to the catch. */
export type Run = { packet: string; log: string[]; end: string };
export type Service = {
  id: string;
  title: string;
  text: string;
  mine?: string; // the same in Osaid's own voice, for the plain page
  steps: string[];
  check: number; // the step that decides
  caught: string; // where a bad one goes
  good: Run;
  bad: Run;
  proof: { label: string; href: string }[];
};

export const services: Service[] = [
  {
    id: 'automations',
    title: 'Automations',
    text: 'The work your team does by copying between tabs: invoices, inboxes, reports, approvals. Built in n8n or Python, with retries, and alerts when something needs a person.',
    steps: ['Email arrives', 'Read the PDF', 'Model pulls the fields', 'Code checks the sums', 'Into the books'],
    check: 3,
    caught: 'Held for review',
    good: { packet: 'invoice.pdf', log: ['one attachment found', 'text layer read', 'subtotal 2400, tax 480, total 2880', '2400 + 480 = 2880', 'row written to invoices'], end: 'Nobody typed anything.' },
    bad: { packet: 'invoice.pdf', log: ['one attachment found', 'text layer read', 'subtotal 2400, tax 480, total 3200', '2400 + 480 is not 3200'], end: 'The model does not get a vote on its own work. A person sees the exact problem.' },
    proof: [{ label: 'n8n Automation Suite', href: gh('n8n-automation-suite') }],
  },
  {
    id: 'crm',
    title: 'CRM and leads',
    text: 'He connects your CRM to everything around it. Leads are captured, checked, looked up, scored and passed to the right person, and the junk never gets in.',
    mine: 'I connect your CRM to everything around it. Leads are captured, checked, looked up, scored and passed to the right person, and the junk never gets in.',
    steps: ['Form sent', 'Email valid?', 'Look up the company', 'Model scores it', 'Sales gets a ping'],
    check: 1,
    caught: 'Kept, with the reason',
    good: { packet: 'jane@acme', log: ['new lead from the website', 'address is valid', 'business domain, details added', 'hot: 200 quotes a month by hand', 'logged and sent to the sales channel'], end: 'From form to salesperson without anyone reading the inbox.' },
    bad: { packet: 'not-an-email', log: ['new lead from the website', 'that is not an email address'], end: 'No lookup, no model call, nothing in the CRM. It can be fixed and replayed.' },
    proof: [{ label: 'LeadGen', href: gh('leadgen') }, { label: 'n8n Automation Suite', href: gh('n8n-automation-suite') }],
  },
  {
    id: 'agents',
    title: 'AI agents',
    text: 'Agents that use your tools, chase the work across systems and know when to stop. The risky steps wait for a person, and that rule lives in code, not in a prompt.',
    steps: ['New hire starts', 'Check every task', 'Find the blocker', 'Safe to do alone?', 'Done and logged'],
    check: 3,
    caught: 'Waits for a person',
    good: { packet: 'onboarding', log: ['employee record opened', '20+ tasks read', 'one document is missing', 'reading and reporting is safe', 'blocker added to the report'], end: 'The routine chasing happens without you.' },
    bad: { packet: 'onboarding', log: ['employee record opened', '20+ tasks read', 'a deadline has passed', 'escalating to a manager is high risk'], end: 'It stops and asks. Nothing is sent until someone says yes.' },
    proof: [{ label: 'Onboarding Agent', href: '/work/onboarding-agent' }, { label: 'Hiring agent', href: '/work/hiring-funnel' }],
  },
  {
    id: 'rag',
    title: 'Ask your documents',
    text: 'A chatbot over your contracts, policies and manuals that answers with the page number. It can run entirely on your own machines, so nothing confidential leaves.',
    steps: ['Question asked', 'Search by meaning', 'Best passages', 'Is it in there?', 'Answer with page'],
    check: 3,
    caught: 'Says it does not know',
    good: { packet: 'a question', log: ['how much notice do I give?', 'question turned into a vector', 'four passages found', 'yes, the passage covers it', 'answer sent with its page number'], end: 'One click to check the source.' },
    bad: { packet: 'a question', log: ['can I bring my horse?', 'question turned into a vector', 'four weak matches', 'no passage covers this'], end: 'A confident guess is worse than no answer. It says so and points to a person.' },
    proof: [{ label: 'DocuMind', href: gh('documind-rag') }, { label: 'University archive', href: '/work/multimodal-archive' }],
  },
  {
    id: 'vision',
    title: 'Computer vision',
    text: 'Finding, recognising and measuring things from a live camera or a single photo. The whole system, not just the model: the service, the dashboard and the alerts.',
    steps: ['Camera frame', 'Find the faces', 'Turn into vectors', 'Close enough?', 'Marked present'],
    check: 3,
    caught: 'Not marked',
    good: { packet: 'frame', log: ['live feed, one frame', 'one face found', 'compared with enrolled students', 'inside the distance limit', 'register updated, email sent'], end: 'About 94% recognition on a live feed, with roughly 150 students.' },
    bad: { packet: 'frame', log: ['live feed, one frame', 'one face found', 'compared with enrolled students', 'too far from everyone'], end: 'A stranger is not forced into the nearest name.' },
    proof: [{ label: 'Smart Attendance', href: '/work/smart-attendance' }, { label: 'Object measurement', href: gh('xis-object-measurement') }],
  },
  {
    id: 'voice',
    title: 'Voice assistants',
    text: 'Talk to it and it talks back, and it remembers last time. The listening and the thinking run on your own hardware, with no bill per minute.',
    steps: ['You speak', 'Speech to text', 'Local model thinks', 'Online voice up?', 'It answers'],
    check: 3,
    caught: 'Offline voice',
    good: { packet: 'audio', log: ['microphone on', 'Whisper writes it down', 'reply written, past chats in mind', 'neural voice is available', 'reply spoken and saved'], end: 'The next conversation starts where this one ended.' },
    bad: { packet: 'audio', log: ['microphone on', 'Whisper writes it down', 'reply written, past chats in mind', 'the internet is down'], end: 'It switches to a plainer voice and keeps talking.' },
    proof: [{ label: 'VoiceAssist', href: gh('voiceassist') }],
  },
];

export const years = [
  { y: '2022', when: '2022', title: 'Starts at GIKI', text: 'Four years of a BS in Artificial Intelligence begin here. This is as far back as my memory goes.', fact: 'BS Artificial Intelligence, 2022 to 2026' },
  { y: '2025', when: 'Jun to Aug 2025', title: 'AI Intern, AIRLOOP', text: 'He joined the team behind a pothole detector. He prepared and labelled the training footage, then helped test and deploy it. He also helped build the pipelines that bring CSV, XML, API and database data into one place.', fact: '~90% accuracy, ~100 km of road, still in use' },
  { y: '2025–26', when: 'Final year', title: 'Two systems and a festival', text: 'A face-recognition register, tested with real students. A capstone agent that runs employee onboarding. And four art events a year with Naqsh, including Irtiqa, which brought people in from all over Pakistan.', fact: '~94% recognition, ~150 students, 500+ festival guests' },
  { y: '2026', when: 'Jul to Sep 2026', title: 'Agentic AI Intern, Mercurial Minds', text: 'He archived an entire university website, then taught it to answer questions with text and photographs. He built the hiring agent that cannot hire. He tested three text-to-speech engines and kept the most accurate one.', fact: '3,368 pages, 13,933 text chunks, 4,253 images' },
  { y: 'Now', when: 'Nov 2026 – now · Islamabad, GMT+5', title: 'AI Automation Engineer, Aerox Solutions', text: 'He builds Aerox Solutions\' AI projects on a per-project contract, remotely. The first is LeadGen: it finds companies that need Aerox\'s services, drafts outreach only from facts it can show, and sends nothing without a person\'s approval. Aerox uses it and now sells it to other companies. He is still open to full-time roles.', fact: 'Open to full-time roles · online during US and European hours' },
];

export const bench: { title: string; text: string; mine?: string; tech: string; href: string }[] = [
  { title: 'LeadGen', text: 'His first project for Aerox Solutions, which uses it and sells it to other companies. It finds businesses that show signs of needing help, checks their email address and drafts a first message from facts it can show. Nothing is sent until a person approves it, and an opt-out is permanent.', mine: 'My first project for Aerox Solutions, which uses it and sells it to other companies. It finds businesses that show signs of needing help, checks their email address and drafts a first message from facts it can show. Nothing is sent until a person approves it, and an opt-out is permanent.', tech: 'Python, local or cloud LLM, SQLite', href: gh('leadgen') },
  { title: 'n8n Automation Suite', text: 'Lead routing, invoice extraction and support triage. Every outside call retries, every failure is kept with its full data, and a reply it cannot back up is never sent automatically.', tech: 'n8n, Gemini, Slack, Google Sheets', href: gh('n8n-automation-suite') },
  { title: 'Report Team', text: 'A planner, researchers, a writer and a critic that turn a topic into a cited report. Then he tested it against one agent working alone: about the same score, at 4.9 times the cost. He published that too.', mine: 'A planner, researchers, a writer and a critic that turn a topic into a cited report. Then I tested it against one agent working alone: about the same score, at 4.9 times the cost. I published that too.', tech: 'LangGraph, human approval, evaluation', href: gh('multi-agent-research-report-team') },
  { title: 'DocuMind', text: 'Ask your PDFs, Word files and notes a question. The answer comes with the page it was found on, and no file ever leaves your computer.', tech: 'ChromaDB, Sentence Transformers, Ollama', href: gh('documind-rag') },
  { title: 'VoiceAssist', text: 'A voice assistant that remembers earlier conversations. If the internet drops, it falls back to an offline voice.', tech: 'Whisper, Ollama, SQLite, Docker', href: gh('voiceassist') },
  { title: 'Object Measurement', text: 'Width and height in millimetres from a single photo. It uses a bank card in the picture as the ruler.', tech: 'OpenCV calibration, Mask R-CNN', href: gh('xis-object-measurement') },
];
