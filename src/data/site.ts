// Every word on the site lives here. Source: Osaid's CV (Dec 2026) and the project repos.
// Numbers are only the ones measured in those sources — do not round them up.

export const person = {
  name: 'Osaid Khan Afridi',
  first: 'Osaid',
  last: 'Khan Afridi',
  role: 'AI Engineer',
  location: 'Islamabad, Pakistan',
  email: 'osaid.khan.afridi1@gmail.com',
  github: 'https://github.com/Osaid10',
  linkedin: 'https://www.linkedin.com/in/osaid-khan-afridi/',
  availability: 'On contract at Aerox Solutions · open to full-time roles',
  tagline: 'AI engineer · BS AI, GIKI 2026 · open to work: onsite, remote or relocating',
  education: 'BS Artificial Intelligence, GIKI, 2022–2026',
};

export const statement = {
  lead:
    'I build LLM systems that have to be right, not just fluent: agents that stop and ask a human, retrieval that shows its sources, and fine-tuning I can explain down to the matrices.',
  second:
    'I also spent my last year at GIKI running art events for Naqsh. Both jobs turned out to be the same job: pulling a clear signal out of a lot of noise.',
};

/** The robot and the chat assistant. Change the name here and it changes everywhere. */
export const bot = { name: 'Axiom' };

export type Fact = { k: string; v: string };
export type Section = { title: string; body: string[] };

export type Work = {
  slug: string;
  no: string;
  title: string;
  short: string;
  wall: string; // the longer text on the project wall, about 230 characters
  kind: 'Project' | 'Capstone' | 'Final-year project' | 'Internship';
  context?: string;
  year: string;
  medium: string;
  dimensions: string; // the headline metric, museum-label style
  cover: CoverKey;
  demo: DemoKey;
  demoTitle: string;
  demoNote: string;
  sections: Section[];
  facts: Fact[];
  links: { label: string; href: string }[];
  note?: string; // shown where the source link would be
};

export type CoverKey = 'aicos' | 'agent' | 'lora' | 'attendance' | 'archive' | 'funnel';
export type DemoKey = 'guard' | 'agent' | 'lora' | 'embed' | 'archive' | 'funnel';

