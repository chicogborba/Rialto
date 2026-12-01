import { loadFont } from "@remotion/google-fonts/Nunito";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import type React from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Chair, K, type Parts } from "./Chair";

const font = loadFont("normal", { weights: ["600", "800"], subsets: ["latin"] }).fontFamily;
export const FPS = 30;
export const TOTAL = 810;

const C = { peach: "#f4a775", cream: "#f8f0e4", orange: "#e2581f", deep: "#c24313", ink: "#4a2414", sand: "#f1d9bd" };

/** Where each narration line starts (frames) and how long it is. */
const VOICE: { id: string; at: number; frames: number; text: string }[] = [
  { id: "c1", at: 12, frames: 49, text: "Oi! Eu sou a Kanii." },
  { id: "c2", at: 92, frames: 124, text: "Olha só: eu sou feita de poucas peças, que se encaixam fácil." },
  { id: "c3", at: 300, frames: 176, text: "Meu assento se curva como uma carapaça, forte, pra proteger as descobertas de quem senta em mim." },
  { id: "c4", at: 492, frames: 61, text: "E dá até pra pendurar a mochila!" },
  { id: "c5", at: 604, frames: 109, text: "Kanii. Imaginação, afeto e descoberta." },
];
const SNAPS = [214, 238, 260, 280, 292];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const prog = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
const ease = Easing.bezier(0.65, 0, 0.35, 1);
const out = Easing.bezier(0.16, 1, 0.3, 1);
const back = Easing.bezier(0.34, 1.56, 0.64, 1);
const kf = (f: number, pts: [number, number][]) => interpolate(f, pts.map((p) => p[0]), pts.map((p) => p[1]), { easing: ease, extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/** The chair's state at a frame: when each part enters, when it snaps into place. */
function partsAt(f: number): Parts {
  const e = (a: number) => back(prog(f, a, a + 26));
  const a = (s: number) => ease(prog(f, s - 16, s + 6));
  return {
    left: a(SNAPS[0]), right: a(SNAPS[1]), seat: a(SNAPS[2]), pegL: a(SNAPS[3]), pegR: a(SNAPS[4]),
    enter: [e(78), e(86), e(94), e(104), e(110)],
    bob: f,
  };
}

const Cam: React.FC<{ p: [number, number, number]; t: [number, number, number]; fov: number }> = ({ p, t, fov }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  cam.position.set(...p);
  cam.fov = fov;
  cam.lookAt(...t);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  return null;
};

const Scene3D: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const parts = partsAt(f);
  // the whole chair turns: 3/4 while it floats apart, a clean side view for the bend, 3/4 again, then a slow spin
  const spin = f > 700 ? (f - 700) * 0.014 : 0;
  const rot = f > 700 ? -0.7 + spin : kf(f, [[78, -0.95], [200, -0.55], [300, -0.7], [410, -1.45], [480, -1.2]]);
  const camPos: [number, number, number] = [
    kf(f, [[0, 0], [290, 0], [350, 2.5], [450, 2.5], [520, 0]]),
    kf(f, [[0, 7], [290, 7], [350, 5], [450, 5], [520, 7]]),
    kf(f, [[0, 29], [290, 29], [350, 22], [450, 22], [520, 25]]),
  ];
  const camTgt: [number, number, number] = [kf(f, [[290, 0], [350, 0.2], [450, 0.2], [520, 0]]), kf(f, [[0, 3.4], [290, 3.4], [350, 2.2], [450, 2.2], [520, 3.6]]), -0.4];
  // the chair slides out of the way for the photos and comes back for the end card
  const x = f > 700 ? 4.9 : 0;
  const sc = f < 700 ? 1 - ease(prog(f, 478, 512)) : back(prog(f, 708, 740)) * 1.1;
  const y = 0;
  return (
    <ThreeCanvas width={width} height={height} shadows flat dpr={1} gl={{ antialias: true }} style={{ position: "absolute", inset: 0 }}>
      <Cam p={camPos} t={camTgt} fov={30} />
      <ambientLight intensity={1.7} />
      <hemisphereLight args={["#ffffff", "#f1d9bd", 0.8]} />
      <directionalLight position={[6, 14, 9]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-far={50} shadow-bias={-0.0004} />
      <mesh rotation-x={-Math.PI / 2} position={[x, -0.001, 0]} receiveShadow>
        <circleGeometry args={[40, 48]} />
        <shadowMaterial transparent opacity={0.22} />
      </mesh>
      <group position={[x, y, 0]} scale={sc} rotation={[0, rot, 0]}>
        <Chair parts={parts} />
      </group>
    </ThreeCanvas>
  );
};

const gone = (f: number, until?: number) => (until === undefined ? 1 : 1 - prog(f, until - 10, until));

const Pop: React.FC<{ at: number; until?: number; children: React.ReactNode; style?: React.CSSProperties; from?: number }> = ({ at, until, children, style, from = 0.4 }) => {
  const f = useCurrentFrame();
  const t = back(prog(f, at, at + 16));
  return <div style={{ ...style, opacity: (t > 0 ? 1 : 0) * gone(f, until), transform: `${style?.transform ?? ""} scale(${from + (1 - from) * t})` }}>{children}</div>;
};

const Label: React.FC<{ at: number; until?: number; x: number; y: number; w?: number; side?: "l" | "r"; children: React.ReactNode }> = ({ at, until, x, y, w = 360, side = "l", children }) => {
  const f = useCurrentFrame();
  const t = out(prog(f, at, at + 18)) * gone(f, until);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: side === "l" ? "left" : "right", opacity: t, transform: `translateY(${(1 - t) * 18}px)`, fontFamily: font, fontWeight: 800, fontSize: 38, lineHeight: 1.1, color: C.ink }}>
      {children}
    </div>
  );
};

