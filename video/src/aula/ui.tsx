import type React from "react";
import { useMemo } from "react";
import { Audio, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { back, eInOut, eOut, prog, rnd } from "../lib/anim";
import { body, display, hand, marker, mono, N } from "./theme";

/* ------------------------------------------------------------------ the page */

/** Wobble filter: every line on the page is slightly off, and the wobble "boils" a few times a second. */
export const Wobble: React.FC = () => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 4) % 6;
  return (
    <svg width={0} height={0} style={{ position: "absolute" }}>
      <defs>
        <filter id="wobble" filterUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080">
          <feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves={2} seed={seed + 3} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={5} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="wobble-soft" filterUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1080">
          <feTurbulence type="fractalNoise" baseFrequency="0.01" numOctaves={1} seed={seed + 11} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={2.5} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
};

/** The notebook page: paper, blue grid, red margin, spiral rings, a coffee ring, soft vignette. */
export const Page: React.FC<{ grid?: boolean; hasPaper: boolean }> = ({ grid = true, hasPaper }) => (
  <div style={{ position: "absolute", inset: 0, background: N.paper, overflow: "hidden" }}>
    {hasPaper ? <Img src={staticFile("aula/paper.png")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", mixBlendMode: "multiply", opacity: 0.55 }} /> : null}
    {grid ? (
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(${N.grid}66 1.5px, transparent 1.5px), linear-gradient(90deg, ${N.grid}66 1.5px, transparent 1.5px)`,
          backgroundSize: "54px 54px",
          backgroundPosition: "20px 12px",
        }}
      />
    ) : null}
    <div style={{ position: "absolute", left: 168, top: 0, bottom: 0, width: 3, background: `${N.margin}b0` }} />
    <div style={{ position: "absolute", left: 178, top: 0, bottom: 0, width: 2, background: `${N.margin}60` }} />
    {Array.from({ length: 11 }, (_, i) => (
      <div key={i} style={{ position: "absolute", left: 40, top: 40 + i * 96, width: 54, height: 54, borderRadius: 54, background: "#2a2a35", boxShadow: "inset 0 4px 8px rgba(0,0,0,.6), 0 0 0 5px #d8cfb8" }}>
        <div style={{ position: "absolute", left: -48, top: 20, width: 120, height: 12, borderRadius: 12, background: "linear-gradient(#c9ced6,#8d939c)", transform: "rotate(-4deg)", boxShadow: "0 3px 5px rgba(0,0,0,.35)" }} />
      </div>
    ))}
    <div style={{ position: "absolute", right: 120, bottom: 90, width: 190, height: 190, borderRadius: "50%", border: "9px solid rgba(120,70,30,.13)", boxShadow: "inset 0 0 18px rgba(120,70,30,.09)", transform: "rotate(18deg)" }} />
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at center, transparent 55%, rgba(80,50,20,.18) 100%)" }} />
  </div>
);

/* ------------------------------------------------------------------ pieces */

/** Fades and pops a child in at `at` (frames, local), with a little rotation settle. */
export const Pop: React.FC<{ at: number; out?: number; rotate?: number; x?: number; y?: number; from?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ at, out, rotate = 0, x = 0, y = 0, from = 0.4, style, children }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const p = back(prog(f, at, at + 16));
  const gone = out === undefined ? 0 : prog(f, out, out + 8);
  if (gone >= 1) return null;
  const scale = (from + (1 - from) * p) * (1 - gone * 0.2);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${rotate + (1 - p) * -8}deg) scale(${scale})`, opacity: Math.min(1, prog(f, at, at + 5)) * (1 - gone), transformOrigin: "50% 60%", ...style }}>{children}</div>
  );
};

/** A die-cut sticker: the PNG with a lift shadow, popping on at `at`. */
export const Sticker: React.FC<{ name: string; at: number; x: number; y: number; w: number; rotate?: number; out?: number; sound?: boolean; bob?: number }> = ({ name, at, x, y, w, rotate = -4, out, sound = true, bob = 0 }) => {
  const f = useCurrentFrame();
  const wob = bob ? Math.sin((f - at) / 18) * bob : 0;
  return (
    <>
      {sound ? <Sfx at={at} name="pop" volume={0.35} /> : null}
      <Pop at={at} out={out} rotate={rotate} x={x} y={y + wob} style={{ width: w }}>
        <Img src={staticFile(`aula/stickers/${name}.png`)} style={{ width: w, display: "block", filter: "drop-shadow(4px 7px 0 rgba(29,43,83,.20)) drop-shadow(0 12px 14px rgba(29,43,83,.18))" }} />
      </Pop>
    </>
  );
};

/** One sound effect from the Rialto purchases, played from `at` (local frame). */
export const Sfx: React.FC<{ at: number; name: "page" | "pop" | "scribble"; volume?: number }> = ({ at, name, volume = 0.4 }) => (
  <Sequence from={Math.max(0, at)} durationInFrames={60} layout="none">
    <Audio src={staticFile(`aula/sfx/${name}.mp3`)} volume={volume} />
  </Sequence>
);

/** Washi tape holding something down. */
export const Tape: React.FC<{ x: number; y: number; w?: number; rotate?: number; color?: string; at?: number }> = ({ x, y, w = 150, rotate = -8, color = N.yellow, at = 0 }) => {
  const f = useCurrentFrame();
  const p = eOut(prog(f, at, at + 10));
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: 46,
        background: `repeating-linear-gradient(45deg, ${color}dd 0 12px, ${color}aa 12px 24px)`,
        clipPath: "polygon(0 8%, 4% 0, 8% 10%, 12% 0, 96% 0, 100% 10%, 96% 20%, 100% 40%, 96% 60%, 100% 80%, 96% 100%, 12% 100%, 8% 90%, 4% 100%, 0 92%, 4% 70%, 0 50%, 4% 30%)",
        transform: `rotate(${rotate}deg) scaleX(${p})`,
        opacity: 0.88,
        boxShadow: "0 3px 4px rgba(0,0,0,.2)",
      }}
    />
  );
};

