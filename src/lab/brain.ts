// The assistant's memory. Scripted, not a live model: every fact comes from src/data/site.ts (Osaid's CV).
import { bench, services } from '../data/services';
import { bot, experience, person, resumePdf, skills, work } from '../data/site';

const p = (slug: string) => work.find((w) => w.slug === slug)!;
export type Reply = { text: string; links?: { label: string; href: string }[]; go?: 'about' | 'work' | 'services' | 'bench' };
type Intent = { re: RegExp; say: () => Reply };
const study = (slug: string) => ({ label: `Open ${p(slug).title}`, href: `/work/${slug}` });

const offer = (id: string): Reply => {
  const s = services.find((x) => x.id === id)!;
  return { text: s.text, links: s.proof, go: 'services' };
};

const INTENTS: Intent[] = [
  { re: /\b(student|degree|graduat\w*|junior|senior|fresher)\b|years?\b.{0,14}\bexperience|how (much|long|many).{0,24}\b(experience|working)/, say: () => ({ text: `He graduated in June 2026 with a BS in Artificial Intelligence from GIKI. Since then: a contract role at Aerox Solutions (Nov 2026 – now), after internships at Mercurial Minds (Jul–Sep 2026) and AIRLOOP (Jun–Aug 2025).` }) },
  { re: /\b(price|pricing|cost|rate|rates|charge|budget|how much)\b/, say: () => ({ text: `It depends on the mess. Send him the process that eats your week and he will tell you what it takes, or that it is not worth automating.`, links: [{ label: person.email, href: `mailto:${person.email}` }] }) },
  { re: /\b(service|offer|freelanc|for me|for us|for my|help (me|us)|my (business|company|team|agency|shop))/, say: () => ({ text: `${services.map((s) => s.title).join('; ')}. Each one is running further down, and you can try to break it.`, go: 'services' }) },
  { re: /\b(crm|lead|leads|sales|hubspot|pipedrive|leadgen)\b/, say: () => offer('crm') },
  { re: /\b(automat\w*|n8n|zapier|workflow|workflows|invoice|invoices)\b/, say: () => offer('automations') },
  { re: /\b(voice|speech|whisper|tts)\b/, say: () => offer('voice') },
  { re: /\b(chatbot|chat bot|documents?|pdfs?|documind)\b/, say: () => offer('rag') },
  { re: /\b(other|else|more|side|smaller) (project|thing|stuff|build|work)|anything else|what else/, say: () => ({ text: `There is more in the drawers: ${bench.map((b) => b.title).join('; ')}.`, go: 'bench' }) },
  { re: /\b(aicos|job.?appl|resume tailor|cover letter)/, say: () => ({ text: `AICOS tailors job applications and is not allowed to make things up. Every line is checked against a ledger of verified facts before it prints. It has 557 tests. He got each call down from 24,801 tokens to 332.`, links: [study('aicos')] }) },
  { re: /\b(lora|fine.?tun|gpt.?2|perplexity|low.?rank)/, say: () => ({ text: `He wrote LoRA by hand for GPT-2, without the PEFT library. Training 0.33% of the weights took perplexity from 59.15 to 36.04. Then he swept the rank from 1 to 32 and reported that most of the range sits inside the noise.`, links: [study('lora-from-scratch')] }) },
  { re: /\b(onboard|langgraph|employee)/, say: () => ({ text: `A LangGraph team of agents that runs employee onboarding: 20+ tasks per hire, with approval needed for anything risky. In simulation it cut coordination from 15–20 hours to under 5.`, links: [study('onboarding-agent')] }) },
  { re: /\b(attendance|face|camera|vision|mtcnn|opencv)/, say: () => ({ text: `Smart Attendance was his final-year project. A classroom camera finds faces, embeds them and marks the register. About 94% recognition, tested with roughly 150 students.`, links: [study('smart-attendance')] }) },
  { re: /\b(archive|multimodal|clip|scrap)/, say: () => ({ text: `He scraped a university archive, all 3,368 reachable pages, then embedded 13,933 text chunks and 4,253 images so you can ask it questions. The vision model that answers runs fully locally.`, links: [study('multimodal-archive')] }) },
  { re: /\b(hiring (agent|funnel)|recruit.*agent|funnel|human.?in)/, say: () => ({ text: `A hiring agent that cannot hire. Six stages, and it stops dead at two checkpoints until a human decides. I respect that.`, links: [study('hiring-funnel')] }) },
  { re: /\brag\b|retriev|chunk|vector|embedding/, say: () => ({ text: `RAG shows up in two of his projects: the onboarding agent reads policy PDFs through ChromaDB, and the university archive searches text and images together with CLIP.`, links: [study('multimodal-archive'), study('onboarding-agent')] }) },
  { re: /\b(hire|hiring him|available|availab|free|start|notice|full.?time|looking for|relocat|visa|sponsor|remote|on.?site|hybrid)/, say: () => ({ text: `Yes. He's on contract at Aerox Solutions and open to full-time roles (onsite, remote, or relocating with visa sponsorship) and to projects. Email is the fastest way in.`, links: [{ label: person.email, href: `mailto:${person.email}` }] }) },
  { re: /\b(phone|number|whatsapp|call him)/, say: () => ({ text: resumePdf ? `It is at the top of his CV. Email works too.` : `Email him and he will send it.`, links: [...(resumePdf ? [{ label: 'Download CV', href: resumePdf }] : []), { label: person.email, href: `mailto:${person.email}` }] }) },
  { re: /\b(contact|email|e-mail|mail|reach|linkedin|github|message)/, say: () => ({ text: `All three of these lines still work.`, links: [{ label: 'Email', href: `mailto:${person.email}` }, { label: 'GitHub', href: person.github }, { label: 'LinkedIn', href: person.linkedin }] }) },
  { re: /\b(cv|resume|résumé|plain|boring)/, say: () => ({ text: `${resumePdf ? 'His CV is one click away. ' : ''}There is also a plain version of this site, with no robots in it.`, links: [...(resumePdf ? [{ label: 'Download CV', href: resumePdf }] : []), { label: 'Open the plain version', href: '/plain' }] }) },
  { re: /\b(experience|intern|worked|work at|job|jobs|compan|aerox|mercurial|airloop|contract)/, say: () => ({ text: `${experience[0].org}, ${experience[0].when.split(' · ')[0]}, on contract, remotely, building whatever AI projects Aerox takes on. The first is LeadGen, which Aerox uses and now sells to other companies. Before that, two internships. ${experience[1].org}, ${experience[1].when}: the university archive, the hiring agent and text-to-speech benchmarks. ${experience[2].org}, ${experience[2].when}: on the team behind a pothole detector that is still in use.` }) },
  { re: /\b(built|build|project|made|portfolio|show me|work)/, say: () => ({ text: `Six things I can still read: ${work.map((w) => w.title).join('; ')}. They are on the wall further down.`, go: 'work' }) },
  { re: /\b(skill|stack|tech|tools|language|python|pytorch|know how|good at)/, say: () => ({ text: `${skills[0].v}. PyTorch and Transformers for models. LangGraph, LangChain and ChromaDB for agents and retrieval. FastAPI and Docker to ship it.` }) },
  { re: /\b(stud|degree|universit|giki|educat|college|graduat)/, say: () => ({ text: `${person.education}.` }) },
  { re: /\b(naqsh|art|paint|event|irtiqa|hobb|fun|outside)/, say: () => ({ text: `He was an event coordinator for Naqsh, GIKI's art society. Their festival, Irtiqa, brought more than 500 people to campus.` }) },
  { re: /\b(where|live|based|location|city|country|islamabad|pakistan)/, say: () => ({ text: `${person.location}.` }) },
  { re: /\b(happened|lab|broken|damage|destroy|accident|fire)/, say: () => ({ text: `Someone deployed on a Friday.` }) },
  { re: /\b(are you (real|alive|an? (ai|llm|gpt|model|human))|real (ai|llm)|chatgpt|claude|gemini|which model|what model|scripted|hallucinat)/, say: () => ({ text: `No live model in here. My answers are scripted from his CV, so I cannot invent anything about him. He would want that.` }) },
  { re: /\b(who are you|your name|axiom|robot|yourself)/, say: () => ({ text: `${bot.name}. It means something you accept as true without proof. He named me that, then made me prove everything anyway.`, go: 'about' }) },
  { re: /\b(who|about|osaid|him|tell me|introduce)/, say: () => ({ text: `${person.name}. ${person.role}, based in Islamabad. He builds LLM systems that have to be right, not just fluent. Scroll down and I will tell you the rest in person.`, go: 'about' }) },
  { re: /\b(thanks|thank you|cool|wow|nice|great|love)/, say: () => ({ text: `Noted. Writing that to the part of my disk that still works.` }) },
  { re: /\b(hi|hey|hello|salam|assalam|yo|sup)\b/, say: () => ({ text: `Signal received. Ask me what he builds, where he has worked, or whether you can hire him.` }) },
  { re: /\b(bye|goodbye|later)/, say: () => ({ text: `Leave the lights on. Please.` }) },
];
// questions about me should not be swallowed by the broader project patterns
const FIRST = /\b(are you|your name|who are you|which model|what model|scripted|hallucinat|chatgpt|claude|gemini)/;

export function think(q: string): Reply {
  const s = ` ${q.toLowerCase().trim()} `;
  if (FIRST.test(s)) {
    const i = INTENTS.slice(-6).find((x) => x.re.test(s));
    if (i) return i.say();
  }
  return (
    INTENTS.find((i) => i.re.test(s))?.say() ?? {
      text: `That sector is gone, and I would rather say so than guess. Try his projects, his experience, or how to reach him.`,
    }
  );
}

/** What falls in the code rain: the vocabulary of his actual projects. */
export const RAIN = [
  'W+B·A', 'rank=4', 'alpha/r', 'softmax(QK)', 'lora_A', 'lora_B', 'perplexity=36.04', 'StateGraph', 'interrupt()', 'approve?', 'ChromaDB', 'cosine', 'top_k=5', 'embed(img)', 'CLIP',
  'MTCNN', 'loss.backward()', '∇θ', 'logits', 'evidence.check', '332tokens', 'FastAPI', 'chunk[13933]', 'torch.nn', 'add_edge', 'human_in_loop', 'WER=0.255', 'osaid', 'GPT-2', 'frozen=True', 'retry(3)', 'dead_letter', 'webhook', 'grounded=True',
];