const Circle: React.FC<{ at: number; until?: number; x: number; y: number; d: number; color: string; children: React.ReactNode; fg?: string; fs?: number }> = ({ at, until, x, y, d, color, children, fg = "#fff", fs = 26 }) => {
  const f = useCurrentFrame();
  const t = back(prog(f, at, at + 18)) * gone(f, until);
  return (
    <div style={{ position: "absolute", left: x - d / 2, top: y - d / 2, width: d, height: d, borderRadius: "50%", background: color, display: "grid", placeItems: "center", transform: `scale(${t})`, color: fg, fontFamily: font, fontWeight: 800, fontSize: fs, letterSpacing: 0.5, textAlign: "center" }}>
      {children}
    </div>
  );
};

const Backgrounds: React.FC = () => {
  const f = useCurrentFrame();
  const wipe = (a: number, b: number) => ease(prog(f, a, b));
  // peach intro → cream studio → peach photo scenes → cream end card
  return (
    <AbsoluteFill style={{ background: C.cream }}>
      <AbsoluteFill style={{ background: C.peach, clipPath: `circle(${wipe(472, 520) * 1500}px at 960px 540px)` }} />
      <AbsoluteFill style={{ background: C.cream, clipPath: `circle(${wipe(676, 720) * 1700}px at 1400px 540px)` }} />
      {/* the medallion the chair sits in front of */}
      <div style={{ position: "absolute", left: 960 - 330, top: 540 - 330, width: 660, height: 660, borderRadius: "50%", background: C.sand, transform: `scale(${back(prog(f, 84, 110)) * (1 - prog(f, 470, 500))})` }} />
    </AbsoluteFill>
  );
};

const Logo: React.FC = () => {
  const f = useCurrentFrame();
  const intro = back(prog(f, 0, 22));
  const toCorner = ease(prog(f, 66, 100));
  const toEnd = ease(prog(f, 690, 730));
  const endIn = f > 690;
  const w = endIn ? 760 : 760 - toCorner * 560;
  const cx = endIn ? 560 : 960 + (170 - 960) * toCorner;
  const cy = endIn ? 400 : 540 + (112 - 540) * toCorner;
  const bounce = f >= 12 && f < 52 ? Math.sin((f - 12) / 3) * 0.015 : 0;
  const vis = f < 480 || f >= 686 ? 1 : 0;
  const show = endIn ? toEnd : intro;
  return (
    <Img src={staticFile("kanii/logo.png")} style={{ position: "absolute", left: cx - w / 2, top: cy - (w * 0.481) / 2, width: w, transform: `scale(${(0.5 + 0.5 * show) * (1 + bounce)}) rotate(${(1 - show) * -8}deg)`, opacity: vis * (f < 480 ? 1 : show) }} />
  );
};