/** Handwritten text that is written left to right between `at` and `at + dur`. */
export const Write: React.FC<{ text: string; at: number; x: number; y: number; size?: number; color?: string; font?: "hand" | "marker" | "body" | "mono"; weight?: number; dur?: number; rotate?: number; width?: number; align?: "left" | "center" }> = ({
  text,
  at,
  x,
  y,
  size = 64,
  color = N.ink,
  font = "hand",
  weight = 700,
  dur,
  rotate = 0,
  width,
  align = "left",
}) => {
  const f = useCurrentFrame();
  const d = dur ?? Math.max(10, text.length * 1.6);
  const p = prog(f, at, at + d);
  if (f < at) return null;
  const family = font === "hand" ? hand : font === "marker" ? marker : font === "mono" ? mono : body;
  return (
    <div style={{ position: "absolute", left: x, top: y, width, transform: `rotate(${rotate}deg)`, transformOrigin: "0 50%", textAlign: align }}>
      <div
        style={{
          fontFamily: family,
          fontWeight: weight,
          fontSize: size,
          lineHeight: 1.08,
          color,
          whiteSpace: width ? "normal" : "nowrap",
          clipPath: `inset(-10% ${(1 - p) * 100}% -10% 0)`,
        }}
      >
        {text}
      </div>
    </div>
  );
};

