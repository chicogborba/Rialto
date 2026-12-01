import { loadFont as loadPixel } from "@remotion/google-fonts/Silkscreen";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import type React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { back, eInOut, eOut, lerp, prog } from "../lib/anim";
import { C, display, mono } from "../theme";
import durations from "../../public/x402v/durations.json";
import { CARD, GLYPHS, KEY, LOCK, PACKET, ROBOT, ROBOT_HAPPY, SERVER, SHIELD, Sprite, WALLET, type Palette } from "./pixels";

export const pixel = loadPixel("normal", { weights: ["400", "700"], subsets: ["latin"] }).fontFamily;

export const FPS = 30;
const W = 1080;

// ---- palette: ink stage, lime = paid / ok, orange = payment required, cyan = request, Solana's own two colours for the chain
export const K = { bg: "#14110f", panel: "#1e1a17", line: "#2c2622", text: C.paper, dim: "#8f877a", ok: C.lime, due: C.orange, req: C.cyan, usdc: "#2775ca", sol1: "#9945ff", sol2: "#14f195" };
export const PAL: Palette = { K: "#0b0908", O: C.orange, E: C.paper, L: C.lime, P: "#e8e1d0", D: "#6d655a", M: C.cyan, W: C.paper, C: "#0b0908", Y: "#ffd23f", B: K.usdc, G: "#3a8f5a", S: "#2d2a26" };
const tint = (c: string): Palette => ({ ...PAL, W: c });

// ---- narration and timing: every scene is one line
const TEXT: Record<string, string> = {
  l0: "What is x402? It's an open payment protocol that lets anyone, human or AI, pay for an API inside a normal web request.",
  l1: "Your AI agent needs data. But the API wants an account, a credit card, and an API key.",
  l2: "x402 replaces all of that with one HTTP status code. 402: Payment Required.",
  l3: "Step one. The client calls the endpoint, like any normal request.",
  l4: "Step two. The server replies 402, with a JSON body: the amount, the token, the network, and the address to pay.",
  l5: "Step three. The client signs a USDC transfer with its wallet, and retries, with the signature in the X-PAYMENT header.",
  l6: "Step four. A facilitator verifies the signature, and settles the transfer on chain.",
  l7: "On Solana, that's one block. About four hundred milliseconds, for a fraction of a cent.",
  l8: "Step five. The server returns 200, with the data, and the transaction hash.",
  l9: "No accounts. No keys. Just HTTP and a wallet. That's x402.",
};
const IDS = Object.keys(TEXT);
export const GAP = 10;
export interface Word { w: string; at: number }
export interface Line { id: string; at: number; frames: number; words: Word[] }
export const LINES: Line[] = (() => {
  let t = 8;
  return IDS.map((id) => {
    const secs = (durations as Record<string, number>)[id];
    const frames = Math.round(secs * FPS);
    // word timings: speech spread over the clip by length, with a pause after punctuation
    const raw = TEXT[id].split(" ");
    const weight = raw.map((w) => w.length + 2 + (/[.,:]$/.test(w) ? 5 : 0));
    const total = weight.reduce((a, b) => a + b, 0);
    const lead = 4, speak = frames - lead - 8;
    let acc = 0;
    const words = raw.map((w, k) => {
      const at = t + lead + Math.round((acc / total) * speak);
      acc += weight[k];
      return { w, at };
    });
    const line = { id, at: t, frames, words };
    t += frames + GAP;
    return line;
  });
})();
export const L = (id: string) => LINES.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]/g, "");
export const wAt = (id: string, w: string, nth = 0) => {
  const hits = L(id).words.filter((x) => norm(x.w) === norm(w));
  const hit = hits[nth] ?? hits[0];
  if (!hit) throw new Error(`no "${w}" in ${id}`);
  return hit.at;
};
export const TOTAL = L("l9").at + L("l9").frames + 60;
export const sceneOf = (f: number) => [...LINES].reverse().find((l) => f >= l.at - 6) ?? LINES[0];

