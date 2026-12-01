import { loadFont } from "@remotion/google-fonts/Nunito";
import type React from "react";
import { AbsoluteFill, Audio, Easing, Freeze, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";

const font = loadFont("normal", { weights: ["600", "800", "900"], subsets: ["latin"] }).fontFamily;
export const FPS = 30;
export const TOTAL2 = 1530;

const C = { cream: "#f8f0e4", peach: "#f4a775", orange: "#e2581f", deep: "#b8400f", ink: "#3a1d10", wood: "#e8c48c", sand: "#f1d9bd", white: "#fffaf2" };

// ---- the story, in frames
const T = { logo: 0, idea: 150, table: 300, chair: 690, bag: 975, set: 1070, end: 1380 };
const VOICE = [
  { id: "w1", at: 14, frames: 113, text: "Oi! A gente é a Kanii. Móveis pra quem tem imaginação." },
  { id: "w2", at: 160, frames: 126, text: "Aqui, guardar não é uma regra. É a última etapa da brincadeira." },
  { id: "w3", at: 312, frames: 201, text: "Esta é a mesa. Tampo laranja de cantos arredondados, e uma base de duas peças que se encaixam em cruz." },
  { id: "w4", at: 526, frames: 139, text: "Peças pensadas pra facilitar a fabricação, com encaixe fácil e resistente." },
  { id: "w5", at: 700, frames: 266, text: "Agora, a cadeira. O assento se curva igual uma carapaça, com a técnica kerf bending, pra proteger e acolher as descobertas de quem senta." },
  { id: "w6", at: 985, frames: 66, text: "E dá pra pendurar a mochila no encosto." },
  { id: "w7", at: 1082, frames: 206, text: "Kanii vem de kani, caranguejo em japonês: um abraço protetor que cuida do espaço e dos sonhos da criança." },
  { id: "w8", at: 1390, frames: 109, text: "Kanii. Imaginação, afeto e descoberta." },
];
const CLICKS = [384, 418, 766, 774, 806, 830, 836, 1100, 1118];
const WHOOSH = [T.idea - 6, T.table - 6, T.chair - 6, T.bag - 6, T.set - 6, T.end - 6];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const prog = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
const ease = Easing.bezier(0.65, 0, 0.35, 1);
const out = Easing.bezier(0.16, 1, 0.3, 1);
const back = Easing.bezier(0.34, 1.56, 0.64, 1);
const gone = (f: number, until?: number) => (until === undefined ? 1 : 1 - prog(f, until - 10, until));

// ---- small building blocks
const Pop: React.FC<{ at: number; until?: number; style?: React.CSSProperties; from?: number; children: React.ReactNode }> = ({ at, until, style, from = 0.3, children }) => {
  const f = useCurrentFrame();
  const t = back(prog(f, at, at + 18));
  return <div style={{ position: "absolute", ...style, opacity: (t > 0 ? 1 : 0) * gone(f, until), transform: `${style?.transform ?? ""} scale(${from + (1 - from) * t})` }}>{children}</div>;
};

/** A numbered callout card, sliding in from the side like a drawing's annotation. */
const Card: React.FC<{ at: number; until: number; x: number; y: number; n: string; title: string; sub?: string; from?: "l" | "r"; w?: number }> = ({ at, until, x, y, n, title, sub, from = "l", w = 470 }) => {
  const f = useCurrentFrame();
  const t = out(prog(f, at, at + 22));
  const o = gone(f, until);
  const dx = (from === "l" ? -1 : 1) * (1 - t) * 120;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, display: "flex", gap: 18, alignItems: "center", padding: "18px 24px", borderRadius: 28, background: C.white, border: `4px solid ${C.ink}`, boxShadow: `8px 8px 0 ${C.ink}`, opacity: t * o, transform: `translateX(${dx}px) rotate(${(1 - t) * (from === "l" ? -4 : 4)}deg)`, fontFamily: font }}>
      <div style={{ flex: "0 0 auto", width: 62, height: 62, borderRadius: "50%", background: C.orange, color: "#fff", display: "grid", placeItems: "center", fontWeight: 900, fontSize: 28 }}>{n}</div>
      <div>
        <div style={{ fontWeight: 900, fontSize: 36, color: C.ink, lineHeight: 1.05 }}>{title}</div>
        {sub ? <div style={{ fontWeight: 600, fontSize: 25, color: C.deep, marginTop: 4, lineHeight: 1.15 }}>{sub}</div> : null}
      </div>
    </div>
  );
};