/** A highlighter stroke that sweeps across behind some text. */
export const Highlight: React.FC<{ at: number; x: number; y: number; w: number; h: number; color?: string; dur?: number; rotate?: number }> = ({ at, x, y, w, h, color = N.yellow, dur = 14, rotate = -1.2 }) => {
  const f = useCurrentFrame();
  const p = eInOut(prog(f, at, at + dur));
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        background: color,
        opacity: 0.8,
        mixBlendMode: "multiply",
        borderRadius: "10px 22px 14px 26px / 22px 12px 26px 12px",
        transform: `rotate(${rotate}deg)`,
        transformOrigin: "0 50%",
        clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`,
      }}
    />
  );
};

/** A stroke drawn on between `at` and `at + dur`, as a hand would. */
export const Draw: React.FC<{ d: string; at: number; dur?: number; color?: string; width?: number; dash?: string; head?: boolean; opacity?: number; fill?: string }> = ({ d, at, dur = 24, color = N.ink, width = 6, dash, head = false, opacity = 1, fill = "none" }) => {
  const f = useCurrentFrame();
  const p = eInOut(prog(f, at, at + dur));
  if (p <= 0) return null;
  return (
    <g opacity={opacity}>
      <path d={d} fill={fill} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={dash ?? "1 1"} strokeDashoffset={dash ? 0 : 1 - p}  />
      {head ? <ArrowHead d={d} p={p} color={color} width={width} /> : null}
    </g>
  );
};

/** The point at a fraction of a path, measured in the browser. */
export function usePath(d: string) {
  return useMemo(() => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
    el.setAttribute("d", d);
    const len = el.getTotalLength();
    return {
      len,
      at: (t: number) => {
        const q = el.getPointAtLength(Math.min(1, Math.max(0, t)) * len);
        return { x: q.x, y: q.y };
      },
      angle: (t: number) => {
        const a = el.getPointAtLength(Math.max(0, Math.min(1, t - 0.01)) * len);
        const b = el.getPointAtLength(Math.max(0, Math.min(1, t + 0.01)) * len);
        return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      },
    };
  }, [d]);
}

const ArrowHead: React.FC<{ d: string; p: number; color: string; width: number }> = ({ d, p, color, width }) => {
  const path = usePath(d);
  const pt = path.at(p);
  const a = path.angle(Math.max(0.02, p));
  return (
    <g transform={`translate(${pt.x} ${pt.y}) rotate(${a})`}>
      <path d={`M -${width * 4} -${width * 2.6} L 0 0 L -${width * 4} ${width * 2.6}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

/** A small dot (a signal) travelling along a path. */
export const Pulse: React.FC<{ d: string; t: number; color?: string; r?: number; trail?: number }> = ({ d, t, color = N.red, r = 14, trail = 0.07 }) => {
  const path = usePath(d);
  if (t <= 0 || t >= 1) return null;
  const pts = [0, 0.25, 0.5, 0.75, 1].map((k) => path.at(Math.max(0, t - trail * k)));
  return (
    <g>
      {pts.slice(1).map((q, i) => (
        <circle key={i} cx={q.x} cy={q.y} r={r * (1 - (i + 1) * 0.2)} fill={color} opacity={0.35 - i * 0.07} />
      ))}
      <circle cx={pts[0].x} cy={pts[0].y} r={r} fill={color} stroke={N.white} strokeWidth={3} />
    </g>
  );
};

/** A hand-drawn loop around something. */
export const Loop: React.FC<{ cx: number; cy: number; rx: number; ry: number; at: number; color?: string; dur?: number }> = ({ cx, cy, rx, ry, at, color = N.red, dur = 20 }) => {
  const d = `M ${cx - rx} ${cy + 4} C ${cx - rx} ${cy - ry * 1.3}, ${cx + rx * 0.9} ${cy - ry * 1.25}, ${cx + rx} ${cy - 2} C ${cx + rx} ${cy + ry * 1.3}, ${cx - rx * 0.8} ${cy + ry * 1.2}, ${cx - rx * 0.95} ${cy - ry * 0.25} C ${cx - rx * 0.9} ${cy - ry * 0.8}, ${cx} ${cy - ry * 0.9}, ${cx + rx * 0.4} ${cy - ry * 0.6}`;
  return <Draw d={d} at={at} dur={dur} color={color} width={6} />;
};

/** A technical callout: numbered pin, leader line, label. Coordinates are page pixels. */
export const Callout: React.FC<{ n: number; at: number; px: number; py: number; lx: number; ly: number; label: string; sub?: string; color?: string; w?: number }> = ({ n, at, px, py, lx, ly, label, sub, color = N.blue, w = 380 }) => {
  const f = useCurrentFrame();
  const p = eOut(prog(f, at, at + 14));
  if (p <= 0) return null;
  const toLeft = lx < px;
  return (
    <>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <g>
          <path d={`M ${px} ${py} L ${px + (lx - px) * p} ${py + (ly - py) * p}`} stroke={color} strokeWidth={4} strokeLinecap="round" fill="none" />
          <circle cx={px} cy={py} r={13 * p} fill={N.white} stroke={color} strokeWidth={4} />
          <circle cx={px} cy={py} r={4.5 * p} fill={color} />
        </g>
      </svg>
      <div style={{ position: "absolute", left: toLeft ? lx - w : lx, top: ly - 34, width: w, textAlign: toLeft ? "right" : "left", opacity: prog(f, at + 6, at + 14), transform: `translateY(${(1 - p) * 8}px)` }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 12, flexDirection: toLeft ? "row-reverse" : "row" }}>
          <span style={{ width: 46, height: 46, borderRadius: 46, background: color, color: N.white, fontFamily: mono, fontWeight: 800, fontSize: 26, display: "grid", placeItems: "center", boxShadow: `3px 3px 0 ${N.ink}` }}>{n}</span>
          <span style={{ fontFamily: display, fontWeight: 700, fontSize: 38, letterSpacing: 1.5, color: N.ink, lineHeight: 1 }}>{label}</span>
        </div>
        {sub ? <div style={{ fontFamily: body, fontWeight: 400, fontSize: 30, color: N.ink, opacity: 0.8, marginTop: 6, padding: toLeft ? "0 58px 0 0" : "0 0 0 58px" }}>{sub}</div> : null}
      </div>
    </>
  );
};