const pop = (f: number, at: number, d = 12) => back(prog(f, at, at + d));
const fade = (f: number, a: number, b: number) => 1 - prog(f, a, b);
const s0 = (v: number) => Math.max(0.0001, v);

// ---------------------------------------------------------------- layout zones (no overlaps)
// header 140–330 · stage 380–1080 · code 1120–1600 · captions 1660–1820
const ZONE = { head: 150, stage: 380, stageH: 700, code: 1130, cap: 1680 };

const Header: React.FC = () => {
  const f = useCurrentFrame();
  const cur = sceneOf(f);
  const step = { l3: 1, l4: 2, l5: 3, l6: 4, l7: 4, l8: 5 }[cur.id] ?? 0;
  const title: Record<string, string> = { l0: "WHAT IS x402?", l1: "THE PROBLEM", l2: "HTTP 402", l3: "REQUEST", l4: "PAYMENT REQUIRED", l5: "SIGN + RETRY", l6: "VERIFY + SETTLE", l7: "ON CHAIN", l8: "200 OK", l9: "x402" };
  const t = eOut(prog(f, cur.at - 6, cur.at + 6));
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: ZONE.head }}>
      <div style={{ display: "flex", gap: 10, height: 26, opacity: step ? 1 : 0 }}>
        {[1, 2, 3, 4, 5].map((k) => <div key={k} style={{ flex: 1, background: k <= step ? K.ok : K.line }} />)}
      </div>
      <div style={{ marginTop: 26, fontFamily: pixel, fontSize: 30, color: K.dim, letterSpacing: 2, opacity: step ? 1 : 0 }}>{`STEP ${step}/5`}</div>
      <div style={{ marginTop: 6, fontFamily: pixel, fontWeight: 700, fontSize: 76, color: K.text, lineHeight: 1, opacity: t, transform: `translateY(${(1 - t) * 24}px)` }}>{title[cur.id]}</div>
    </div>
  );
};

