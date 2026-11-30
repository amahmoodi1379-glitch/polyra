"use client";

import { useEffect, useRef } from "react";
import { BRAND, OctoFace } from "@/components/brand/octo";
import { reducedMotion } from "./motion";
import { buzz, sfx } from "./sfx";

/**
 * The start button (DESIGN.md, «The jelly»; DECISIONS.md 30 Nov 2026): the Polyra octopus as a WebGL jelly.
 * Its round glossy head and four short arms breathe, squash under the finger, ripple from the touch point
 * and lean toward the pointer; the drawn face rides the same squash, its eyes follow the finger, blink and
 * glance around. When the day's plan is done (`poke`) it sleeps, and a tap only wakes it for a moment.
 * Pressed to start, it winks and lifts. Without WebGL the same body, rendered once (`octo-body.webp`),
 * stands in; under reduced motion it is drawn once and stays still.
 */

const FS = `precision highp float;
uniform vec2 res; uniform float t; uniform float sq; uniform vec2 tp; uniform float rip; uniform vec2 m; uniform float lift;
uniform vec3 cA; uniform vec3 cB; uniform vec3 cC; uniform float dark;
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float cap(vec2 p,vec2 a,vec2 b,float r){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
vec2 Q(vec2 p){vec2 q=p; q.x/=1.+.16*sq; q.y/=1.-.18*sq; q.y+=.09*sq; return q/lift;}
/* the four arms: a root under the head, a knee, and a tip that curls outward */
void arm(int i,out vec2 a,out vec2 b,out vec2 c){
  float fi=float(i), s=fi<1.5?-1.:1.; bool o=(i==0||i==3);
  float sw=.022*sin(t*1.25+fi*1.7);
  a=vec2(s*(o?.30:.11),o?-.34:-.40);
  b=vec2(s*(o?.50:.17)+sw*.6,o?-.53:-.63);
  c=vec2(s*(o?.64:.32)+sw,o?-.41:-.68)+vec2(0.,.016*sin(t*1.5+fi*2.));
}
float body(vec2 p){
  vec2 q=Q(p);
  vec2 h=q-vec2(0.,.11); float a=atan(h.y,h.x), r=length(h);
  float w=.012*sin(2.*a+t*.9)+.009*sin(3.*a-t*1.1+1.3);
  float rd=length(p-tp); w+=.03*exp(-rip*2.6)*sin(rd*20.-rip*16.)*exp(-rd*1.8);
  w+=.04*max(0.,dot(h/(r+1e-4),m));
  float d=r-(.59+w);
  for(int i=0;i<4;i++){vec2 A,B,C;arm(i,A,B,C); float r0=(i==0||i==3)?.11:.118;
    float e=smin(cap(q,A,B,r0),cap(q,B,C,r0*.8),.05); d=smin(d,e,.12);}
  return d*lift;
}
float H(vec2 p){float x=clamp(-body(p)/.30,0.,1.);return sqrt(1.-(1.-x)*(1.-x));}
void main(){
 float s=min(res.x,res.y);
 vec2 p=(gl_FragCoord.xy*2.-res)/s;
 float e=2./s;
 float d=body(p);
 float al=1.-smoothstep(-e,e,d);
 vec2 sp0=(p-vec2(0.,-.70))*vec2(1.05,5.2);
 float sa=exp(-dot(sp0,sp0)*2.2)*mix(.20,.5,dark);
 vec3 shc=mix(vec3(.36,.05,.17),vec3(0.),dark);
 if(al<.002){gl_FragColor=vec4(shc*sa,sa);return;}
 float k=.018; float hx=H(p+vec2(k,0.))-H(p-vec2(k,0.)), hy=H(p+vec2(0.,k))-H(p-vec2(0.,k));
 vec3 n=normalize(vec3(-hx/(2.*k)*.34,-hy/(2.*k)*.34,1.));
 vec2 q=Q(p);
 vec3 L=normalize(vec3(-.45,.6,.66));
 float df=clamp(dot(n,L),0.,1.);
 float wrap=clamp((dot(n,L)+.35)/1.35,0.,1.);
 float up=smoothstep(-.7,.75,q.y);
 vec3 base=mix(cC,cA,.55+.45*up);
 vec3 col=base*(.74+.42*wrap);
 col=mix(col,cB,.28*pow(df,3.)*up);
 /* one suction cup under each arm tip, like the drawings */
 float cup=9.,cupIn=9.;
 for(int i=0;i<4;i++){vec2 A,B,C;arm(i,A,B,C); vec2 dir=normalize(C-B); vec2 nrm=vec2(-dir.y,dir.x); if(nrm.y>0.) nrm=-nrm;
   vec2 c1=mix(B,C,.55)+nrm*.03;
   cup=min(cup,length(q-c1)-.04); cupIn=min(cupIn,length(q-c1)-.019);}
 float cm=1.-smoothstep(-e,e,cup*lift), ci=1.-smoothstep(-e,e,cupIn*lift);
 col=mix(col,vec3(1.,.72,.82)*(.92+.12*df),cm*.95); col=mix(col,vec3(.98,.55,.68),ci*.8);
 /* clay gloss: a soft broad sheen and the painted highlight of the drawings */
 vec3 Hh=normalize(L+vec3(0.,0.,1.));
 float spec=pow(clamp(dot(n,Hh),0.,1.),40.);
 col+=vec3(1.,.9,.94)*spec*.35;
 vec2 hq=q-vec2(-.27,.47); hq=mat2(.82,.57,-.57,.82)*hq; hq.y*=2.3;
 float hl=1.-smoothstep(.075,.115,length(hq));
 col=mix(col,vec3(1.,.93,.96),hl*.72);
 vec2 hd=q-vec2(-.43,.30); float hl2=1.-smoothstep(.022,.036,length(hd));
 col=mix(col,vec3(1.,.93,.96),hl2*.55);
 float fr=pow(1.-n.z,2.4);
 col+=cB*fr*.35;
 col=min(col,vec3(1.));
 float a=al+sa*(1.-al);
 gl_FragColor=vec4(col*al+shc*sa*(1.-al),a);
}`;
const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const hex = (value: string): [number, number, number] => {
  const v = parseInt(value.trim().replace("#", ""), 16) || 0;
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
};

