// Draws the lab: room → fly into the monitor → robot → project wall. One canvas, raw WebGL2.
import { AT, SWAP } from './timeline';
import { BOT, BOT_VS, FLOOD, MON, MON_VS, POST, QUAD, ROOM, WALL } from './glsl';

type P = [number, number];
type Quad = [P, P, P, P]; // tl, tr, br, bl in photo pixels
const CX = 671, CY = 377;
export const SCREEN = { x: 423, y: 237, w: 496, h: 281 }; // the hero monitor's glass
const MONITORS: Quad[] = [
  [[40, 336], [135, 338], [139, 413], [46, 419]],
  [[1214, 336], [1308, 336], [1303, 419], [1208, 412]],
  [[460, 349], [521, 349], [521, 386], [460, 386]],
  [[526, 349], [587, 349], [587, 386], [526, 386]],
  [[758, 349], [819, 349], [819, 386], [758, 386]],
  [[823, 349], [884, 349], [884, 386], [823, 386]],
  [[-20, 334], [37, 336], [42, 419], [-20, 428]],
  [[1312, 335], [1370, 334], [1370, 428], [1306, 420]],
];
export const WALL_SCREENS: Quad[] = [
  [[137, 172], [483, 172], [483, 365], [137, 365]],
  [[499, 172], [845, 172], [845, 365], [499, 365]],
  [[862, 178], [1206, 154], [1216, 345], [872, 370]],
  [[137, 390], [483, 390], [483, 583], [137, 583]],
  [[499, 390], [845, 390], [845, 583], [499, 583]],
  [[861, 390], [1206, 390], [1206, 583], [861, 583]],
];
const BOT_BOX = [120, 30, 1150, 756];

/** Projective map taking the unit square to a quad, row-major. */
export function squareTo([a, b, c, d]: Quad): number[] {
  const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1];
  const x1 = b[0] - c[0], x2 = d[0] - c[0], y1 = b[1] - c[1], y2 = d[1] - c[1];
  const den = x1 * y2 - x2 * y1;
  const g = (sx * y2 - x2 * sy) / den, h = (x1 * sy - sx * y1) / den;
  return [b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], a[0], b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1], a[1], g, h, 1];
}
function invert(m: number[]) {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((v) => v / det);
}
const colMajor = (m: number[]) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const CHARS = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).concat([...'∇∂Σ√θλΔαβ√×→≤≥·']);

export type Stage = NonNullable<Awaited<ReturnType<typeof createStage>>>;