/** A sticky note. */
export const Sticky: React.FC<{ at: number; x: number; y: number; w?: number; rotate?: number; color?: string; children: React.ReactNode }> = ({ at, x, y, w = 360, rotate = 3, color = N.yellow, children }) => (
  <Pop at={at} x={x} y={y} rotate={rotate} style={{ width: w }}>
    <div style={{ background: color, padding: "34px 28px 26px", boxShadow: "6px 9px 0 rgba(29,43,83,.18)", fontFamily: hand, fontWeight: 700, fontSize: 46, lineHeight: 1.1, color: N.ink, position: "relative" }}>
      <div style={{ position: "absolute", top: -14, left: "50%", width: 120, height: 34, marginLeft: -60, background: `${N.white}aa`, transform: "rotate(-3deg)", boxShadow: "0 2px 3px rgba(0,0,0,.15)" }} />
      {children}
    </div>
  </Pop>
);

/** A heading as in lecture notes: a numbered tab, the title in capitals, a ruled line under it. */
export const Heading: React.FC<{ n: string; text: string; at?: number; color?: string }> = ({ n, text, at = 0, color = N.blue }) => {
  const f = useCurrentFrame();
  const p = eOut(prog(f, at, at + 14));
  const rule = eInOut(prog(f, at + 4, at + 26));
  return (
    <div style={{ position: "absolute", left: 226, top: 38, opacity: p }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22, transform: `translateY(${(1 - p) * 10}px)` }}>
        <span style={{ width: 66, height: 66, background: color, color: N.white, fontFamily: mono, fontWeight: 800, fontSize: 38, display: "grid", placeItems: "center", borderRadius: 6 }}>{n}</span>
        <span style={{ fontFamily: display, fontWeight: 700, fontSize: 58, letterSpacing: 3, color: N.ink }}>{text}</span>
      </div>
      <div style={{ height: 4, background: N.ink, marginTop: 12, width: `${rule * 100}%`, maxWidth: 1250, opacity: 0.85 }} />
    </div>
  );
};

/** A printed plate clipped onto the page: image, tape, caption. Multiply keeps the paper showing through. */
export const Plate: React.FC<{ src: string; at: number; x: number; y: number; w: number; rotate?: number; caption?: string; tapes?: boolean; out?: number }> = ({ src, at, x, y, w, rotate = 0, caption, tapes = true, out }) => (
  <Pop at={at} out={out} x={x} y={y} rotate={rotate} style={{ width: w }}>
    <div style={{ background: N.white, padding: 14, boxShadow: "7px 9px 0 rgba(29,43,83,.16)", border: `2px solid ${N.ink}33` }}>
      <Img src={staticFile(src)} style={{ width: "100%", display: "block", mixBlendMode: "multiply" }} />
      {caption ? <div style={{ fontFamily: mono, fontWeight: 500, fontSize: 22, color: N.ink, opacity: 0.75, paddingTop: 10 }}>{caption}</div> : null}
    </div>
    {tapes ? (
      <>
        <div style={{ position: "absolute", left: -30, top: -14, width: 120, height: 36, background: `${N.yellow}cc`, transform: "rotate(-34deg)", boxShadow: "0 2px 3px rgba(0,0,0,.18)" }} />
        <div style={{ position: "absolute", right: -30, top: -14, width: 120, height: 36, background: `${N.yellow}cc`, transform: "rotate(34deg)", boxShadow: "0 2px 3px rgba(0,0,0,.18)" }} />
      </>
    ) : null}
  </Pop>
);

/** A tiny dimension line with ticks, as on a technical drawing. */
export const Dim: React.FC<{ x1: number; y1: number; x2: number; y2: number; label: string; at: number; color?: string }> = ({ x1, y1, x2, y2, label, at, color = N.blue }) => {
  const f = useCurrentFrame();
  const p = eOut(prog(f, at, at + 14));
  if (p <= 0) return null;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const nx = -Math.sin(a) * 12;
  const ny = Math.cos(a) * 12;
  return (
    <g opacity={p}>
      <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke={color} strokeWidth={3} />
      <line x1={x1 - nx} y1={y1 - ny} x2={x1 + nx} y2={y1 + ny} stroke={color} strokeWidth={3} />
      <line x1={x2 - nx} y1={y2 - ny} x2={x2 + nx} y2={y2 + ny} stroke={color} strokeWidth={3} />
      <text x={mx} y={my - 16} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={24} fill={color}>
        {label}
      </text>
    </g>
  );
};

/** Pseudo-random wobble for things that should feel alive but deterministic. */
export const jitter = (frame: number, seed: number, amp = 2): number => (rnd(Math.floor(frame / 3), seed) - 0.5) * 2 * amp;