/** Orange then peach panels sweep across the screen; the scene changes while it is fully covered. */
const Wipe: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  if (f < at - 12 || f > at + 16) return null;
  const a = ease(prog(f, at - 10, at)); // 0 → 1 covers
  const b = ease(prog(f, at + 2, at + 14)); // uncover
  const w = 1920;
  const orange = { x: -w + a * w + b * w * 1.0 };
  const peach = { x: -w + prog(f, at - 12, at - 2) * w + b * w * 1.0 };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", inset: 0, background: C.peach, transform: `translateX(${peach.x}px) skewX(-8deg)` }} />
      <div style={{ position: "absolute", inset: 0, background: C.orange, transform: `translateX(${orange.x + 40}px) skewX(-8deg)` }} />
    </AbsoluteFill>
  );
};

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const cur = VOICE.find((v) => f >= v.at - 2 && f < v.at + v.frames + 8);
  if (!cur) return null;
  const t = out(prog(f, cur.at - 2, cur.at + 8));
  const words = cur.text.split(" ");
  const spoken = clamp((f - cur.at) / cur.frames) * words.length;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, display: "flex", justifyContent: "center", opacity: t * (1 - prog(f, cur.at + cur.frames + 2, cur.at + cur.frames + 8)), transform: `translateY(${(1 - t) * 20}px)` }}>
      <div style={{ maxWidth: 1380, padding: "14px 32px", borderRadius: 54, background: C.ink, fontFamily: font, fontWeight: 800, fontSize: 40, lineHeight: 1.22, textAlign: "center", color: "#fff" }}>
        {words.map((w, i) => (
          <span key={i} style={{ color: i < spoken ? "#ffd7b8" : "#ffffff88" }}>{w}{i < words.length - 1 ? " " : ""}</span>
        ))}
      </div>
    </div>
  );
};