type Body = {
  sq: number;
  v: number;
  target: number;
  lift: number;
  lv: number;
  liftTarget: number;
  tp: [number, number];
  pressAt: number;
  m: [number, number];
  mt: [number, number];
  /** Where the eyes look, and where they are heading (body units, at most 1). */
  g: [number, number];
  gt: [number, number];
  /** The pointer is on the page, so the eyes follow it instead of glancing around. */
  hover: boolean;
  last: number;
  time: number;
};

export type JellyMode = "launch" | "poke";

export function Jelly({ label, describedBy, mode, onActivate }: { label: string; describedBy?: string; mode: JellyMode; onActivate: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fallback = useRef<HTMLImageElement>(null);
  const face = useRef<SVGSVGElement>(null);
  const body = useRef<Body>({
    sq: 0,
    v: 0,
    target: 0,
    lift: 1,
    lv: 0,
    liftTarget: 1,
    tp: [9, 9],
    pressAt: -99,
    m: [0, 0],
    mt: [0, 0],
    g: [0, 0],
    gt: [0, 0],
    hover: false,
    last: 0,
    time: 2.4,
  });
  const busy = useRef(false);
  const latest = useRef({ mode, onActivate });
  useEffect(() => {
    latest.current = { mode, onActivate };
  });
  const asleep = mode === "poke";

  useEffect(() => {
    const btn = button.current!;
    const cv = canvas.current!;
    const img = fallback.current!;
    const fc = face.current!;
    const pupils = Array.from(fc.querySelectorAll<SVGGElement>(".pupil"));
    const st = body.current;
    const timers = new Set<number>();
    const later = (run: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        run();
      }, ms);
      timers.add(id);
    };

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      gl = null;
    }
    let U: Record<string, WebGLUniformLocation | null> = {};
    if (gl) {
      const shader = (type: number, source: string) => {
        const s = gl!.createShader(type)!;
        gl!.shaderSource(s, source);
        gl!.compileShader(s);
        return s;
      };
      const program = gl.createProgram()!;
      gl.attachShader(program, shader(gl.VERTEX_SHADER, VS));
      gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) gl = null;
      else {
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(program, "p");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        gl.clearColor(0, 0, 0, 0);
        U = Object.fromEntries(["res", "t", "sq", "tp", "rip", "m", "lift", "cA", "cB", "cC", "dark"].map((key) => [key, gl!.getUniformLocation(program, key)]));
      }
    }
    if (!gl) btn.classList.add("no-gl");

    const size = () => {
      if (!gl) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(cv.clientWidth * dpr));
      const h = Math.max(1, Math.round(cv.clientHeight * dpr));
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
        gl.viewport(0, 0, w, h);
        gl.uniform2f(U.res, w, h);
      }
    };
    const sleeping = () => fc.dataset.mood === "sleep";
    const draw = (now: number) => {
      const dt = Math.min(0.033, Math.max(0, (now - (st.last || now)) / 1000));
      st.last = now;
      const still = reducedMotion();
      if (!still) {
        st.v += (-260 * (st.sq - st.target) - 13 * st.v) * dt;
        st.sq += st.v * dt;
        st.lv += (-200 * (st.lift - st.liftTarget) - 14 * st.lv) * dt;
        st.lift += st.lv * dt;
        st.m[0] += (st.mt[0] - st.m[0]) * 0.08;
        st.m[1] += (st.mt[1] - st.m[1]) * 0.08;
        st.g[0] += (st.gt[0] - st.g[0]) * 0.14;
        st.g[1] += (st.gt[1] - st.g[1]) * 0.14;
        // Asleep, it breathes slower.
        st.time += dt * (sleeping() ? 0.45 : 1);
      } else {
        Object.assign(st, { sq: 0, lift: 1, m: [0, 0], g: [0, 0] });
      }
      const t = still ? 2.4 : st.time;
      if (gl) {
        size();
        gl.uniform1f(U.t, t);
        gl.uniform1f(U.sq, st.sq);
        gl.uniform1f(U.lift, st.lift);
        gl.uniform2f(U.tp, st.tp[0], st.tp[1]);
        gl.uniform1f(U.rip, still ? 9 : (now - st.pressAt) / 1000);
        gl.uniform2f(U.m, st.m[0], st.m[1]);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      // The face rides the body: the shader squashes about the centre and drops it by .09·sq.
      const R = (cv.clientWidth || 300) / 2;
      const breath = still ? 0 : (sleeping() ? 0.02 : 0.01) * Math.sin(t * 1.6);
      const sx = (1 + 0.16 * st.sq) * (1 + breath) * st.lift;
      const sy = (1 - 0.18 * st.sq) * (1 - breath) * st.lift;
      const dx = st.m[0] * 4;
      const dy = 0.09 * st.sq * (1 - 0.18 * st.sq) * R - st.m[1] * 4;
      fc.style.transform = `translate(-50%,-50%) translate(${dx.toFixed(2)}px,${dy.toFixed(2)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
      if (!gl) img.style.transform = `translate(0px,${(0.09 * st.sq * R).toFixed(2)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
      const px = (st.g[0] * 5).toFixed(2);
      const py = (-st.g[1] * 5).toFixed(2);
      for (const p of pupils) p.style.transform = sleeping() || fc.dataset.mood === "wink" ? "" : `translate(${px}px,${py}px)`;
    };
    const readColors = () => {
      if (gl) {
        const cs = getComputedStyle(btn);
        for (const key of ["a", "b", "c"]) gl.uniform3fv(U[`c${key.toUpperCase()}`], hex(cs.getPropertyValue(`--j-${key}`)));
        gl.uniform1f(U.dark, parseFloat(cs.getPropertyValue("--j-dark")) || 0);
      }
      draw(performance.now());
    };

    const toBody = (event: PointerEvent): [number, number] => {
      const box = cv.getBoundingClientRect();
      const s = Math.min(box.width, box.height);
      return [((event.clientX - box.left) * 2 - box.width) / s, -((event.clientY - box.top) * 2 - box.height) / s];
    };
    const down = (event: PointerEvent) => {
      st.target = 1;
      st.tp = toBody(event);
      st.pressAt = performance.now();
      sfx("press", 0.45);
      buzz(6);
    };
    const release = () => {
      st.target = 0;
    };
    const move = (event: PointerEvent) => {
      const [x, y] = toBody(event);
      const l = Math.hypot(x, y) || 1;
      st.mt = l < 1.2 ? [(x / l) * Math.min(1, l), (y / l) * Math.min(1, l)] : [0, 0];
    };
    const leave = () => {
      st.mt = [0, 0];
      st.target = 0;
    };
    // The eyes follow the finger or the pointer anywhere on the page.
    const look = (event: PointerEvent) => {
      const box = cv.getBoundingClientRect();
      const r = box.width / 2 || 1;
      let x = (event.clientX - (box.left + r)) / (r * 2.4);
      let y = -(event.clientY - (box.top + box.height / 2)) / (r * 2.4);
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      st.gt = [x, y];
      st.hover = true;
    };
    const away = () => {
      st.hover = false;
      st.gt = [0, 0];
    };
    btn.addEventListener("pointerdown", down);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("pointermove", move);
    btn.addEventListener("pointerleave", leave);
    window.addEventListener("pointermove", look, { passive: true });
    document.documentElement.addEventListener("pointerleave", away);

    let visible = true;
    const seen = new IntersectionObserver((entries) => entries.forEach((entry) => (visible = entry.isIntersecting)));
    seen.observe(cv);
    const resized = new ResizeObserver(() => draw(performance.now()));
    resized.observe(cv);
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", readColors);
    const themed = new MutationObserver(readColors);
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    // A mood set by React (asleep, awake) is drawn at once even when the loop is still.
    const moody = new MutationObserver(() => draw(performance.now()));
    moody.observe(fc, { attributes: true, attributeFilter: ["data-mood"] });

    const active = () => visible && !document.hidden && !reducedMotion();
    const glance = () => {
      later(
        () => {
          if (active() && !st.hover && !sleeping()) {
            const a = Math.random() * Math.PI * 2;
            const r = Math.random() < 0.35 ? 0 : 0.35 + Math.random() * 0.45;
            st.gt = [Math.cos(a) * r, Math.sin(a) * r * 0.7];
          }
          glance();
        },
        1800 + Math.random() * 2600,
      );
    };
    const blink = () => {
      later(
        () => {
          if (active() && !sleeping() && fc.dataset.mood !== "wink") {
            fc.classList.add("blink");
            later(() => fc.classList.remove("blink"), 120);
            if (Math.random() < 0.18)
              later(() => {
                fc.classList.add("blink");
                later(() => fc.classList.remove("blink"), 110);
              }, 280);
          }
          blink();
        },
        2600 + Math.random() * 3400,
      );
    };
    glance();
    blink();

    let frame = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!active()) {
        st.last = 0;
        return;
      }
      draw(now);
    };
    readColors();
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      for (const id of timers) window.clearTimeout(id);
      seen.disconnect();
      resized.disconnect();
      themed.disconnect();
      moody.disconnect();
      scheme.removeEventListener("change", readColors);
      btn.removeEventListener("pointerdown", down);
      btn.removeEventListener("pointerup", release);
      btn.removeEventListener("pointercancel", release);
      btn.removeEventListener("pointermove", move);
      btn.removeEventListener("pointerleave", leave);
      window.removeEventListener("pointermove", look);
      document.documentElement.removeEventListener("pointerleave", away);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  const activate = (event: React.MouseEvent) => {
    const st = body.current;
    const fc = face.current;
    const { mode: now, onActivate: run } = latest.current;
    // A keyboard press has no pointer: give it the same squash from the centre.
    if (event.detail === 0) {
      st.target = 1;
      st.pressAt = performance.now();
      st.tp = [0, 0.1];
      window.setTimeout(() => (st.target = 0), 110);
    }
    if (now === "poke") {
      // Woken for a moment, then back to sleep.
      sfx("droplet", 0.4);
      if (fc) {
        fc.dataset.mood = "open";
        window.setTimeout(() => {
          if (latest.current.mode === "poke" && face.current) face.current.dataset.mood = "sleep";
        }, 1400);
      }
      run();
      return;
    }
    if (busy.current) return;
    busy.current = true;
    sfx("arrival", 0.5);
    buzz(10);
    if (fc) fc.dataset.mood = "wink";
    window.setTimeout(() => (st.liftTarget = 1.18), 140);
    window.setTimeout(
      () => {
        run();
        // Back to rest if the page stays (a sheet, or the browser's back button).
        window.setTimeout(() => {
          st.liftTarget = 1;
          busy.current = false;
          if (face.current && latest.current.mode === "launch") face.current.dataset.mood = "open";
        }, 900);
      },
      reducedMotion() ? 0 : 480,
    );
  };

  return (
    <button ref={button} className="start" type="button" aria-label={label} aria-describedby={describedBy} onClick={activate}>
      <canvas ref={canvas} aria-hidden="true" />
      {/* The body without WebGL: a fixed brand file. */}
      <img ref={fallback} className="body-fallback" src={BRAND.body} alt="" aria-hidden="true" width={480} height={480} loading="lazy" decoding="async" draggable={false} />
      <OctoFace ref={face} mood={asleep ? "sleep" : "open"} />
    </button>
  );
}