/** A code card that types its lines; `hi` lights a line from a frame on. */
const Code: React.FC<{ at: number; until: number; lines: { t: string; c?: string; hi?: number }[]; label: string; color: string }> = ({ at, until, lines, label, color }) => {
  const f = useCurrentFrame();
  if (f < at - 2 || f > until + 8) return null;
  const t = eOut(prog(f, at, at + 10)) * fade(f, until, until + 8);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: ZONE.code, opacity: t, transform: `translateY(${(1 - t) * 30}px)` }}>
      <div style={{ display: "inline-block", fontFamily: pixel, fontSize: 26, background: color, color: K.bg, padding: "6px 16px" }}>{label}</div>
      <div style={{ background: K.panel, border: `4px solid ${color}`, padding: "22px 28px", fontFamily: mono, fontWeight: 500, fontSize: 31, lineHeight: 1.5, color: K.text, whiteSpace: "pre" }}>
        {lines.map((l, k) => {
          const show = f >= at + 4 + k * 3;
          const lit = l.hi !== undefined && f >= l.hi;
          return (
            <div key={k} style={{ opacity: show ? 1 : 0, color: lit ? K.bg : l.c ?? K.text, background: lit ? K.ok : "transparent", margin: "0 -8px", padding: "0 8px" }}>
              {l.t}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const cur = LINES.find((l) => f >= l.at - 2 && f < l.at + l.frames + 6);
  if (!cur) return null;
  // chunks of at most 5 words, cut after punctuation
  const chunks: Word[][] = [];
  let c: Word[] = [];
  cur.words.forEach((w) => {
    c.push(w);
    if (c.length >= 5 || /[.,:]$/.test(w.w)) {
      chunks.push(c);
      c = [];
    }
  });
  if (c.length) chunks.push(c);
  const chunk = [...chunks].reverse().find((ch) => f >= ch[0].at - 2) ?? chunks[0];
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: ZONE.cap, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0 16px" }}>
      {chunk.map((w, k) => (
        <span key={k} style={{ fontFamily: display, fontWeight: 700, fontSize: 58, lineHeight: 1.15, color: f >= w.at ? K.text : "rgba(246,239,224,.35)" }}>{w.w}</span>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------- 3D voxels
const Cam: React.FC<{ z: number; y: number }> = ({ z, y }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  cam.position.set(0, y, z);
  cam.fov = 32;
  cam.lookAt(0, 0, 0);
  cam.updateProjectionMatrix();
  return null;
};
const Vox: React.FC<{ p: [number, number, number]; c: string; s?: number }> = ({ p, c, s = 0.92 }) => (
  <mesh position={p} castShadow>
    <boxGeometry args={[s, s, s]} />
    <meshStandardMaterial color={c} flatShading />
  </mesh>
);

/** Text out of the 5×7 pixel font, one voxel per pixel; each voxel drops in on its own. */
const VoxText: React.FC<{ text: string; colors: string[]; at: number; spin: number }> = ({ text, colors, at, spin }) => {
  const f = useCurrentFrame();
  const chars = [...text];
  const width = chars.length * 6 - 1;
  return (
    <group rotation={[0.18, spin, 0]} scale={chars.length > 3 ? 0.26 : 0.34}>
      {chars.flatMap((ch, ci) =>
        GLYPHS[ch].flatMap((row, y) =>
          [...row].map((px, x) => {
            if (px !== "#") return null;
            const k = ci * 40 + y * 5 + x;
            const t = eOut(prog(f, at + ci * 4 + ((k * 7) % 9), at + ci * 4 + ((k * 7) % 9) + 12));
            return <Vox key={`${ci}-${x}-${y}`} p={[ci * 6 + x - width / 2 + 0.5, 3 - y + (1 - t) * 9, 0]} c={colors[ci % colors.length]} s={0.92 * s0(t)} />;
          }),
        ),
      )}
    </group>
  );
};

/** A USDC coin built from voxels: a disc with a "$". */
const VoxCoin: React.FC<{ spin: number }> = ({ spin }) => {
  const DOLLAR = ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."];
  const cells: React.ReactNode[] = [];
  for (let y = -5; y <= 5; y++)
    for (let x = -5; x <= 5; x++) {
      if (x * x + y * y > 30) continue;
      const g = DOLLAR[3 - y]?.[x + 2];
      cells.push(<Vox key={`${x}${y}`} p={[x, y, 0]} c={g === "#" ? C.paper : x * x + y * y > 20 ? "#1d5fa6" : K.usdc} />);
      if (g === "#") cells.push(<Vox key={`f${x}${y}`} p={[x, y, 0.5]} c={C.paper} s={0.5} />);
    }
  return <group rotation={[0, spin, 0]} scale={0.3}>{cells}</group>;
};

/** Solana blocks: a row of cubes; the newest one carries the payment. */
const Chain: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const slide = eInOut(prog(f, at + 26, at + 44));
  return (
    <group rotation={[0.35, -0.6, 0]} position={[0.6 - slide * 1.5, -0.2, 0]}>
      {[0, 1, 2, 3, 4].map((k) => {
        const isNew = k === 4;
        const t = isNew ? eOut(prog(f, at + 8, at + 22)) : 1;
        return (
          <group key={k} position={[(k - 2) * 1.5, isNew ? (1 - t) * 4 : 0, 0]} scale={isNew ? s0(t) : 1}>
            <mesh>
              <boxGeometry args={[1.1, 1.1, 1.1]} />
              <meshStandardMaterial color={isNew ? K.ok : k % 2 ? K.sol1 : "#3b2a6b"} flatShading />
            </mesh>
            {k > 0 ? (
              <mesh position={[-0.75, 0, 0]}>
                <boxGeometry args={[0.4, 0.14, 0.14]} />
                <meshStandardMaterial color={K.sol2} flatShading />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

const Voxels: React.FC = () => {
  const f = useCurrentFrame();
  const cur = sceneOf(f).id;
  const l0 = L("l0"), l2 = L("l2"), l5 = L("l5"), l7 = L("l7"), l9 = L("l9");
  const on = cur === "l0" || cur === "l2" || cur === "l5" || cur === "l7" || cur === "l9";
  if (!on) return null;
  return (
    <div style={{ position: "absolute", left: 0, top: ZONE.stage, width: W, height: ZONE.stageH }}>
      <ThreeCanvas width={W} height={ZONE.stageH} dpr={1} flat gl={{ antialias: true }}>
        <Cam z={9} y={1.2} />
        <ambientLight intensity={1.4} />
        <directionalLight position={[4, 6, 8]} intensity={2.2} />
        <directionalLight position={[-6, -2, 4]} intensity={0.6} />
        {cur === "l0" ? <VoxText text="x402" colors={[K.ok, C.paper, C.paper, C.paper]} at={l0.at} spin={Math.sin((f - l0.at) / 26) * 0.35} /> : null}
        {cur === "l2" ? <VoxText text="402" colors={[K.due]} at={wAt("l2", "402:") - 6} spin={Math.sin((f - l2.at) / 30) * 0.35} /> : null}
        {cur === "l5" ? (
          <group position={[0, 0.9 + Math.sin(f / 10) * 0.08, 0]} scale={s0(pop(f, wAt("l5", "signs") - 4, 14))}>
            <VoxCoin spin={(f - l5.at) * 0.07} />
          </group>
        ) : null}
        {cur === "l7" ? <Chain at={l7.at} /> : null}
        {cur === "l9" ? <VoxText text="x402" colors={[K.ok, C.paper, C.paper, C.paper]} at={l9.at} spin={Math.sin((f - l9.at) / 26) * 0.3} /> : null}
      </ThreeCanvas>
    </div>
  );
};

// ---------------------------------------------------------------- 2D pixel stage
const PX = 12;
const CLIENT_X = 90, SERVER_X = W - 90 - 14 * PX, LANE_Y = ZONE.stage + 470;

const Actor: React.FC<{ grid: string[]; x: number; label: string; color: string; at: number; bob?: number }> = ({ grid, x, label, color, at, bob = 0 }) => {
  const f = useCurrentFrame();
  const t = pop(f, at, 14);
  return (
    <div style={{ position: "absolute", left: x, top: LANE_Y - 14 * PX + bob, transform: `scale(${t})`, transformOrigin: "50% 100%" }}>
      <Sprite grid={grid} palette={PAL} px={PX} />
      <div style={{ marginTop: 16, textAlign: "center", fontFamily: pixel, fontSize: 26, color }}>{label}</div>
    </div>
  );
};

/** A packet travelling along the lane: 0 at the client, 1 at the server. */
const Packet: React.FC<{ at: number; dir: 1 | -1; color: string; tag: string }> = ({ at, dir, color, tag }) => {
  const f = useCurrentFrame();
  if (f < at || f > at + 30) return null;
  const t = eInOut(prog(f, at, at + 22));
  const p = dir === 1 ? t : 1 - t;
  const x = lerp(CLIENT_X + 14 * PX + 20, SERVER_X - 12 * 9 - 20, p);
  const hopY = -Math.sin(t * Math.PI) * 60;
  return (
    <div style={{ position: "absolute", left: x, top: LANE_Y - 140 + hopY, opacity: fade(f, at + 24, at + 30) }}>
      <Sprite grid={PACKET} palette={tint(color)} px={9} />
      <div style={{ marginTop: 10, fontFamily: pixel, fontSize: 24, color, textAlign: "center", width: 108 }}>{tag}</div>
    </div>
  );
};

const PixelStage: React.FC = () => {
  const f = useCurrentFrame();
  const cur = sceneOf(f).id;
  const flow = ["l3", "l4", "l5", "l6", "l8"].includes(cur);
  const l1 = L("l1");
  const happy = cur === "l8" && f >= wAt("l8", "200,") + 20;
  return (
    <>
      {/* the problem: three walls in front of the agent */}
      {cur === "l1" ? (
        <>
          <div style={{ position: "absolute", left: (W - 14 * 16) / 2, top: ZONE.stage + 60, transform: `scale(${pop(f, l1.at, 14)})` }}>
            <Sprite grid={ROBOT} palette={PAL} px={16} />
          </div>
          {([["account", LOCK, 140], ["credit", CARD, 470], ["key.", KEY, 800]] as [string, string[], number][]).map(([w, g, x], k) => {
            const at = wAt("l1", w);
            const shake = Math.sin((f - at) * 1.7) * 6 * fade(f, at, at + 10);
            return (
              <div key={k} style={{ position: "absolute", left: x - (g[0].length * 10) / 2 + shake, top: ZONE.stage + 430, transform: `scale(${pop(f, at - 2)})`, textAlign: "center" }}>
                <Sprite grid={g} palette={PAL} px={10} />
                <div style={{ marginTop: 14, fontFamily: pixel, fontSize: 24, color: K.due }}>{["ACCOUNT", "CREDIT CARD", "API KEY"][k]}</div>
              </div>
            );
          })}
        </>
      ) : null}
      {flow ? (
        <>
          <Actor grid={happy ? ROBOT_HAPPY : ROBOT} x={CLIENT_X} label="CLIENT" color={K.req} at={L("l3").at} bob={happy ? -Math.abs(Math.sin(f * 0.25)) * 20 : 0} />
          <Actor grid={SERVER} x={SERVER_X} label="API SERVER" color={K.text} at={L("l3").at + 4} />
          {/* the lane */}
          <div style={{ position: "absolute", left: CLIENT_X + 14 * PX + 20, right: W - SERVER_X + 20, top: LANE_Y - 4, height: 8, backgroundImage: `repeating-linear-gradient(90deg, ${K.line} 0 16px, transparent 16px 28px)` }} />
        </>
      ) : null}
      {cur === "l3" ? <Packet at={wAt("l3", "calls")} dir={1} color={K.req} tag="GET" /> : null}
      {cur === "l4" ? <Packet at={wAt("l4", "402,") - 6} dir={-1} color={K.due} tag="402" /> : null}
      {cur === "l5" ? (
        <>
          <div style={{ position: "absolute", left: CLIENT_X + 20, top: ZONE.stage + 30, transform: `scale(${pop(f, wAt("l5", "wallet,") - 4)})` }}>
            <Sprite grid={WALLET} palette={PAL} px={10} />
            <div style={{ marginTop: 10, fontFamily: pixel, fontSize: 24, color: K.ok }}>WALLET</div>
          </div>
          <Packet at={wAt("l5", "retries,")} dir={1} color={K.ok} tag="GET+PAY" />
        </>
      ) : null}
      {cur === "l6" ? (
        <div style={{ position: "absolute", left: (W - 12 * 14) / 2, top: ZONE.stage + 70, transform: `scale(${pop(f, wAt("l6", "facilitator") - 4)})`, textAlign: "center" }}>
          <Sprite grid={SHIELD} palette={{ ...PAL, S: "#2d2a26", L: f >= wAt("l6", "verifies") ? K.ok : K.dim }} px={14} />
          <div style={{ marginTop: 12, fontFamily: pixel, fontSize: 26, color: K.ok }}>FACILITATOR</div>
        </div>
      ) : null}
      {cur === "l8" ? <Packet at={wAt("l8", "200,") - 4} dir={-1} color={K.ok} tag="200" /> : null}
    </>
  );
};

const Codes: React.FC = () => {
  const l0 = L("l0"), l2 = L("l2"), l3 = L("l3"), l4 = L("l4"), l5 = L("l5"), l6 = L("l6"), l7 = L("l7"), l8 = L("l8");
  const end = (l: Line) => l.at + l.frames + GAP - 8;
  return (
    <>
      <Code
        at={wAt("l0", "open") - 4}
        until={end(l0)}
        label="DEFINITION"
        color={K.ok}
        lines={[{ t: "x402 = HTTP 402 + stablecoins", hi: wAt("l0", "protocol") }, { t: "open protocol (by Coinbase, 2025)", c: K.dim }, { t: "client: human or AI agent", hi: wAt("l0", "AI,") }, { t: "pays per request, over plain HTTP", hi: wAt("l0", "request.") }]}
      />
      <Code at={l2.at + 10} until={end(l2)} label="RFC 2068 · 1997" color={K.due} lines={[{ t: "402 Payment Required" }, { t: "  reserved for future use", c: K.dim }, { t: "x402: the future is now", c: K.ok, hi: wAt("l2", "402:") }]} />
      <Code at={wAt("l3", "calls") - 4} until={end(l3)} label="CLIENT → SERVER" color={K.req} lines={[{ t: "GET /api/weather HTTP/1.1" }, { t: "Host: api.example.com", c: K.dim }]} />
      <Code
        at={wAt("l4", "402,") - 2}
        until={end(l4)}
        label="SERVER → CLIENT"
        color={K.due}
        lines={[
          { t: "HTTP/1.1 402 Payment Required", c: K.due },
          { t: "{ \"accepts\": [{" },
          { t: "  \"maxAmountRequired\": \"10000\",", hi: wAt("l4", "amount,") },
          { t: "  \"asset\": \"USDC\",", hi: wAt("l4", "token,") },
          { t: "  \"network\": \"solana\",", hi: wAt("l4", "network,") },
          { t: "  \"payTo\": \"7xKp…3fQ\"", hi: wAt("l4", "address") },
          { t: "}] }   // 10000 = $0.01 (6 dp)", c: K.dim },
        ]}
      />
      <Code
        at={wAt("l5", "retries,") - 2}
        until={end(l5)}
        label="CLIENT → SERVER (RETRY)"
        color={K.ok}
        lines={[{ t: "GET /api/weather HTTP/1.1" }, { t: "X-PAYMENT: eyJ4NDAyVmVyc2lv…", hi: wAt("l5", "X-PAYMENT") }, { t: "  base64 { scheme: \"exact\",", c: K.dim }, { t: "    signed USDC transfer }", c: K.dim }]}
      />
      <Code
        at={wAt("l6", "verifies") - 4}
        until={end(l6)}
        label="SERVER → FACILITATOR"
        color={K.ok}
        lines={[{ t: "POST /verify  → isValid: true", hi: wAt("l6", "verifies") + 4 }, { t: "POST /settle  → submitted", hi: wAt("l6", "settles") + 4 }, { t: "tx: 5Hq3…9ZkW", c: K.dim }]}
      />
      <Code
        at={l7.at + 4}
        until={end(l7)}
        label="SOLANA"
        color={K.sol2}
        lines={[{ t: "blocks in the tx:   1", hi: wAt("l7", "block.") }, { t: "time to confirm:  ~400 ms", hi: wAt("l7", "milliseconds,") }, { t: "network fee:     < $0.001", hi: wAt("l7", "cent.") }]}
      />
      <Code
        at={wAt("l8", "200,") - 2}
        until={end(l8)}
        label="SERVER → CLIENT"
        color={K.ok}
        lines={[{ t: "HTTP/1.1 200 OK", c: K.ok }, { t: "X-PAYMENT-RESPONSE: {tx:\"5Hq3…\"}", hi: wAt("l8", "hash.") }, { t: "{ \"city\": \"Lisbon\", \"temp\": 21 }", hi: wAt("l8", "data,") }]}
      />
    </>
  );
};

const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const l9 = L("l9");
  if (f < l9.at - 4) return null;
  const items: [string, string][] = [["accounts.", "NO ACCOUNTS"], ["keys.", "NO KEYS"], ["wallet.", "HTTP + WALLET"]];
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: ZONE.code + 40, display: "flex", flexDirection: "column", gap: 22, alignItems: "center" }}>
      {items.map(([w, label], k) => (
        <div key={k} style={{ transform: `scale(${pop(f, wAt("l9", w) - 2)})`, fontFamily: pixel, fontWeight: 700, fontSize: 56, color: k === 2 ? K.bg : K.text, background: k === 2 ? K.ok : "transparent", border: `4px solid ${k === 2 ? K.ok : K.line}`, padding: "8px 28px" }}>
          {label}
        </div>
      ))}
    </div>
  );
};

/** Hard cut between scenes through a pixel dissolve: square blocks fill, then clear. */
const PixelWipe: React.FC = () => {
  const f = useCurrentFrame();
  const cut = LINES.slice(1).find((l) => Math.abs(f - (l.at - 6)) <= 6);
  if (!cut) return null;
  const c = cut.at - 6;
  const cell = 90;
  const cols = Math.ceil(W / cell), rows = Math.ceil(1920 / cell);
  const blocks: React.ReactNode[] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const r = ((x * 37 + y * 101) % 23) / 23;
      const on = f < c ? f - (c - 6) >= r * 6 : f - c <= (1 - r) * 6;
      if (on) blocks.push(<rect key={`${x}-${y}`} x={x * cell} y={y * cell} width={cell} height={cell} fill={K.panel} />);
    }
  return (
    <svg width={W} height={1920} style={{ position: "absolute", inset: 0 }} shapeRendering="crispEdges">
      {blocks}
    </svg>
  );
};

export const X402Vertical: React.FC = () => {
  const f = useCurrentFrame();
  const speaking = (fr: number) => LINES.some((l) => fr >= l.at - 4 && fr <= l.at + l.frames + 4);
  const fx = (at: number, name: string, v = 0.35) => (
    <Sequence key={`${name}${at}`} from={Math.max(0, Math.round(at))} durationInFrames={40} layout="none">
      <Audio src={staticFile(`x402v/${name}.mp3`)} volume={v} />
    </Sequence>
  );
  return (
    <AbsoluteFill style={{ background: K.bg }}>
      {/* faint pixel grid on the stage */}
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(${K.line}55 2px, transparent 2px), linear-gradient(90deg, ${K.line}55 2px, transparent 2px)`, backgroundSize: "60px 60px", opacity: 0.6 }} />
      <Header />
      <PixelStage />
      <Voxels />
      <Codes />
      <Outro />
      <Captions />
      <PixelWipe />
      {LINES.map((l) => (
        <Sequence key={l.id} from={l.at} durationInFrames={l.frames + 12} layout="none">
          <Audio src={staticFile(`x402v/${l.id}.mp3`)} />
        </Sequence>
      ))}
      <Audio src={staticFile("x402v/music.mp3")} loop volume={(fr) => (speaking(fr) ? 0.09 : 0.2) * Math.min(1, fr / 12) * fade(fr, TOTAL - 40, TOTAL)} />
      {fx(wAt("l1", "account,"), "deny", 0.25)}
      {fx(wAt("l1", "credit"), "deny", 0.25)}
      {fx(wAt("l1", "key."), "deny", 0.25)}
      {fx(wAt("l3", "calls"), "blip", 0.3)}
      {fx(wAt("l4", "402,"), "deny", 0.3)}
      {fx(wAt("l5", "signs"), "coin", 0.35)}
      {fx(wAt("l5", "retries,"), "blip", 0.3)}
      {fx(wAt("l6", "verifies") + 4, "blip", 0.3)}
      {fx(L("l7").at + 22, "coin", 0.3)}
      {fx(wAt("l8", "200,"), "coin", 0.4)}
      <div style={{ display: "none" }}>{f}</div>
    </AbsoluteFill>
  );
};