export const work: Work[] = [
  {
    slug: 'aicos',
    no: '01',
    title: 'AICOS',
    short: 'A job-application system that is not allowed to make things up.',
    wall: 'Tailors a résumé and cover letter to each job. Every line is checked against a ledger of verified facts, and anything it cannot trace is rejected. Only then does plain code print the PDF, so a model never touches the final page.',
    kind: 'Project',
    year: '2026',
    medium: 'Python, FastAPI, SQLAlchemy, Pydantic, Playwright',
    dimensions: '557 tests · 24,801 → 332 tokens per call',
    cover: 'aicos',
    demo: 'guard',
    demoTitle: 'The evidence guard',
    demoNote:
      'A simplified re-creation of the guard. Click claims to see which survive the ledger check. Nothing is sent anywhere.',
    sections: [
      {
        title: 'The problem',
        body: [
          'Language models write convincing résumés. That is the problem: a confident sentence about a skill you do not have is worse than no sentence at all. I wanted a system that tailors every application without ever inventing a fact about me.',
        ],
      },
      {
        title: 'The approach',
        body: [
          'Models in AICOS only emit structured JSON. Before anything is rendered, an evidence guard checks every resume line, cover-letter sentence and form answer against a ledger of verified facts. Claims that cannot be traced back to the ledger are rejected. Only then does a deterministic renderer print the PDF and DOCX, so the layout never depends on a model.',
          'I built it by directing Claude Code as my coding agent across 108 commits. Every failure we hit became either a regression test or a written rule. The suite stands at 557 tests.',
        ],
      },
      {
        title: 'What broke',
        body: [
          'Driving the Claude CLI as a subprocess was expensive and flaky. I cut the per-call input from 24,801 tokens to 332, and traced an intermittent failure to an empty tool allowlist that still let the model reach for tools.',
        ],
      },
    ],
    facts: [
      { k: 'Commits', v: '108' },
      { k: 'Tests', v: '557' },
      { k: 'Input per call', v: '24,801 → 332 tokens' },
      { k: 'Outputs', v: 'PDF + DOCX, deterministic' },
    ],
    links: [],
    note: 'Private repo — walkthrough on request',
  },
  {
    slug: 'onboarding-agent',
    no: '02',
    title: 'Onboarding Agent',
    short: 'A LangGraph team of agents that runs onboarding and chases its own blockers.',
    wall: 'One agent reads employee records, tasks and policy documents. Another sends reminders and escalates blockers, but anything risky waits for approval. Thirty test cases run on every push, and the build fails if quality drops.',
    kind: 'Capstone',
    year: '2026',
    medium: 'Python, LangGraph, LangChain, Gemini, ChromaDB, FastAPI, MCP',
    dimensions: '20+ tasks per hire · 15–20 h → under 5 h (simulated)',
    cover: 'agent',
    demo: 'agent',
    demoTitle: 'Run a simulated hire',
    demoNote:
      'A simulation of the agent graph, not the live system. High-risk actions pause for your approval, as they do in the real one.',
    sections: [
      {
        title: 'The problem',
        body: [
          'Onboarding pulls in HR, IT, facilities and managers for weeks. Someone has to chase documents, approvals and deadlines by hand, usually for 15 to 20 hours per hire.',
        ],
      },
      {
        title: 'The approach',
        body: [
          'A LangGraph state machine coordinates two roles. A read-only coordinator checks employee records, task status and the policy base (RAG over policy PDFs in ChromaDB). An executor acts on its findings: sending reminders, updating tasks and escalating blockers. Reminders, updates and escalations are marked high-risk and go through approval.',
          'It tracks 20+ tasks per employee across HRIS, email and task tools, and is exposed through FastAPI, Streamlit and MCP tools. In simulation it brought coordination down from 15–20 hours to under 5 per hire.',
        ],
      },
      {
        title: 'Keeping it honest',
        body: [
          'Every push runs a CI evaluation gate: 30 test cases scored on faithfulness, answer relevancy and tool-call accuracy. The build fails if any average drops below its threshold.',
          'Real feedback logs found the failures that matter: a reminder sent with a guessed task name, and an invented remote-work policy that does not exist in the documents. Both became test cases.',
        ],
      },
    ],
    facts: [
      { k: 'Tasks tracked', v: '20+ per employee' },
      { k: 'Eval gate', v: '30 cases, every push' },
      { k: 'Coordination time', v: '15–20 h → < 5 h (sim.)' },
      { k: 'Interfaces', v: 'FastAPI · Streamlit · MCP' },
    ],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/Osaid10/employee-onboarding-agent' }],
  },
  {
    slug: 'lora-from-scratch',
    no: '03',
    title: 'LoRA, from scratch',
    short: 'Low-rank adaptation written by hand for GPT-2, then measured honestly.',
    wall: 'Fine-tuning written by hand in PyTorch, without the PEFT library. Thirty-six small adapters learn while GPT-2 stays frozen. A sweep from rank 1 to 32 showed that rank 2 is already enough. The rest is noise.',
    kind: 'Project',
    year: '2026',
    medium: 'Python, PyTorch, Hugging Face Transformers',
    dimensions: '0.33% of weights trained · perplexity 59.15 → 36.04',
    cover: 'lora',
    demo: 'lora',
    demoTitle: 'Slide the rank',
    demoNote: 'Every number here is a measured result from the rank sweep in the repository.',
    sections: [
      {
        title: 'The idea',
        body: [
          'LoRA freezes a pretrained weight matrix W and learns a small update ΔW = B·A, where B and A have rank r, far smaller than W. I implemented the layer by hand, without the PEFT library, wired it into GPT-2 (attention and MLP projections, 36 adapters), trained it and folded the adapters back into the base weights.',
        ],
      },
      {
        title: 'The result',
        body: [
          'At rank 4, training 405,504 of GPT-2’s 124 million weights (0.33%) cut WikiText-2 validation perplexity by 39%, from 59.15 to 36.04.',
          'Merging W₀ + (α/r)·B·A back into the model changed the logits by at most 1.5e-4: float32 noise.',
        ],
      },
      {
        title: 'The honest part',
        body: [
          'I swept the rank from 1 to 32 under one training budget. Rank 2 reached 35.87, and sixteen times more trainable parameters moved perplexity by only 0.28. A re-run of a single configuration shifts it by about 0.45, so the whole range sits inside the noise floor. The sweep tells you how small a rank is enough. It does not crown a winner.',
        ],
      },
    ],
    facts: [
      { k: 'Trainable', v: '405,504 / 124.4M (0.33%)' },
      { k: 'Perplexity', v: '59.15 → 36.04 (−39%)' },
      { k: 'Smallest rank that suffices', v: 'r = 2 (35.87)' },
      { k: 'Noise floor', v: '± 0.45 run-to-run' },
    ],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/Osaid10/lora-fine-tuning' }],
  },
  {
    slug: 'smart-attendance',
    no: '04',
    title: 'Smart Attendance',
    short: 'A camera in the classroom, a face in embedding space, a name on the register.',
    wall: 'A classroom camera finds each face, turns it into a vector and matches it to the nearest enrolled student. Too far from anyone and it is not marked. The register fills itself in, and students get an email when they are seen.',
    kind: 'Final-year project',
    year: '2025–26',
    medium: 'Python, MTCNN, face embeddings, FastAPI, Node.js, React',
    dimensions: '~94% recognition · ~150 students tested',
    cover: 'attendance',
    demo: 'embed',
    demoTitle: 'Drag a face through embedding space',
    demoNote:
      'An illustration of the matching step with synthetic points. Real embeddings have hundreds of dimensions, not two.',
    sections: [
      {
        title: 'The problem',
        body: ['Roll-call eats the first minutes of every class, and paper registers are easy to fake.'],
      },
      {
        title: 'The approach',
        body: [
          'An IP camera streams the room over RTSP. MTCNN finds the faces and a deep embedding model turns each one into a vector. Each vector is matched to its nearest enrolled student, and only accepted if it falls inside that student’s distance threshold.',
          'It runs as three services: a Python AI microservice, a Node.js API and a React dashboard. It marks attendance automatically and emails a student when they are recognised.',
        ],
      },
      {
        title: 'The result',
        body: [
          'About 94% recognition accuracy on a live RTSP feed, across 3 test batches and roughly 150 students.',
        ],
      },
    ],
    facts: [
      { k: 'Recognition', v: '~94%' },
      { k: 'Tested on', v: '3 batches · ~150 students' },
      { k: 'Input', v: 'Live RTSP camera feed' },
      { k: 'Services', v: 'Python AI · Node.js API · React' },
    ],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/Osaid10/smart-attendance-system' }],
  },
  {
    slug: 'multimodal-archive',
    no: '05',
    title: 'A university archive you can ask',
    short: 'Scrape everything, embed text and images together, answer with a local vision model.',
    wall: 'A scraper that can stop and resume collected every reachable page of a university site. Text and photos share one search space, so a question can find either. A vision model running entirely on the local machine writes the answer.',
    kind: 'Internship',
    context: 'Agentic AI Intern, Mercurial Minds',
    year: '2026',
    medium: 'Python, CLIP, local vision model, resumable scraping',
    dimensions: '3,368 pages · 13,933 chunks · 4,253 images',
    cover: 'archive',
    demo: 'archive',
    demoTitle: 'Ask the archive',
    demoNote: 'A miniature, simulated version of the retrieval step: text and images compete in one shared space.',
    sections: [
      {
        title: 'Collecting it',
        body: [
          'I built a resumable Python scraper that archived 3,368 pages, 100% of the reachable pages, plus 7,704 downloaded files. A purpose-built completeness audit verified that nothing reachable was missed.',
        ],
      },
      {
        title: 'Making it answerable',
        body: [
          'The archive became a multimodal RAG system: 13,933 text chunks and 4,253 images embedded with CLIP, so a question can retrieve a paragraph or a photograph. A fully local vision model serves the answers.',
        ],
      },
      {
        title: 'Also at Mercurial Minds',
        body: [
          'I benchmarked three TTS backends with round-trip WER, ROUGE-L and BERTScore. The chosen backend scored 0.255 WER against 0.273 and 0.302 for the alternatives.',
        ],
      },
    ],
    facts: [
      { k: 'Pages archived', v: '3,368 (100% reachable)' },
      { k: 'Files', v: '7,704' },
      { k: 'Embedded', v: '13,933 text · 4,253 images' },
      { k: 'TTS pick', v: '0.255 WER vs 0.273 / 0.302' },
    ],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/Osaid10/giki-multimodal-rag' }],
  },
  {
    slug: 'hiring-funnel',
    no: '06',
    title: 'A hiring agent that cannot hire',
    short: 'Six stages from résumé to recommendation, with two checkpoints only a human can pass.',
    wall: 'Reads résumés, ranks candidates, sums them up and recommends, in six stages. It stops at two checkpoints and cannot go on until a person decides. The agent never makes a hiring decision on its own.',
    kind: 'Internship',
    context: 'Agentic AI Intern, Mercurial Minds',
    year: '2026',
    medium: 'Python, agentic workflow, human-in-the-loop checkpoints',
    dimensions: '6 stages · 2 mandatory human checkpoints',
    cover: 'funnel',
    demo: 'funnel',
    demoTitle: 'You are the checkpoint',
    demoNote: 'A simulation with made-up candidates. The pipeline cannot continue past a checkpoint until you decide.',
    sections: [
      {
        title: 'The constraint',
        body: [
          'Automating hiring is easy to get wrong in ways that hurt people. The design rule was that the agent never makes a hiring decision on its own.',
        ],
      },
      {
        title: 'The approach',
        body: [
          'The system runs 6 stages, from résumé ingestion to a recommendation. It halts at 2 mandatory human checkpoints. The agent can read, rank and summarise, but a person has to approve before it moves on.',
        ],
      },
    ],
    facts: [
      { k: 'Stages', v: '6' },
      { k: 'Human checkpoints', v: '2, mandatory' },
      { k: 'Decisions made by the agent', v: '0' },
    ],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/Osaid10/ai-recruitment-agent' }],
  },
];