// ---- scenes
/** A: the logo pops over growing rings. */
const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const logo = back(prog(f, 4, 26));
  const words = ["móveis", "pra", "quem", "tem", "imaginação"];
  return (
    <AbsoluteFill style={{ background: C.cream }}>
      <div style={{ position: "absolute", left: 960 - 560, top: 440 - 400, width: 1120, height: 800, borderRadius: 400, background: C.white, transform: `scale(${out(prog(f, 0, 24))})` }} />
      {[0, 1, 2].map((i) => {
        const t = out(prog(f, 6 + i * 10, 70 + i * 10));
        const d = 700 + t * 1300;
        return <div key={i} style={{ position: "absolute", left: 960 - d / 2, top: 440 - d / 2, width: d, height: d, borderRadius: "50%", border: `${16 - i * 4}px solid ${[C.orange, C.peach, C.sand][i]}`, opacity: t > 0 ? 1 - prog(f, 40 + i * 10, 90 + i * 10) : 0 }} />;
      })}
      <Img src={staticFile("kanii/logo.png")} style={{ position: "absolute", left: 960 - 520, top: 440 - 250, width: 1040, transform: `scale(${0.3 + 0.7 * logo}) rotate(${(1 - logo) * -10}deg)`, opacity: logo > 0 ? 1 : 0 }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 790, display: "flex", justifyContent: "center", gap: 22, fontFamily: font, fontWeight: 900, fontSize: 64, color: C.ink }}>
        {words.map((w, i) => {
          const t = back(prog(f, 60 + i * 7, 78 + i * 7));
          return <span key={w} style={{ display: "inline-block", opacity: t > 0 ? 1 : 0, transform: `translateY(${(1 - t) * 40}px) rotate(${(1 - t) * 6}deg)`, color: i === 4 ? C.orange : C.ink }}>{w}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

/** B: tidying up is the last step of play: shapes fall into a box with the brand's eyes. */
const Idea: React.FC = () => {
  const f = useCurrentFrame(); // local frame of the sequence
  const shapes = [
    { c: C.orange, k: "c", x: 360, y: 640, tx: 1240 },
    { c: C.ink, k: "s", x: 520, y: 760, tx: 1290 },
    { c: C.wood, k: "t", x: 700, y: 680, tx: 1330 },
    { c: C.white, k: "c", x: 880, y: 780, tx: 1380 },
    { c: C.deep, k: "s", x: 440, y: 520, tx: 1270 },
    { c: C.cream, k: "t", x: 780, y: 560, tx: 1350 },
  ];
  const landAt = (i: number) => 52 + i * 12;
  const active = shapes.findIndex((_, i) => f < landAt(i) + 4);
  const eyeTarget = active === -1 ? { x: 0, y: 1 } : { x: shapes[active].x < 1200 ? (shapes[active].x - 1300) / 900 : 0.2, y: 0.3 };
  const boxX = 1160, boxY = 640;
  const wiggle = shapes.reduce((s, _, i) => s + Math.max(0, 1 - Math.abs(f - landAt(i)) / 8) * Math.sin((f - landAt(i)) * 1.6), 0);
  const h1 = back(prog(f, 8, 26));
  const h2 = back(prog(f, 28, 46));
  const strike = out(prog(f, 62, 78));
  const word = back(prog(f, 76, 96));
  return (
    <AbsoluteFill style={{ background: C.peach }}>
      <div style={{ position: "absolute", left: 120, top: 120, fontFamily: font, fontWeight: 900, fontSize: 118, color: C.ink, lineHeight: 1 }}>
        <span style={{ display: "inline-block", opacity: h1 > 0 ? 1 : 0, transform: `scale(${0.4 + 0.6 * h1})` }}>guardar</span>{" "}
        <span style={{ display: "inline-block", opacity: h2 > 0 ? 1 : 0, transform: `scale(${0.4 + 0.6 * h2})`, position: "relative" }}>
          é regra
          <span style={{ position: "absolute", left: -8, top: "52%", height: 14, width: `${strike * 106}%`, background: C.orange, borderRadius: 8, transform: "rotate(-2deg)" }} />
        </span>
      </div>
      <div style={{ position: "absolute", left: 120, top: 250, fontFamily: font, fontWeight: 900, fontSize: 124, color: C.cream, opacity: word > 0 ? 1 : 0, transform: `translateY(${(1 - word) * 60}px) rotate(${(1 - word) * -4}deg)`, textShadow: `6px 6px 0 ${C.deep}` }}>
        é brincadeira.
      </div>
      {shapes.map((s, i) => {
        const t = clamp((f - (landAt(i) - 22)) / 22);
        const e = Easing.bezier(0.5, 0, 0.9, 0.6)(t);
        const x = s.x + (s.tx - s.x) * ease(t);
        const y = s.y + (boxY + 40 - s.y) * e - Math.sin(Math.PI * t) * 180;
        const size = 78;
        const visible = t < 1 || f < landAt(i) + 3 ? 1 : 0;
        const spin = (1 - t) * 0 + t * 360 * (i % 2 ? 1 : -1);
        return (
          <div key={i} style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, opacity: visible, transform: `rotate(${spin}deg)` }}>
            {s.k === "c" ? <div style={{ width: size, height: size, borderRadius: "50%", background: s.c, border: `5px solid ${C.ink}` }} /> : null}
            {s.k === "s" ? <div style={{ width: size, height: size, borderRadius: 14, background: s.c, border: `5px solid ${C.ink}` }} /> : null}
            {s.k === "t" ? <div style={{ width: 0, height: 0, borderLeft: `${size / 2}px solid transparent`, borderRight: `${size / 2}px solid transparent`, borderBottom: `${size}px solid ${s.c}`, filter: `drop-shadow(0 0 0 ${C.ink})` }} /> : null}
          </div>
        );
      })}
      {/* the box with eyes */}
      <div style={{ position: "absolute", left: boxX, top: boxY, width: 420, height: 300, transform: `scale(${1 + wiggle * 0.05}, ${1 - wiggle * 0.05})`, transformOrigin: "50% 100%" }}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 260, borderRadius: "30px 30px 40px 40px", background: C.orange, border: `5px solid ${C.ink}`, boxShadow: `10px 10px 0 ${C.ink}` }} />
        <div style={{ position: "absolute", left: 90, top: 40, width: 240, height: 70, display: "flex", justifyContent: "space-between" }} />
        {[0, 1].map((i) => (
          <div key={i} style={{ position: "absolute", left: 100 + i * 140, top: 62, width: 82, height: 82, borderRadius: "50%", background: "#fff", border: `5px solid ${C.ink}` }}>
            <div style={{ position: "absolute", left: 22 + eyeTarget.x * 16, top: 22 + eyeTarget.y * 14, width: 36, height: 36, borderRadius: "50%", background: C.ink }} />
          </div>
        ))}
        <div style={{ position: "absolute", left: 150, top: 168, width: 120, height: 60, borderBottom: `8px solid ${C.ink}`, borderRadius: "0 0 80px 80px" }} />
      </div>
    </AbsoluteFill>
  );
};