export async function createStage(canvas: HTMLCanvasElement, words: string[], reduced: boolean) {
  const ctx = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!ctx) return null;
  const gl: WebGL2RenderingContext = ctx;

  /* ---- programs */
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  // asking for a status too early freezes the page, so wait until the driver says it has finished
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const program = async (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    const v = compile(gl.VERTEX_SHADER, vs), f = compile(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    while (parallel && !gl.isContextLost() && !gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 16));
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(f) || gl.getShaderInfoLog(v) || gl.getProgramInfoLog(p) || 'link');
    const u: Record<string, WebGLUniformLocation> = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i)!.name;
      u[n.replace('[0]', '')] = gl.getUniformLocation(p, n)!;
    }
    return { p, u };
  };
  type Program = Awaited<ReturnType<typeof program>>;
  const first = Promise.all([program(QUAD, ROOM), program(MON_VS, MON), program(QUAD, POST)]);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  /* ---- textures */
  const texture = (src: TexImageSource | null, mip = false) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (src && mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const load = async (name: string, mip = true) => {
    const img = new Image();
    img.src = `/lab/${name}.webp`;
    await img.decode();
    return texture(await createImageBitmap(img, { premultiplyAlpha: 'none' }), mip);
  };
  const [tLab, tDepth, tMon] = await Promise.all([load('lab'), load('lab-depth', false), load('monitor')]);
  const [room, mon, post] = await first;
  let bot: Program | null = null, wall: Program | null = null, flood: Program | null = null;
  void program(QUAD, FLOOD).then((p) => (flood = p));
  void program(BOT_VS, BOT).then((p) => (bot = p));
  void program(QUAD, WALL).then((p) => (wall = p));
  // everything past the first slide arrives after it is already on screen
  const blank = texture(new ImageData(1, 1));
  let tBot = blank, tBotD = blank, tWall = blank, tFace = blank, tOn = blank;
  void Promise.all([load('robot'), load('robot-depth', false), load('wall'), load('face'), load('lab-on')]).then((t) => ([tBot, tBotD, tWall, tFace, tOn] = t));

  // glyph atlas, and the text the rain is made of (written down the columns)
  const at = document.createElement('canvas');
  at.width = 640;
  at.height = 480;
  const x = at.getContext('2d')!;
  x.fillStyle = '#000';
  x.fillRect(0, 0, 640, 480);
  x.fillStyle = '#fff';
  x.font = '44px "Fragment Mono", monospace';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  CHARS.forEach((ch, i) => x.fillText(ch, (i % 16) * 40 + 20, Math.floor(i / 16) * 60 + 31));
  const tAtlas = texture(at, true);
  const msg = new Uint8Array(64 * 64 * 4);
  for (let c = 0; c < 64; c++) {
    let col = '';
    while (col.length < 64) col += words[Math.floor(Math.random() * words.length)] + '·';
    for (let r = 0; r < 64; r++) msg[(r * 64 + c) * 4] = Math.max(0, CHARS.indexOf(col[r]));
  }
  const tMsg = texture(null);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, msg);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);

  const tScene = texture(null);
  const fbo = gl.createFramebuffer();
  let W = 1, H = 1, dpr = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(1.7e6 / (innerWidth * innerHeight))); // start near full-HD cost on any monitor
  const maxDpr = Math.min(devicePixelRatio || 1, 1.5);
  const resize = () => {
    W = innerWidth;
    H = innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl.bindTexture(gl.TEXTURE_2D, tScene);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tScene, 0);
  };
  resize();
  addEventListener('resize', resize);

  const hRoom = MONITORS.flatMap((q) => colMajor(invert(squareTo(q))));
  const hWall = WALL_SCREENS.flatMap((q) => colMajor(invert(squareTo(q))));

  /* ---- state */
  const S = { on: false, u: 0, talk: 0, hover: -1, dive: 0, diveTo: -1, glitch: 0 };
  const mouse = { x: innerWidth / 2, y: innerHeight * 0.4, sx: innerWidth / 2, sy: innerHeight * 0.4, lx: 0, ly: 0 };
  const pulse = { x: 0, y: 0, t: -9 };
  const lit = new Float32Array(6);
  let bot01 = 0, wave = 0, waveT = -9, blink = 0, nextBlink = 3, nod = 0, time = 0, kick = 0, nextKick = 5, open = 0, power = 0, powerT = -1;
  addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  addEventListener('pointerdown', (e) => Object.assign(pulse, { x: e.clientX, y: e.clientY, t: time }));

  // camera numbers shared with the HTML that sits inside the picture
  const cam = { s: 1, ax: 0, ay: 0, dolly: 0, zoom: 1, shx: 0, shy: 0, ws: 1, wx: 0, wy: 0 };
  const layout = () => {
    const cover = Math.max(W / 1344, H / 756) * 1.05;
    const want = Math.min((W * 0.6) / SCREEN.w, (H * 0.6) / SCREEN.h);
    cam.s = Math.max(cover, want);
    cam.ax = W / 2;
    cam.ay = Math.max(H * 0.475, H - (756 - CY) * cam.s);
    const t = smooth(0.0, SWAP, S.u);
    const full = Math.max(W / (SCREEN.w * cam.s), H / (SCREEN.h * cam.s)) * 1.5;
    cam.zoom = Math.pow(full, t);
    cam.dolly = (1 - 1 / cam.zoom) / 0.62;
    cam.shx = -mouse.lx * 26;
    cam.shy = -mouse.ly * 14;
    const dive = S.dive * S.dive * (3 - 2 * S.dive);
    const q = WALL_SCREENS[S.diveTo];
    const base = Math.max(cover, Math.min(W / 1160, H / 560));
    const cx = q ? (q[0][0] + q[2][0]) / 2 : CX, cy = q ? (q[0][1] + q[2][1]) / 2 : CY;
    cam.ws = base * mix(1, (W / 346 / base) * 1.25, dive) * mix(1.12, 1, smooth(1 + SWAP, AT.work + 0.15, S.u));
    cam.wx = W / 2 - mix(CX, cx, dive) * cam.ws - mouse.lx * 14;
    cam.wy = H * 0.5 - mix(CY, cy, dive) * cam.ws - mouse.ly * 8;
  };

  const use = (pr: Program, tex: [string, WebGLTexture][]) => {
    gl.useProgram(pr.p);
    tex.concat([['uAtlas', tAtlas], ['uMsg', tMsg]]).forEach(([n, t], i) => {
      if (!pr.u[n]) return;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(pr.u[n], i);
    });
    const f2 = (n: string, a: number, b: number) => pr.u[n] && gl.uniform2f(pr.u[n], a, b);
    const f1 = (n: string, a: number) => pr.u[n] && gl.uniform1f(pr.u[n], a);
    f2('uRes', W, H);
    f1('uTime', time);
    f1('uDpr', dpr);
    f2('uMouse', mouse.sx, mouse.sy);
    if (pr.u.uPulse) gl.uniform3f(pr.u.uPulse, pulse.x, pulse.y, Math.min(9, time - pulse.t));
    return { f1, f2 };
  };
  const draw = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  let last = performance.now(), since = last, frames = 0, steady = 0, after: (() => void) | null = null;
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const gap = now - last;
    const dt = Math.min(gap / 1000, 0.05);
    last = now;
    time += reduced ? dt * 0.15 : dt;
    const ease = (r: number) => 1 - Math.exp(-r * dt);
    mouse.sx += (mouse.x - mouse.sx) * ease(9);
    mouse.sy += (mouse.y - mouse.sy) * ease(9);
    mouse.lx += ((mouse.x / W) * 2 - 1 - mouse.lx) * ease(3.2);
    mouse.ly += ((mouse.y / H) * 2 - 1 - mouse.ly) * ease(3.2);
    open = Math.min(1, open + dt / 1.4);

    // the odd electrical fault
    if (time > nextKick && !reduced) {
      kick = 1;
      nextKick = time + 4 + Math.random() * 6;
    }
    kick *= Math.exp(-dt * 7);
    S.glitch *= Math.exp(-dt * 5);
    const g = reduced ? 0 : Math.min(1, kick * 0.6 + S.glitch);
    document.documentElement.classList.toggle('glitch', g > 0.22);

    layout();
    const u = S.u;
    const inRoom = u < SWAP, inWall = u >= AT.about + SWAP && u < AT.work + SWAP;
    const inShop = u >= AT.work + SWAP && u < AT.services + SWAP, finale = u >= 6 + SWAP;
    // code floods the screen while the picture changes behind it
    const rush = (a: number) => smooth(a + 0.38, a + SWAP - 0.03, u) * (1 - smooth(a + SWAP + 0.03, a + 0.94, u));
    const inYears = smooth(AT.services + 0.38, AT.services + SWAP - 0.03, u) * (1 - smooth(6 + SWAP + 0.03, 6.94, u));
    const fl = Math.max(rush(0), rush(AT.about), rush(AT.work), inYears) + smooth(0.55, 0.95, S.dive);

    // the power comes back: a few false starts, then it holds
    if (u > 7.5 && powerT < 0) {
      powerT = time;
      waveT = time + 2.2;
    }
    if (u < 7.4) powerT = -1;
    const pt = powerT < 0 ? -1 : (time - powerT) * (reduced ? 9 : 1);
    const tubes = pt < 0 ? 0 : pt < 1.5 ? (Math.sin(pt * 41) + Math.sin(pt * 17) > 0.7 ? 0.75 : 0.06) * smooth(0.2, 0.5, pt) : 1;
    power += (tubes - power) * ease(pt < 1.5 ? 34 : 5);
    S.on = pt > 1.4;

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    if (fl >= 0.999 && flood) {
      // nothing behind the code can be seen
    } else if (!inWall) {
      const k = use(room, [['uLab', tLab], ['uDepth', tDepth], ['uLabOn', tOn]]);
      const from = finale ? 6 + SWAP : inShop ? AT.work + SWAP : SWAP;
      const back = inRoom ? 1 : mix(1.34, 1, smooth(from, from + 0.7, u));
      const cover = Math.max(W / 1344, H / 756) * 1.07;
      const size = cover * mix(1, back, 0.4) * (inShop ? 1.5 : 1);
      k.f1('uScale', inRoom ? cam.s : size);
      k.f1('uDolly', inRoom ? cam.dolly : 1 - 1 / back);
      k.f2('uAnchor', inShop ? W * 0.5 - 200 * size : cam.ax, inRoom ? cam.ay : H * 0.5); // the services sit by the open rack
      k.f2('uShift', cam.shx * (inRoom ? 1 : 1.5), cam.shy);
      k.f1('uLive', smooth(0.2, 0.9, open));
      k.f1('uSpace', inRoom ? 1 : 0.85 - 0.62 * power);
      k.f1('uPower', finale ? power : 0);
      gl.uniformMatrix3fv(room.u.uH, false, hRoom);
      draw();
    } else if (wall) {
      const k = use(wall, [['uLab', tWall]]);
      k.f1('uScale', cam.ws);
      k.f2('uAnchor', cam.wx, cam.wy);
      for (let i = 0; i < 6; i++) lit[i] += ((i === S.hover ? 1 : 0) - lit[i]) * ease(8);
      gl.uniform1fv(wall.u.uLit, lit);
      gl.uniformMatrix3fv(wall.u.uH, false, hWall);
      draw();
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (inRoom) {
      const k = use(mon, [['uTex', tMon]]);
      gl.uniform4f(mon.u.uBox, 150, 225, 1190, 756);
      k.f1('uScale', cam.s);
      k.f1('uZoom', cam.zoom);
      k.f2('uAnchor', cam.ax, cam.ay);
      k.f2('uShift', cam.shx, cam.shy);
      k.f1('uFlood', smooth(0.04, 0.4, u));
      k.f1('uOpen', smooth(0.25, 0.5, open) * (0.9 + 0.1 * Math.sin(time * 31) * (kick > 0.1 ? 1 : 0)));
      draw();
    }
    // the robot leans in from the left
    const wantBot = (u > SWAP && u < AT.about + SWAP) || u > 6.66 ? 1 : 0;
    if (wantBot && bot01 < 0.02) waveT = time + 0.55;
    bot01 += (wantBot - bot01) * ease(wantBot ? 4.2 : 6);
    if (bot && !inWall && bot01 > 0.004) {
      const since = time - waveT;
      const hello = since > 0 && since < 2.6 ? Math.sin(since * 7.2) * Math.sin((since / 2.6) * Math.PI) : 0;
      wave += (hello * 0.2 + Math.sin(time * 0.9) * 0.012 - wave) * ease(14);
      if (time > nextBlink) {
        blink = 1;
        nextBlink = time + 2.2 + Math.random() * 4;
      }
      blink = Math.max(0, blink - dt * 6.5);
      nod += (S.talk * Math.sin(time * 6) - nod) * ease(8);
      const tall = W / H < 0.85;
      const bs = tall ? Math.min((H * 0.5) / 726, (W * 1.25) / 1030) : Math.min((H * 0.83) / 726, (W * 0.64) / 900);
      const e = reduced ? 1 : bot01;
      const px = (tall ? -0.16 : -0.125) * 1030 * bs - (1 - e) * 1030 * bs * 0.9 + mouse.lx * -10;
      const py = H + 14 + (1 - e) * H * 0.12 + mouse.ly * -5;
      const a = (1 - e) * -0.34 + Math.sin(time * 0.7) * 0.006;
      const c = Math.cos(a), s = Math.sin(a), w = 1030 * bs, h = 726 * bs;
      const k = use(bot, [['uTex', tBot], ['uDep', tBotD], ['uFace', tFace]]);
      // (0,0)…(1,1) → rotate about the lower-left corner
      gl.uniformMatrix3fv(bot.u.uM, false, [w * c, w * s, 0, -h * s, h * c, 0, px + h * s, py - h * c, 1]);
      gl.uniform4f(bot.u.uBox, BOT_BOX[0], BOT_BOX[1], BOT_BOX[2], BOT_BOX[3]);
      const hx = px + 560 * bs, hy = py - 560 * bs;
      k.f2('uLook', clamp((mouse.sx - hx) / (W * 0.5), -1, 1), clamp((mouse.sy - hy) / (H * 0.5), -1, 1));
      k.f1('uFix', finale ? power : 0);
      k.f1('uWave', wave);
      k.f1('uBlink', Math.sin(blink * Math.PI));
      k.f1('uTalk', S.talk * Math.abs(Math.sin(time * 13) * Math.sin(time * 4.7)));
      k.f1('uNod', nod);
      k.f1('uAlpha', reduced ? bot01 : 1);
      draw();
    }
    if (flood && fl > 0.002) {
      const k = use(flood, []);
      k.f1('uAmt', Math.min(1, fl));
      k.f1('uLow', smooth(3.66, 3.95, u) * (1 - smooth(6.25, 6.55, u)));
      k.f1('uZoomIn', u * 0.8 + S.dive * 1.2 + time * 0.03);
      draw();
    }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const k = use(post, [['uScene', tScene]]);
    k.f1('uGlitch', g);
    const quiet = smooth(2.68, 2.95, u) * (1 - smooth(3.35, 3.6, u)); // the room steps back while you read
    k.f1('uDim', smooth(0, 0.35, open) * (1 - 0.5 * quiet));
    draw();
    after?.();

    // trade resolution for smoothness on slow GPUs; ignore throttled (covered) windows
    if (gap > 250) since = 0;
    if (!since) {
      since = now;
      frames = 0;
    }
    frames++;
    if (now - since > 1000) {
      const fps = (frames * 1000) / (now - since);
      let next = dpr;
      if (fps < 44) {
        next = Math.max(0.6, dpr * 0.85);
        steady = -8;
      } else if (fps > 57 && ++steady > 4) next = Math.min(maxDpr, dpr * 1.1);
      if (Math.abs(next - dpr) > 0.01) {
        dpr = next;
        resize();
      }
      canvas.dataset.perf = `${fps.toFixed(0)}fps @${dpr.toFixed(2)}`;
      since = now;
      frames = 0;
    }
  };
  requestAnimationFrame(frame);

  return {
    state: S,
    onFrame: (f: () => void) => (after = f),
    glitch: (v: number) => (S.glitch = Math.max(S.glitch, v)),
    pulseAt: (px: number, py: number) => Object.assign(pulse, { x: px, y: py, t: time }),
    /** the glass of the hero monitor, at rest, plus its live transform */
    screen() {
      const w = SCREEN.w * cam.s, h = SCREEN.h * cam.s;
      return { x: cam.ax + (SCREEN.x - CX) * cam.s, y: cam.ay + (SCREEN.y - CY) * cam.s, w, h, zoom: cam.zoom, dx: cam.shx * 0.62, dy: cam.shy * 0.62, ox: cam.ax, oy: cam.ay };
    },
    /** css matrix3d laying a w×h box onto wall screen i */
    wallMatrix(i: number, w: number, h: number) {
      const q = WALL_SCREENS[i].map(([a, b]) => [a * cam.ws + cam.wx, b * cam.ws + cam.wy]) as Quad;
      const m = squareTo(q);
      return `matrix3d(${[m[0] / w, m[3] / w, 0, m[6] / w, m[1] / h, m[4] / h, 0, m[7] / h, 0, 0, 1, 0, m[2], m[5], 0, 1].map((v) => v.toFixed(7)).join(',')})`;
    },
    wallScale: () => cam.ws,
  };
}