export const experience = [
  {
    role: 'AI Automation Engineer (Contract)',
    org: 'Aerox Solutions',
    when: 'Nov 2026 – Present · Remote',
    note: 'Builds Aerox Solutions\' AI projects on a per-project contract. First project: LeadGen, which Aerox uses and now sells to other companies.',
    bullets: [
      'First project: built LeadGen, a lead-generation system Aerox uses and now sells to other companies: it pulls leads from job ads, online stores and local listings, finds a published email for each and scores its fit.',
      'Made the outreach writer cite a numbered fact sheet about each prospect and had a guard reject any draft that used something else; the model can run locally on a CPU through Ollama, so writing costs nothing.',
      'Put every compliance rule in code and checked it twice, at enrolment and at send time: Companies House matching for UK leads, country blocks, a permanent opt-out list and business-hours sending, with 67 passing tests.',
    ],
  },
  {
    role: 'Agentic AI Intern',
    org: 'Mercurial Minds',
    when: 'Jul – Sep 2026',
    note: 'Resumable archive scraper, multimodal RAG with CLIP, TTS benchmarking, a human-gated hiring agent.',
    bullets: [
      'Built a resumable Python scraper that archived 3,368 pages at 100% coverage of reachable pages plus 7,704 downloaded files, verified by a purpose-built completeness audit.',
      'Built a multimodal RAG over a scraped university archive: 13,933 text chunks and 4,253 images embedded with CLIP, served by a fully local vision model.',
      'Benchmarked three TTS backends with round-trip WER, ROUGE-L and BERTScore, selecting the most accurate at 0.255 WER against 0.273 and 0.302.',
      'Built an agentic hiring-funnel system running 6 stages from résumé ingest to recommendation, halting at 2 mandatory human checkpoints so the agent never makes a hiring decision on its own.',
    ],
  },
  {
    role: 'AI Intern',
    org: 'AIRLOOP (Datapoint Pvt. Ltd.)',
    when: 'Jun – Aug 2025',
    note: 'On the team behind a pothole-detection model (~90% accuracy over ~100 km of road, still in use). I prepared and labelled training footage, helped test and deploy it, and helped build ETL pipelines into one analytics layer.',
    bullets: [
      'On the team behind a pothole-detection CV model (~90% accuracy over ~100 km of road, still in use): prepared and labelled training footage and helped test and deploy it.',
      'Helped build ETL pipelines unifying CSV, XML, REST API and database sources into a single analytics layer for AI-driven reporting.',
    ],
  },
];