const KaniiVideo: React.FC<{ src: string; from: number; frames: number; freeze?: number }> = ({ src, from, frames, freeze = 0 }) => (
  <>
    <Sequence from={from} durationInFrames={frames} layout="none">
      <AbsoluteFill style={{ background: C.cream }}>
        <OffthreadVideo src={staticFile(src)} muted style={{ width: 1920, height: 1080 }} />
      </AbsoluteFill>
    </Sequence>
    {freeze > 0 ? (
      <Sequence from={from + frames} durationInFrames={freeze} layout="none">
        <AbsoluteFill style={{ background: C.cream }}>
          <Freeze frame={frames - 1}>
            <OffthreadVideo src={staticFile(src)} muted style={{ width: 1920, height: 1080 }} />
          </Freeze>
        </AbsoluteFill>
      </Sequence>
    ) : null}
  </>
);

const PhotoCard: React.FC<{ src: string; at: number; until: number; x: number; y: number; w: number; h: number; rot?: number }> = ({ src, at, until, x, y, w, h, rot = 0 }) => {
  const f = useCurrentFrame();
  const t = out(prog(f, at, at + 26));
  const o = 1 - ease(prog(f, until - 14, until));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 36, overflow: "hidden", border: `10px solid ${C.white}`, boxShadow: `0 16px 0 ${C.deep}`, opacity: t > 0 ? o : 0, transform: `translateY(${(1 - t) * 1200}px) rotate(${rot * t}deg) scale(${0.96 + 0.04 * o})` }}>
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.12 - 0.08 * t})` }} />
    </div>
  );
};

const Bag: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.peach }}>
      <PhotoCard src="kanii/backpack.jpg" at={4} until={9999} x={300} y={60} w={1320} h={786} rot={-2} />
      <Pop at={30} style={{ left: 120, top: 180, transform: "rotate(-8deg)" }}>
        <div style={{ background: C.cream, color: C.orange, padding: "14px 30px", borderRadius: 44, fontFamily: font, fontWeight: 900, fontSize: 62, border: `6px solid ${C.ink}`, boxShadow: `8px 8px 0 ${C.ink}` }}>mochila<br />no encosto</div>
      </Pop>
      <div style={{ display: "none" }}>{f}</div>
    </AbsoluteFill>
  );
};

const NameStory: React.FC = () => {
  const f = useCurrentFrame();
  const k = back(prog(f, 8, 30));
  return (
    <>
      <div style={{ position: "absolute", left: 1330, top: 120, width: 460, padding: "26px 30px", borderRadius: 34, background: C.white, border: `4px solid ${C.ink}`, boxShadow: `10px 10px 0 ${C.ink}`, textAlign: "center", fontFamily: font, opacity: k > 0 ? 1 : 0, transform: `scale(${0.4 + 0.6 * k}) rotate(${(1 - k) * 8}deg)` }}>
        <div style={{ fontSize: 190, fontWeight: 900, color: C.orange, lineHeight: 1 }}>蟹</div>
        <div style={{ fontSize: 44, fontWeight: 900, color: C.ink, marginTop: 6 }}>kani</div>
        <div style={{ fontSize: 30, fontWeight: 600, color: C.deep }}>caranguejo, em japonês</div>
      </div>
      <Pop at={90} style={{ left: 80, top: 130 }}>
        <div style={{ fontFamily: font, fontWeight: 900, fontSize: 56, lineHeight: 1.1, color: C.ink, width: 560 }}>um abraço que<br /><span style={{ color: C.orange }}>protege o espaço</span><br />e os sonhos<br />da criança</div>
      </Pop>
    </>
  );
};

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const logo = back(prog(f, 10, 34));
  const words = ["IMAGINAÇÃO", "AFETO", "DESCOBERTA"];
  return (
    <AbsoluteFill style={{ background: C.peach }}>
      <div style={{ position: "absolute", left: 960 - 560, top: 540 - 560, width: 1120, height: 1120, borderRadius: "50%", background: C.cream, transform: `scale(${out(prog(f, 0, 26))})` }} />
      <Img src={staticFile("kanii/logo.png")} style={{ position: "absolute", left: 960 - 400, top: 330 - 190, width: 800, opacity: logo > 0 ? 1 : 0, transform: `scale(${0.4 + 0.6 * logo}) rotate(${(1 - logo) * -8}deg)` }} />
      {words.map((w, i) => {
        const t = back(prog(f, 36 + i * 9, 56 + i * 9));
        return (
          <div key={w} style={{ position: "absolute", left: 960 + (i - 1) * 270 - 115, top: 640, width: 230, height: 230, borderRadius: "50%", background: i === 1 ? C.ink : C.orange, color: "#fff", display: "grid", placeItems: "center", fontFamily: font, fontWeight: 900, fontSize: i === 1 ? 36 : 25, letterSpacing: 0, textAlign: "center", transform: `scale(${t}) rotate(${(1 - t) * 40}deg)` }}>
            {w}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const KaniiShowcase2: React.FC = () => {
  const f = useCurrentFrame();
  const duck = (fr: number) => (VOICE.some((v) => fr >= v.at - 6 && fr <= v.at + v.frames + 6) ? 0.1 : 0.26);
  return (
    <AbsoluteFill style={{ background: C.cream, fontFamily: font }}>
      <Sequence from={0} durationInFrames={T.idea} layout="none"><Intro /></Sequence>
      <Sequence from={T.idea} durationInFrames={T.table - T.idea} layout="none"><Idea /></Sequence>

      <KaniiVideo src="kanii2/table.mp4" from={T.table} frames={390} />
      {/* the table's three ideas, as annotations */}
      <Sequence from={T.table} durationInFrames={390} layout="none">
        <Card at={30} until={150} x={90} y={150} n="1" title="Tampo laranja" sub="cantos arredondados" />
        <Card at={92} until={210} x={1360} y={190} n="2" title="Base em cruz" sub="duas peças que se encaixam" from="r" w={500} />
        <Card at={220} until={390} x={90} y={150} n="3" title="Encaixe fácil" sub="e resistente" />
        <Card at={262} until={390} x={1360} y={190} n="4" title="Pensada para facilitar" sub="a fabricação" from="r" w={500} />
      </Sequence>

      <KaniiVideo src="kanii2/chair.mp4" from={T.chair} frames={270} freeze={15} />
      <Sequence from={T.chair} durationInFrames={285} layout="none">
        <Card at={44} until={160} x={90} y={150} n="1" title="Laterais laranja" sub="design orgânico" />
        <Card at={150} until={285} x={1360} y={190} n="2" title="Kerf bending" sub="a técnica que curva a madeira" from="r" w={500} />
        <Card at={196} until={285} x={90} y={150} n="3" title="Carapaça" sub="segurança e resistência" />
      </Sequence>

      <Sequence from={T.bag} durationInFrames={T.set - T.bag} layout="none"><Bag /></Sequence>

      <KaniiVideo src="kanii2/set.mp4" from={T.set} frames={310} />
      <Sequence from={T.set + 90} durationInFrames={T.end - T.set - 90} layout="none"><NameStory /></Sequence>

      <Sequence from={T.end} durationInFrames={TOTAL2 - T.end} layout="none"><EndCard /></Sequence>

      {[T.idea, T.table, T.chair, T.bag, T.set, T.end].map((b) => <Wipe key={b} at={b} />)}
      <Captions />

      {VOICE.map((v) => (
        <Sequence key={v.id} from={v.at} durationInFrames={v.frames + 20} layout="none"><Audio src={staticFile(`kanii/voice/${v.id}.mp3`)} /></Sequence>
      ))}
      <Audio src={staticFile("kanii/music.mp3")} volume={(fr) => duck(fr) * Math.min(1, fr / 20) * (1 - prog(fr, TOTAL2 - 50, TOTAL2))} />
      {CLICKS.map((c) => <Sequence key={c} from={c} durationInFrames={20} layout="none"><Audio src={staticFile("kanii/click.mp3")} volume={0.55} /></Sequence>)}
      {WHOOSH.map((c) => <Sequence key={c} from={c} durationInFrames={24} layout="none"><Audio src={staticFile("kanii/whoosh.mp3")} volume={0.45} /></Sequence>)}
      <div style={{ display: "none" }}>{f}</div>
    </AbsoluteFill>
  );
};
