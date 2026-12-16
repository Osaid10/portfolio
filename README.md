# Axiom's lab

[![Axiom, a damaged robot, leaning into a dark computer lab](public/og.jpg)](https://osaid-khan-afridi.vercel.app)

**Live: [osaid-khan-afridi.vercel.app](https://osaid-khan-afridi.vercel.app)**

The portfolio of Osaid Khan Afridi, AI engineer. A half-broken assistant called Axiom shows you round the lab it used to run: you talk to it on a monitor, fall through the screen, meet it in person, and bring the power back on by the end.

In a hurry? The [plain version](https://osaid-khan-afridi.vercel.app/plain) has everything on one page, with no scripts.

## How it works

- **One canvas, raw WebGL2.** The room is a still image. A depth map lets the camera push into it, so near things move more than far ones, and the falling code passes behind the desks.
- **The code rain is real vocabulary.** The columns spell out terms from the projects, such as `StateGraph`, `lora_A` and `dead_letter`.
- **The robot is a single picture, bent in a shader.** Turning its head, waving, blinking, talking and following the cursor are all distortions of one image.
- **The project wall is HTML.** Each link is mapped onto its monitor with a projective `matrix3d`, so it stays real text that you can select and tab through.
- **The services are pipelines you can break.** Send a bad invoice and watch where it stops. The invoice and lead examples follow the author's [n8n workflows](https://github.com/Osaid10/n8n-automation-suite).
- **The chat is scripted, not a live model.** It answers from `src/data`, so it cannot invent anything.
- **It adapts.** Resolution drops on slow graphics cards, reduced-motion settings are respected, and phones get their own layout.

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run check    # types
npm run build    # static site in dist/
```

Every push to `main` deploys to Vercel automatically.

## Where things are

| Path | What |
|---|---|
| `src/data/site.ts` | Facts about Osaid, the six projects, and the robot's name |
| `src/data/services.ts` | Services, timeline and smaller builds |
| `src/lab/timeline.ts` | Every scroll position on the homepage |
| `src/lab/stage.ts`, `glsl.ts` | Renderer and shaders |
| `src/lab/brain.ts` | What Axiom can answer |
| `src/demos/` | The interactive demo in each case study |
| `art/` | Scripts that turned generated images into cut-outs and depth maps |

Built with Astro, TypeScript and Lenis. The lab and robot images were generated with Gemini, then cut out, upscaled and depth-mapped locally.