const PhotoCard: React.FC<{ src: string; a: number; b: number; w: number; h: number; x: number; y: number; r?: number; rot?: number }> = ({ src, a, b, w, h, x, y, r = 36, rot = 0 }) => {
  const f = useCurrentFrame();
  const t = out(prog(f, a, a + 26));
  const outT = ease(prog(f, b - 18, b));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: r, overflow: "hidden", boxShadow: `0 ${18 * t}px 0 ${C.deep}`, opacity: t > 0 && outT < 1 ? 1 : 0, transform: `translateY(${(1 - t) * 1300 - outT * 1300}px) rotate(${rot * t}deg)`, border: `10px solid ${C.cream}` }}>
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.1 - 0.08 * t})` }} />
    </div>
  );
};

const Dash: React.FC<{ at: number; until?: number; x1: number; y1: number; x2: number; y2: number }> = ({ at, until, x1, y1, x2, y2 }) => {
  const f = useCurrentFrame();
  const t = out(prog(f, at, at + 22)) * gone(f, until);
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * t} y2={y1 + (y2 - y1) * t} stroke={C.ink} strokeWidth={3} strokeDasharray="10 8" />
      <circle cx={x2} cy={y2} r={7 * t} fill={C.orange} />
    </svg>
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
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 56, display: "flex", justifyContent: "center", opacity: t, transform: `translateY(${(1 - t) * 20}px)` }}>
      <div style={{ maxWidth: 1300, padding: "16px 34px", borderRadius: 60, background: C.ink, fontFamily: font, fontWeight: 800, fontSize: 44, lineHeight: 1.2, textAlign: "center", color: "#fff" }}>
        {words.map((w, i) => (
          <span key={i} style={{ color: i < spoken ? "#ffd7b8" : "#ffffff99" }}>{w}{i < words.length - 1 ? " " : ""}</span>
        ))}
      </div>
    </div>
  );
};

export const KaniiShowcase: React.FC = () => {
  const f = useCurrentFrame();
  // music sits under the voice and comes up in the gaps
  const duck = (fr: number) => {
    const inVoice = VOICE.some((v) => fr >= v.at - 6 && fr <= v.at + v.frames + 6);
    return inVoice ? 0.16 : 0.34;
  };
  return (
    <AbsoluteFill style={{ background: C.peach, fontFamily: font }}>
      <Backgrounds />

      {/* scene 2: the parts, with the names the brand gives them */}
      <Label at={130} until={236} x={110} y={420} w={420}>peças pensadas<br />para facilitar<br />a fabricação</Label>
      <Label at={176} until={236} x={1400} y={300} w={400}>encaixe<br />fácil</Label>

      <Scene3D />

      {/* scene 3: encaixe, then the bend */}
      <Pop at={298} until={346} style={{ position: "absolute", left: 1420, top: 140 }}>
        <div style={{ background: C.orange, color: "#fff", padding: "10px 26px", borderRadius: 40, fontWeight: 800, fontSize: 40 }}>encaixe resistente</div>
      </Pop>
      <Label at={310} until={468} x={110} y={240} w={560}>carapaça forte que<br />protege e acolhe</Label>
      <Circle at={330} until={468} x={1560} y={300} d={330} color={C.orange}>
        <Img src={staticFile("kanii/kerf.png")} style={{ width: 310, height: 310, borderRadius: "50%", objectFit: "cover" }} />
      </Circle>
      <Label at={348} until={468} x={1370} y={490} w={440} side="l">kerf bending:<br /><span style={{ fontWeight: 600, fontSize: 30 }}>técnica para a flexão da madeira</span></Label>
      <Pop at={380} until={468} style={{ position: "absolute", left: 140, top: 520, width: 200, textAlign: "center", fontSize: 150, fontWeight: 800, color: C.orange }}>蟹</Pop>
      <Label at={392} until={468} x={110} y={700} w={420}>kani: caranguejo<br /><span style={{ fontWeight: 600, fontSize: 28 }}>em japonês</span></Label>

      {/* scene 4: the backpack */}
      <PhotoCard src="kanii/backpack.jpg" a={500} b={592} x={420} y={110} w={1080} h={640} rot={-2} />
      <Pop at={540} until={592} style={{ position: "absolute", left: 1300, top: 170, transform: "rotate(8deg)" }}>
        <div style={{ background: C.cream, color: C.orange, padding: "14px 30px", borderRadius: 44, fontWeight: 800, fontSize: 52, border: `6px solid ${C.orange}` }}>mochila<br />aqui!</div>
      </Pop>

      {/* scene 5: the children, and the three words */}
      <PhotoCard src="kanii/kids.jpg" a={590} b={690} x={180} y={50} w={1560} h={640} rot={1.5} />
      <Circle at={640} x={f < 690 ? 560 : 330} y={f < 690 ? 840 : 760} d={200} color={C.orange} fs={22}>IMAGINAÇÃO</Circle>
      <Circle at={654} x={f < 690 ? 960 : 560} y={f < 690 ? 840 : 760} d={200} color={C.orange} fs={26}>AFETO</Circle>
      <Circle at={668} x={f < 690 ? 1360 : 790} y={f < 690 ? 840 : 760} d={200} color={C.orange} fs={22}>DESCOBERTA</Circle>

      <Logo />
      <Captions />

      {VOICE.map((v) => (
        <Sequence key={v.id} from={v.at} durationInFrames={v.frames + 20} layout="none">
          <Audio src={staticFile(`kanii/voice/${v.id}.mp3`)} volume={1} />
        </Sequence>
      ))}
      <Audio src={staticFile("kanii/music.mp3")} volume={(fr) => duck(fr) * Math.min(1, fr / 20) * (1 - prog(fr, TOTAL - 40, TOTAL))} />
      {SNAPS.map((s) => (
        <Sequence key={s} from={s} durationInFrames={20} layout="none">
          <Audio src={staticFile("kanii/snap.mp3")} volume={0.7} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
void K;
