// Shaders for the lab. Coordinates called "photo" are pixels of the 1344×756 source image.
export const QUAD = `#version 300 es
in vec2 a; out vec2 v;
void main(){ v = a*.5+.5; gl_Position = vec4(a,0.,1.); }`;

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uRes;      // css px
uniform float uTime, uScale, uDolly, uDpr;
uniform vec2 uAnchor, uShift, uMouse; // css px, y down
uniform vec3 uPulse;    // x, y, age (s)
uniform sampler2D uAtlas, uMsg;
in vec2 v; out vec4 o;
const vec2 C = vec2(671.,377.);
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float persp(float d){ return 1./max(.12, 1.-uDolly*min(d,.74)); }

// one glyph of falling code. g: position in character cells (y down). → brightness, head
vec2 rain(vec2 g, float seed, float speedK){
  float col = floor(g.x), row = floor(g.y);
  float a = h1(col+seed*31.7), b = h1(col*1.7+seed*7.3+3.), c = h1(col*2.3+seed+9.);
  float period = 46.+a*40., len = 9.+c*24.;
  float y = mod(uTime*mix(3.5,12.,b)*speedK + a*period - row, period);
  if(y > len) return vec2(0.);
  float id = texelFetch(uMsg, ivec2(int(mod(col+seed*17.,64.)), int(mod(row,64.))), 0).r*255.;
  float sw = h2(vec2(col*3.1+seed,row+floor(uTime*7.)*.37));
  if(sw > .975 || y < 1.) id = floor(h2(vec2(row+seed,col+floor(uTime*14.)))*96.);
  vec2 f = fract(g);
  vec2 at = (vec2(mod(id,16.), floor(id/16.)) + f)/vec2(16.,8.);
  float k = textureGrad(uAtlas, at, dFdx(g)/vec2(16.,8.), dFdy(g)/vec2(16.,8.)).r;
  return vec2(k*pow(1.-y/len,1.5), k*step(y,1.));
}
vec3 ink(vec2 r){ return vec3(.10,.95,.42)*r.x + vec3(.75,1.,.86)*r.y*.9; }
float pulse(vec2 p){ float d = length(p-uPulse.xy)-uPulse.z*1150.; return exp(-d*d/3600.)*exp(-uPulse.z*2.2); }
`;

export const ROOM = HEAD + `
uniform sampler2D uLab, uLabOn, uDepth;
uniform mat3 uH[8];
uniform float uLive, uSpace, uPower;
float disp(vec2 q){ return texture(uDepth, q/vec2(1344.,756.)).r; }
vec2 part(vec2 p){ vec2 d = p-uMouse; return p - d/(length(d)+1.)*70.*exp(-dot(d,d)/16000.); }
void main(){
  vec2 p = vec2(v.x,1.-v.y)*uRes;
  // walk the pixel back through the depth map: near things grow and shift more than far ones
  float d = .2; vec2 q;
  for(int i=0;i<5;i++){ q = C+(p-uAnchor-uShift*d)/(uScale*persp(d)); d = mix(d,disp(q),.8); }
  vec2 uv = clamp(q/vec2(1344.,756.),.001,.999);
  vec3 c = texture(uLab,uv).rgb;
  float led = smoothstep(.10,.24,c.g-c.r)*smoothstep(.25,.5,c.g)*step(q.y,545.);
  if(uPower>0.) c = mix(c, texture(uLabOn,uv).rgb, uPower);

  // server lights blink one by one
  vec2 cell = floor(q/vec2(5.,4.));
  float on = step(.36,h2(cell+floor(uTime*(1.5+5.*h2(cell)))*.71));
  c *= mix(1., .25+1.35*on, led*uLive);
  c += vec3(.05,.5,.22)*led*on*.5;

  // the open rack keeps shorting
  float burst = step(.62,h1(floor(uTime*1.7)))*(.35+.65*h1(floor(uTime*27.)));
  float r = length((q-vec2(962.,376.))*vec2(1.,.9));
  c += vec3(1.,.62,.30)*burst*(exp(-r*r/60.)*1.3+exp(-r/46.)*.34)*uLive*(1.-uPower);
  for(int i=0;i<9;i++){
    float fi=float(i), life=fract(uTime*.9+h1(fi)), n=floor(uTime*.9+h1(fi));
    float an=-2.6+2.4*h1(n*3.1+fi), sp=40.+80.*h1(n+fi*5.);
    vec2 s=vec2(962.,376.)+vec2(cos(an),sin(an))*sp*life+vec2(0.,150.*life*life);
    vec2 e=q-s; c += vec3(1.,.7,.35)*exp(-dot(e,e)/1.6)*(1.-life)*1.4*uLive*(1.-uPower)*step(.35,h1(n*1.3+fi));
  }

  // workstations: rain, a loss curve, an attention map
  for(int i=0;i<8;i++){
    vec3 w = uH[i]*vec3(q,1.); vec2 s = w.xy/w.z;
    if(w.z>0. && s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.){
      float fi=float(i), k = mod(fi,3.), t=uTime;
      float edge = smoothstep(0.,.05,min(min(s.x,1.-s.x),min(s.y,1.-s.y)));
      vec3 m = vec3(.01,.07,.04);
      if(k<.5) m += ink(rain(vec2(s.x*26.,s.y*12.),fi+3.,.6));
      else if(k<1.5){
        float x=s.x*1.1-.05, y=.82-.62*exp(-x*3.4)*1.-.0;
        float l = .16+.66*(1.-exp(-x*3.6))+ (h2(vec2(floor(x*46.),fi))-.5)*.10*exp(-x*2.);
        float seen = step(x, fract(t*.06+fi*.3)*1.25);
        m += vec3(.2,1.,.5)*smoothstep(.035,.0,abs(s.y-l))*seen;
        m += vec3(.05,.28,.14)*(step(.97,fract(s.x*8.))+step(.95,fract(s.y*5.)))*.6;
      } else {
        vec2 b=floor(s*vec2(14.,9.)); float a=exp(-abs(b.x/14.-b.y/9.)*5.)*.8+h2(b+floor(t*1.2+fi))*.4;
        m += vec3(.08,.85,.40)*a*a*.8;
      }
      m *= .62+.38*step(.06,h1(floor(t*11.)+fi*3.));
      c = mix(c, mix(m*.62+c*.5, c*.42+m*.5, uPower), edge*uLive);
    }
  }

  // code rain standing in the room: three curtains, hidden by whatever is in front of them
  vec2 pp = part(p); float ring = pulse(p);
  float near = exp(-dot(p-uMouse,p-uMouse)/26000.);
  for(int i=0;i<3;i++){
    float P = i==0?.10:(i==1?.27:.50);
    vec2 g = C+(pp-uAnchor-uShift*P)/(uScale*persp(P));
    vec2 cs = vec2(1.,1.55)*mix(6.2,15.,P*1.6);
    float vis = smoothstep(P+.05,P-.0,d);
    float floorY = 480.+165.*P;
    float seed = float(i)*5.+1.;
    vec2 k = rain(g/cs,seed,1.)*step(g.y,floorY)*vis;
    float gate = smoothstep(.35,.75,h1(floor(g.x/cs.x)*.71+seed));
    c += ink(k)*gate*(.34+.75*near+3.*ring)*mix(.55,1.,P*2.)*uSpace;
    // the polished floor gives a little of it back
    float onFloor = smoothstep(.16,.05,abs(d-(q.y-480.)/165.))*step(floorY,q.y);
    vec2 m = vec2(g.x+sin(g.y*.9)*1.5, 2.*floorY-g.y);
    c += ink(rain(m/cs,seed,1.))*gate*onFloor*.13*uSpace;
  }
  c += c*near*.35;
  o = vec4(c,1.);
}`;

// the big monitor and desk, cut out as their own layer
export const MON_VS = `#version 300 es
in vec2 a; out vec2 v; out vec2 q;
uniform vec4 uBox; uniform vec2 uRes, uAnchor, uShift; uniform float uScale, uZoom;
void main(){ v=a*.5+.5; v.y=1.-v.y; q=mix(uBox.xy,uBox.zw,v);
  vec2 p=uAnchor+uShift*.62+(q-vec2(671.,377.))*uScale*uZoom;
  gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.); }`;
export const MON = HEAD + `
in vec2 q; uniform sampler2D uTex; uniform float uFlood, uOpen;
void main(){
  vec4 c = texture(uTex,v);
  vec2 s=(q-vec2(423.,237.))/vec2(496.,281.);
  if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.){
    vec2 m=min(s,1.-s); float e=min(m.x*1.77,m.y);
    c.rgb = mix(vec3(.006,.026,.017), c.rgb, .4) + vec3(.02,.20,.10)*exp(-e*26.)*.7;
    vec2 k=rain(vec2(s.x*76.,s.y*27.),21.,1.);
    c.rgb += ink(k)*(mix(.13,1.,uFlood));
    c.rgb *= uOpen;
  }
  o=vec4(c.rgb*c.a,c.a);
}`;

export const BOT_VS = `#version 300 es
in vec2 a; out vec2 v;
uniform mat3 uM; uniform vec2 uRes;
void main(){ v=a*.5+.5; v.y=1.-v.y; v.x*=1.14; vec3 p=uM*vec3(v,1.); // a little wider than the picture, so a wave is never cut off

  gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.); }`;
export const BOT = HEAD + `
uniform sampler2D uTex, uDep, uFace; uniform float uFix; uniform vec4 uBox; uniform vec2 uLook; uniform float uWave, uBlink, uTalk, uAlpha, uNod;
float inside(vec2 u){ return step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.); }
vec2 turn(vec2 p, vec2 c, float a){ p-=c; float s=sin(a), k=cos(a); return c+vec2(k*p.x+s*p.y,-s*p.x+k*p.y); }
void main(){
  vec2 q = mix(uBox.xy,uBox.zw,v);
  q.y += sin(uTime*1.5)*1.6*smoothstep(720.,300.,q.y);               // breathing servos
  // the waving forearm is its own layer, bending at the elbow, so nothing else can be dragged along
  vec2 arm = turn(q,vec2(888.,694.),uWave*smoothstep(10.,190.,length(q-vec2(888.,694.))));
  float isBody = 1.-smoothstep(850.,885.,q.x), isArm = smoothstep(850.,885.,arm.x);
  arm -= uLook*vec2(9.,5.)*(texture(uDep,(arm-uBox.xy)/(uBox.zw-uBox.xy)).r-.5);
  float head = 1.-smoothstep(.84,1.26,length((q-vec2(704.,196.))/vec2(178.,206.)));
  q = mix(q, turn(q,vec2(652.,392.),uLook.x*.055+uNod*.02)-vec2(uLook.x*5.,uLook.y*5.+uNod*3.), head);
  float dp = texture(uDep,(q-uBox.xy)/(uBox.zw-uBox.xy)).r;
  // false rotation: near parts of the face slide further than far ones
  q -= uLook*vec2(26.,17.)*(dp-.80)*head + uLook*vec2(9.,5.)*(dp-.5)*(1.-head);
  // the jaw works while it talks
  float jaw = smoothstep(296.,306.,q.y+(q.x-680.)*-.28)*head*smoothstep(400.,372.,q.y);
  q.y -= uTalk*7.*jaw;
  vec2 uv=(q-uBox.xy)/(uBox.zw-uBox.xy);
  vec4 c = inside(uv)*texture(uTex,uv)*vec4(vec3(1.),isBody);
  vec2 av=(arm-uBox.xy)/(uBox.zw-uBox.xy);
  vec4 f = inside(av)*texture(uTex,av)*vec4(vec3(1.),isArm);
  float al = min(1.,c.a+f.a);
  c = vec4(al>0. ? (c.rgb*c.a+f.rgb*f.a)/(c.a+f.a) : vec3(0.), al);
  vec2 fv=(q-vec2(540.,30.))/vec2(330.,380.);
  if(uFix>0.&&fv.x>0.&&fv.x<1.&&fv.y>0.&&fv.y<1.) c.rgb=mix(c.rgb,texture(uFace,fv).rgb,uFix*(1.-smoothstep(.80,1.0,length((q-vec2(704.,200.))/vec2(160.,185.)))));
  // dress the plastic in the room's light
  c.rgb = pow(c.rgb,vec3(1.2))*vec3(.93,.95,.86);
  c.rgb *= mix(.42,1.04,smoothstep(760.,330.,q.y));
  vec2 eye=vec2(661.,194.); float r=length(q-eye);
  float lit=(1.-uBlink)*(.86+.14*sin(uTime*23.)*step(.8,h1(floor(uTime*5.))));
  c.rgb *= mix(1., mix(.16,1.,lit), smoothstep(34.,27.,r));
  float core=length(q-eye-uLook*vec2(8.,6.));
  c.rgb += vec3(.45,1.,.68)*(exp(-core*core/70.)*1.1+exp(-core*core/420.)*.5)*lit*c.a;
  c.rgb += vec3(.10,.85,.42)*exp(-r/44.)*.5*lit*c.a;
  vec2 eye2=vec2(769.,235.); float r2=length(q-eye2);
  c.rgb *= mix(1., mix(.16,1.,lit), smoothstep(32.,25.,r2)*uFix);
  float core2=length(q-eye2-uLook*vec2(8.,6.));
  c.rgb += (vec3(.45,1.,.68)*(exp(-core2*core2/60.)+exp(-core2*core2/380.)*.45)+vec3(.10,.85,.42)*exp(-r2/44.)*.45)*lit*uFix*c.a;
  // loose circuits in the skull
  float led=smoothstep(.12,.3,c.g-c.r)*step(q.y,150.);
  c.rgb += vec3(.1,.9,.4)*led*step(.5,h1(floor(uTime*8.)+floor(q.x/14.)))*c.a;
  // code light running over the metal
  vec2 k=rain(q/vec2(13.,20.),33.,.8); c.rgb += ink(k)*.10*c.a*smoothstep(.2,.7,dot(c.rgb,vec3(.33)));
  c.rgb *= c.a; o=c*uAlpha;
}`;

export const FLOOD = HEAD + `
uniform float uAmt, uZoomIn, uLow;
void main(){
  vec2 p=vec2(v.x,1.-v.y)*uRes, c=uRes*.5;
  vec3 s=vec3(.004,.016,.010);
  for(int i=0;i<3;i++){
    float z=fract(uZoomIn+float(i)/3.), k=mix(.35,3.4,z*z), a=sin(z*3.1416);
    vec2 g=((p-c)/k+c)/vec2(13.,20.);
    s+=(ink(rain(g,float(i)*4.+40.,1.))+ink(rain(g+vec2(0.,23.),float(i)*4.+71.,1.3))*.7)*a*1.35;
  }
  s*=mix(1.,.20,uLow); // the timeline is read inside the rain, so it goes quiet there
  o=vec4(s,1.)*uAmt;
}`;

export const POST = HEAD + `
uniform sampler2D uScene; uniform float uGlitch, uDim;
void main(){
  vec2 uv=v, p=vec2(v.x,1.-v.y)*uRes;
  float ring=pulse(p); vec2 dir=(p-uPulse.xy)/(length(p-uPulse.xy)+1.);
  uv -= vec2(dir.x,-dir.y)*ring*.02;
  float t=floor(uTime*18.), row=floor(uv.y*mix(14.,42.,h1(t)));
  float cut=step(1.-.34*uGlitch,h2(vec2(row,t)));
  uv.x += (h2(vec2(row+3.,t))-.5)*.16*cut*uGlitch;
  float s=.0012+.011*uGlitch*(.4+cut)+ring*.006;
  vec3 c=vec3(texture(uScene,uv+vec2(s,0.)).r,texture(uScene,uv).g,texture(uScene,uv-vec2(s,0.)).b);
  c += vec3(.02,.5,.25)*cut*uGlitch*step(.82,h2(vec2(row*2.,t+floor(uv.x*9.))))*.6;
  c *= 1.-.52*pow(length((v-.5)*vec2(1.05,1.)),2.2)*1.6;
  c *= .965+.035*sin(p.y*3.1416);
  c += (h2(p*uDpr+fract(uTime)*91.)-.5)*.035;
  o=vec4(c*uDim,1.);
}`;

export const WALL = HEAD + `
uniform sampler2D uLab; uniform mat3 uH[6]; uniform float uLit[6];
void main(){
  vec2 p=vec2(v.x,1.-v.y)*uRes, q=(p-uAnchor)/uScale;
  vec3 c=texture(uLab,clamp(q/vec2(1344.,756.),.001,.999)).rgb*.92;
  float near=exp(-dot(p-uMouse,p-uMouse)/50000.), ring=pulse(p);
  c+=c*near*.8;
  for(int i=0;i<6;i++){
    vec3 w=uH[i]*vec3(q,1.); vec2 s=w.xy/w.z, e=abs(s-.5)-.5; float fi=float(i);
    vec2 m=min(s,1.-s);
    if(m.x>0.&&m.y>0.){
      float edge=min(m.x*1.8,m.y), on=uLit[i];
      vec2 r=rain(vec2(s.x*54.,s.y*20.),fi*3.+50.,.8);
      c+=ink(r)*(.15+.22*on+1.5*ring);
      c+=vec3(.02,.30,.15)*exp(-edge*13.)*(.35+1.4*on)+vec3(.0,.05,.026)*on;
      c*=.9+.1*step(.05,h1(floor(uTime*12.)+fi*7.));
    } else {
      float d=length(max(e,0.)*vec2(346.,193.)); // glow spilling on the wall around a lit screen
      c+=vec3(.05,.55,.27)*exp(-d/26.)*uLit[i]*.35;
    }
  }
  o=vec4(c,1.);
}`;