/** The CV under /public. Set to null and every Download CV button disappears. */
export const resumePdf: string | null = '/Osaid_Khan_Afridi_CV.pdf';

export const studio = {
  paragraphs: [
    'I graduated in Artificial Intelligence from GIKI in 2026. Most of what I know about building AI came from systems that had to work for someone else: two internships, a capstone, and an attendance system tested in real classrooms.',
    'Outside the lab I was an event coordinator for Naqsh, GIKI’s art society. We ran four events a year, including Irtiqa, an all-Pakistan art, fashion and mime festival that brought 500+ participants to campus. Curating a show and shipping a model need the same habit: decide what matters, then remove everything else.',
  ],
  facts: [
    { k: 'Based', v: 'Islamabad, Pakistan' },
    { k: 'Studied', v: 'BS Artificial Intelligence, GIKI ’26' },
    { k: 'Works in', v: 'Python · PyTorch · LangGraph · RAG' },
    { k: 'Also', v: 'Event Coordinator, Naqsh Art Society' },
    { k: 'Now', v: 'On contract at Aerox Solutions, open to full-time roles' },
  ],
};

export const skills = [
  { k: 'Languages', v: 'Python, JavaScript' },
  { k: 'AI / ML', v: 'Deep learning, fine-tuning (LoRA), Hugging Face, model evaluation, PyTorch, Transformers' },
  {
    k: 'GenAI & LLMs',
    v: 'Agent orchestration, LangChain, LangGraph, local LLMs / Ollama, multi-agent systems, multimodal RAG, RAG, prompt engineering, speech (STT/TTS)',
  },
  { k: 'Computer vision', v: 'Face recognition / MTCNN, OpenCV, real-time inference' },
  { k: 'Data', v: 'ChromaDB, embeddings, Sentence Transformers, vector databases' },
  { k: 'Engineering', v: 'React, Docker, FastAPI, Git, REST APIs, Streamlit' },
];
