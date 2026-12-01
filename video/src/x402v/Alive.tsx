import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import type React from "react";
import { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { back, eInOut, eOut, lerp, prog, type V3 } from "../lib/anim";
import { C, display, mono } from "../theme";
import { CARD, GLYPHS, KEY, LOCK, PACKET, ROBOT, ROBOT_HAPPY, SERVER, SHIELD, WALLET, type Palette } from "./pixels";
import { K, L, LINES, PAL, pixel, sceneOf, TOTAL, wAt, type Line, type Word } from "./X402Vertical";

export { TOTAL as ALIVE_TOTAL };
const W = 1080, H = 1920;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const pop = (f: number, at: number, d = 12) => back(prog(f, at, at + d));
const fade = (f: number, a: number, b: number) => 1 - prog(f, a, b);
const s0 = (v: number) => Math.max(0.0001, v);
const rnd = (i: number, n = 0) => {
  const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const end = (l: Line) => l.at + l.frames;

// ---------------------------------------------------------------- the world
const VOX = 0.12;
const ST = {
  logo: [0, 0, 0] as V3,
  problem: [-7, 0, 0] as V3,
  flow: [7, 0, 0] as V3,
  chain: [5.6, 6.2, -7] as V3,
};
const ROBOT_AT: V3 = [5.4, 0, 0.6];
const SERVER_AT: V3 = [8.7, 0, 0];
const FACIL_AT: V3 = [7.05, 0, -1.6];

/** A pixel sprite extruded into voxels: one merged mesh per colour, bottom-centred. */
const VoxelSprite: React.FC<{ grid: string[]; palette: Palette; depth?: number; vox?: number; position?: V3; rotation?: V3; scale?: number }> = ({ grid, palette, depth = 3, vox = VOX, position, rotation, scale = 1 }) => {
  const meshes = useMemo(() => {
    const w = Math.max(...grid.map((r) => r.length));
    const h = grid.length;
    const byColor = new Map<string, THREE.BufferGeometry[]>();
    grid.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        const col = palette[ch];
        if (ch === "." || !col) return;
        for (let d = 0; d < depth; d++) {
          const g = new THREE.BoxGeometry(vox, vox, vox);
          g.translate((x - w / 2 + 0.5) * vox, (h - y - 0.5) * vox, (d - (depth - 1) / 2) * vox);
          const list = byColor.get(col) ?? [];
          list.push(g);
          byColor.set(col, list);
        }
      }),
    );
    return [...byColor.entries()].map(([col, gs]) => ({ col, geo: mergeGeometries(gs) }));
  }, [grid, palette, depth, vox]);
  return (
    <group position={position} rotation={rotation} scale={s0(scale)}>
      {meshes.map(({ col, geo }) => (
        <mesh key={col} geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial color={col} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/** 5×7 pixel-font text in voxels, each voxel dropping in on its own. */
const VoxText: React.FC<{ text: string; colors: string[]; at: number; position: V3; scale: number; rise?: number }> = ({ text, colors, at, position, scale, rise = 9 }) => {
  const f = useCurrentFrame();
  const chars = [...text];
  const width = chars.length * 6 - 1;
  return (
    <group position={position} scale={scale}>
      {chars.flatMap((ch, ci) =>
        GLYPHS[ch].flatMap((row, y) =>
          [...row].map((px, x) => {
            if (px !== "#") return null;
            const k = ci * 40 + y * 5 + x;
            const d = (k * 7) % 11;
            const t = eOut(prog(f, at + ci * 4 + d, at + ci * 4 + d + 14));
            if (t <= 0) return null;
            return (
              <mesh key={`${ci}-${x}-${y}`} position={[ci * 6 + x - width / 2 + 0.5, 7 - y + (1 - t) * rise, 0]} scale={0.92 * t} castShadow>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color={colors[ci % colors.length]} flatShading />
              </mesh>
            );
          }),
        ),
      )}
    </group>
  );
};

/** A USDC coin out of voxels. */
const VoxCoin: React.FC<{ spin: number; position: V3; scale: number }> = ({ spin, position, scale }) => {
  const DOLLAR = ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."];
  const geos = useMemo(() => {
    const blue: THREE.BufferGeometry[] = [], rim: THREE.BufferGeometry[] = [], white: THREE.BufferGeometry[] = [];
    for (let y = -5; y <= 5; y++)
      for (let x = -5; x <= 5; x++) {
        if (x * x + y * y > 30) continue;
        const g = DOLLAR[3 - y]?.[x + 2] === "#";
        const b = new THREE.BoxGeometry(1, 1, 1);
        b.translate(x, y, 0);
        (g ? white : x * x + y * y > 20 ? rim : blue).push(b);
        if (g) {
          const f = new THREE.BoxGeometry(0.9, 0.9, 0.6);
          f.translate(x, y, 0.6);
          white.push(f);
        }
      }
    return [[K.usdc, mergeGeometries(blue)], ["#1d5fa6", mergeGeometries(rim)], [C.paper, mergeGeometries(white)]] as [string, THREE.BufferGeometry][];
  }, []);
  return (
    <group position={position} rotation={[0, spin, 0]} scale={s0(scale)}>
      {geos.map(([c, g]) => (
        <mesh key={c} geometry={g} castShadow>
          <meshStandardMaterial color={c} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/** The three obstacles of the old way float in an arc over the agent; at `boom` they burst into voxels. */
const OBST: [string[], V3, number][] = [
  [LOCK, [-1.5, 2.35, 0], 0.5],
  [CARD, [0, 3.05, -0.3], 0],
  [KEY, [1.5, 2.35, 0], -0.5],
];
const Walls: React.FC<{ boom: number; ats: number[] }> = ({ boom, ats }) => {
  const f = useCurrentFrame();
  const t = Math.max(0, (f - boom) / 30);
  if (t > 1.6) return null;
  const VX = 0.13;
  return (
    <group position={[ST.problem[0], 0, 0.2]}>
      {OBST.map(([grid, at, yaw], wi) => {
        const appear = pop(f, ats[wi] - 2, 14);
        const hit = f >= ats[wi] && f < ats[wi] + 12 ? Math.sin((f - ats[wi]) * 2.2) * 0.12 * (1 - (f - ats[wi]) / 12) : 0;
        const w = Math.max(...grid.map((r) => r.length));
        const h = grid.length;
        const bob = Math.sin(f / 18 + wi * 2) * 0.08;
        return (
          <group key={wi} position={[at[0], at[1] + bob + (1 - appear) * -1.5, at[2]]} rotation={[0, yaw + Math.sin(f / 30 + wi) * 0.15 + hit, hit * 0.5]} scale={s0(appear)}>
            {grid.flatMap((row, y) =>
              [...row].map((ch, x) => {
                if (ch === "." || !PAL[ch]) return null;
                const i = wi * 300 + y * 20 + x;
                const base: V3 = [(x - w / 2 + 0.5) * VX, (h / 2 - y) * VX, 0];
                const v: V3 = [(rnd(i, 1) - 0.5) * 8, 1 + rnd(i, 2) * 5, (rnd(i, 3) - 0.1) * 7];
                const p: V3 = f < boom ? base : [base[0] + v[0] * t, base[1] + v[1] * t - 9 * t * t, base[2] + v[2] * t];
                return (
                  <mesh key={i} position={p} rotation={[t * rnd(i, 4) * 9, t * rnd(i, 5) * 9, 0]} scale={s0(VX * 0.94 * (1 - clamp01((t - 1.1) / 0.5)))} castShadow>
                    <boxGeometry args={[1, 1, 2]} />
                    <meshStandardMaterial color={PAL[ch]} flatShading />
                  </mesh>
                );
              }),
            )}
            {/* a red prohibition bar across each, once it is named */}
            {f < boom ? (
              <mesh position={[0, 0, 0.2]} rotation={[0, 0, -0.75]} scale={[s0(eOut(prog(f, ats[wi] + 4, ats[wi] + 12))) * w * VX * 1.25, VX * 1.3, VX * 1.2]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color={C.red} flatShading />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

/** A request travelling between client and server in an arc. */
const flight = (f: number, at: number, from: V3, to: V3, h = 1.6, dur = 22): { p: V3; t: number } | null => {
  if (f < at || f > at + dur + 2) return null;
  const t = eInOut(prog(f, at, at + dur));
  return { p: [lerp(from[0], to[0], t), lerp(from[1], to[1], t) + Math.sin(t * Math.PI) * h, lerp(from[2], to[2], t)], t };
};

const Burst: React.FC<{ at: number; origin: V3; count?: number; colors: string[] }> = ({ at, origin, count = 50, colors }) => {
  const f = useCurrentFrame();
  const t = (f - at) / 30;
  if (t < 0 || t > 1.4) return null;
  return (
    <group position={origin}>
      {Array.from({ length: count }).map((_, i) => {
        const a = rnd(i, 1) * Math.PI * 2;
        const sp = 1.5 + rnd(i, 2) * 2.5;
        const p: V3 = [Math.cos(a) * sp * t, 0.8 + (3 + rnd(i, 3) * 3) * t - 6 * t * t, Math.sin(a) * sp * t * 0.6];
        return (
          <mesh key={i} position={p} rotation={[t * 8 * rnd(i, 4), t * 6, 0]} scale={s0(0.09 * (1 - clamp01((t - 1) / 0.4)))}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color={colors[i % colors.length]} flatShading />
          </mesh>
        );
      })}
    </group>
  );
};

/** Drifting cubes in the dark: the world is always moving a little. */
const Drift: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {Array.from({ length: 46 }).map((_, i) => {
        const x = (rnd(i, 1) - 0.5) * 34;
        const z = -7 - rnd(i, 2) * 18;
        const y = 1 + rnd(i, 3) * 9 + Math.sin(f / 40 + i) * 0.25;
        const s = 0.15 + rnd(i, 4) * 0.45;
        const col = i % 9 === 0 ? K.ok : i % 13 === 0 ? K.due : i % 7 === 0 ? K.sol1 : "#2b2520";
        return (
          <mesh key={i} position={[x + Math.sin(f / 90 + i) * 0.3, y, z]} rotation={[f / 120 + i, f / 150 + i * 2, 0]} scale={s}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color={col} flatShading />
          </mesh>
        );
      })}
    </>
  );
};

/** Solana: a row of blocks sliding by; the newest carries the payment. */
const Chain: React.FC<{ at: number; until: number }> = ({ at, until }) => {
  const f = useCurrentFrame();
  const slide = (f - at) * 0.012;
  const drop = eOut(prog(f, at + 10, at + 24));
  if (f < at - 12 || f > until + 14) return null;
  return (
    <group position={ST.chain} scale={s0(eOut(prog(f, at - 12, at + 6)) * (1 - eInOut(prog(f, until, until + 14))))}>
      {[-3, -2, -1, 0, 1, 2].map((k) => {
        const isNew = k === 2;
        const x = k * 1.25 - slide;
        return (
          <group key={k} position={[x, isNew ? (1 - drop) * 3 : 0, 0]} scale={isNew ? s0(drop) : 1} rotation={[0, 0.3, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.9, 0.9, 0.9]} />
              <meshStandardMaterial color={isNew ? K.ok : k % 2 ? K.sol1 : "#4b2f8c"} flatShading />
            </mesh>
            <mesh position={[-0.62, 0, 0]}>
              <boxGeometry args={[0.36, 0.12, 0.12]} />
              <meshStandardMaterial color={K.sol2} flatShading />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

const Cam: React.FC<{ p: V3; t: V3 }> = ({ p, t }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  cam.position.set(...p);
  cam.fov = 42;
  cam.lookAt(...t);
  cam.updateProjectionMatrix();
  return null;
};

/** Camera stops: [frame, position, target]; flights between them are eased. */
const camAt = (f: number): { p: V3; t: V3 } => {
  const at = (id: string) => L(id).at;
  const stops: [number, V3, V3][] = [
    [0, [0, 1.6, 6.5], [0, 1.0, 0]],
    [wAt("l0", "open") - 4, [0, 2.6, 12.6], [0, -0.2, 0]],
    [at("l1") - 10, [0.3, 2.8, 12.6], [0, -0.2, 0]],
    [at("l1") + 10, [-7, 2.9, 13.6], [-7, 1.15, 0]],
    [wAt("l2", "replaces") - 4, [-7, 2.9, 13.6], [-7, 1.15, 0]],
    [wAt("l2", "replaces") + 14, [-7, 2.9, 11.5], [-7, 0.6, 0]],
    [at("l3") - 10, [-7, 2.9, 11.5], [-7, 0.6, 0]],
    [at("l3") + 14, [7.05, 2.9, 13.2], [7.05, 0.1, 0]],
    [at("l5") - 4, [7.05, 2.9, 13.2], [7.05, 0.1, 0]],
    [at("l5") + 16, [6.8, 2.7, 12.4], [6.8, 0.3, 0]],
    [at("l6") - 4, [6.8, 2.7, 12.4], [6.8, 0.3, 0]],
    [at("l6") + 14, [7.05, 3.2, 13], [7.05, 0.1, -0.6]],
    [at("l7") - 6, [7.05, 3.2, 13], [7.05, 0.1, -0.6]],
    [at("l7") + 20, [7.0, 7.8, 9.5], [6.7, 5.6, -7]],
    [at("l8") - 6, [7.0, 7.8, 9.5], [6.7, 5.6, -7]],
    [at("l8") + 16, [7.05, 2.9, 13], [7.05, 0.2, 0]],
    [at("l9") - 4, [7.05, 2.9, 13], [7.05, 0.2, 0]],
    [at("l9") + 30, [0, 5.5, 21], [0, 0.6, -1]],
    [TOTAL, [0, 4.2, 15], [0, 0.8, 0]],
  ];
  let i = stops.findIndex((s) => s[0] > f);
  if (i === -1) return { p: stops[stops.length - 1][1], t: stops[stops.length - 1][2] };
  if (i === 0) return { p: stops[0][1], t: stops[0][2] };
  const [f0, p0, t0] = stops[i - 1];
  const [f1, p1, t1] = stops[i];
  const k = eInOut(clamp01((f - f0) / (f1 - f0)));
  const mix = (a: V3, b: V3): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  // a slow breathing orbit keeps every hold alive
  const p = mix(p0, p1);
  return { p: [p[0] + Math.sin(f / 70) * 0.35, p[1] + Math.sin(f / 55) * 0.08, p[2]], t: mix(t0, t1) };
};

const World: React.FC = () => {
  const f = useCurrentFrame();
  const { p, t } = camAt(f);
  const l0 = L("l0"), l3 = L("l3"), l7 = L("l7"), l9 = L("l9");
  const boom = wAt("l2", "replaces");
  const ask = wAt("l3", "calls");
  const a402 = wAt("l4", "402,");
  const signs = wAt("l5", "signs");
  const retry = wAt("l5", "retries,");
  const facil = wAt("l6", "facilitator");
  const verified = wAt("l6", "verifies");
  const ok = wAt("l8", "200,");
  const happy = f >= ok + 22;
  const robotHop = happy ? Math.abs(Math.sin((f - ok) * 0.25)) * 0.35 : Math.max(0, Math.sin(clamp01((f - ask + 6) / 10) * Math.PI)) * 0.15;
  const serverHop = Math.max(0, Math.sin(clamp01((f - a402 + 4) / 10) * Math.PI)) * 0.2 + Math.max(0, Math.sin(clamp01((f - verified) / 10) * Math.PI)) * 0.12;
  const from: V3 = [ROBOT_AT[0] + 0.7, 1.0, ROBOT_AT[2]];
  const to: V3 = [SERVER_AT[0] - 0.8, 1.0, SERVER_AT[2]];
  const packets: [number, V3, V3, string][] = [
    [ask, from, to, K.req],
    [a402 - 4, to, from, K.due],
    [retry, from, to, K.ok],
    [ok - 2, to, from, K.ok],
  ];
  return (
    <ThreeCanvas width={W} height={H} shadows dpr={1} flat gl={{ antialias: true }} style={{ position: "absolute", inset: 0 }}>
      <color attach="background" args={[K.bg]} />
      <fog attach="fog" args={[K.bg, 14, 34]} />
      <Cam p={p} t={t} />
      <ambientLight intensity={1.2} />
      <hemisphereLight args={["#fff6e0", "#2a221c", 0.8]} />
      <directionalLight position={[5, 10, 7]} intensity={2.4} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-0.0005} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#1a1612" />
      </mesh>
      <gridHelper args={[120, 200, "#2f2822", "#241e1a"]} position={[0, 0.002, 0]} />
      <Drift />

      {/* logo station: a pedestal of tiles ripples in, the logo drops on it, coins orbit above */}
      {Array.from({ length: 11 * 5 }).map((_, i) => {
        const gx = (i % 11) - 5, gz = Math.floor(i / 11) - 2;
        const d = Math.hypot(gx, gz * 1.6);
        const t = eOut(prog(f, d * 2.2 - 10, d * 2.2 + 2));
        const lit = (gx + gz + Math.floor(f / 6)) % 5 === 0;
        return (
          <mesh key={i} position={[gx * 0.42, -0.25 + t * 0.25 + (lit ? 0.04 : 0), gz * 0.42]} scale={[0.4, s0(0.16 * t), 0.4]} receiveShadow castShadow>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color={lit ? K.ok : (gx + gz) % 2 ? "#2a241f" : "#211c18"} flatShading />
          </mesh>
        );
      })}
      <group position={[0, 0.12 + Math.sin(f / 22) * 0.05, 0]} rotation={[0, Math.sin(f / 45) * 0.18, 0]}>
        <VoxText text="x402" colors={[K.ok, C.paper, C.paper, C.paper]} at={-8} position={[0, 0, 0]} scale={0.17} />
      </group>
      {[0, 1, 2, 3].map((k) => {
        const a = f / 34 + (k * Math.PI) / 2;
        return <VoxCoin key={k} spin={f * 0.09 + k} position={[Math.cos(a) * 2.6, 2.75 + Math.sin(f / 16 + k) * 0.12, Math.sin(a) * 1.3 - 0.3]} scale={0.04 * pop(f, l0.at + 26 + k * 5)} />;
      })}

      {/* the problem: three walls in front of the agent, then x402 blows them away */}
      <VoxelSprite grid={f >= boom ? ROBOT_HAPPY : ROBOT} palette={PAL} position={[ST.problem[0], Math.max(0, Math.sin(clamp01((f - boom) / 14) * Math.PI)) * 0.5, 0.7]} rotation={[0, Math.sin(f / 25) * 0.12, 0]} scale={pop(f, L("l1").at - 4, 14) * 1.15} />
      <Walls boom={boom} ats={[wAt("l1", "account,"), wAt("l1", "credit"), wAt("l1", "key.")]} />
      <VoxText text="402" colors={[K.due]} at={wAt("l2", "402:") - 4} position={[ST.problem[0], 2.3, -0.4]} scale={0.15} rise={6} />

      {/* the flow station */}
      <VoxelSprite grid={happy ? ROBOT_HAPPY : ROBOT} palette={PAL} position={[ROBOT_AT[0], robotHop, ROBOT_AT[2]]} rotation={[0, 0.45, 0]} scale={pop(f, l3.at - 10, 14)} />
      <VoxelSprite grid={SERVER} palette={{ ...PAL, L: f >= a402 && f < ok ? K.due : K.ok }} depth={5} position={[SERVER_AT[0], serverHop, SERVER_AT[2]]} rotation={[0, -0.45, 0]} scale={pop(f, l3.at - 6, 14)} />
      {Array.from({ length: 12 }).map((_, k) => (
        <mesh key={k} position={[lerp(from[0] + 0.3, to[0] - 0.3, k / 11), 0.03, ROBOT_AT[2] * 0.5]} scale={s0(pop(f, l3.at + k * 1.5, 10))} receiveShadow>
          <boxGeometry args={[0.18, 0.06, 0.18]} />
          <meshStandardMaterial color={K.line} flatShading />
        </mesh>
      ))}
      {packets.map(([at, a, b, col], k) => {
        const fl = flight(f, at, a, b);
        if (!fl) return null;
        return <VoxelSprite key={k} grid={PACKET} palette={{ ...PAL, W: col }} depth={2} vox={0.06} position={fl.p} rotation={[0, fl.t * Math.PI * 2, Math.sin(fl.t * Math.PI) * 0.4]} />;
      })}
      {/* the 402 sign above the server, which becomes 200 */}
      {f >= a402 - 2 && f < L("l9").at ? <VoxText text={f >= ok ? "200" : "402"} colors={[f >= ok ? K.ok : K.due]} at={f >= ok ? ok : a402 - 2} position={[SERVER_AT[0], 2.0, SERVER_AT[2]]} scale={0.07} rise={5} /> : null}
      {/* the wallet and the coin it signs */}
      {f >= signs - 8 && f < retry + 26 ? (
        <VoxelSprite grid={WALLET} palette={PAL} depth={2} vox={0.07} position={[ROBOT_AT[0] - 0.2, 2.2 + Math.sin(f / 8) * 0.05, ROBOT_AT[2] + 0.2]} rotation={[0, 0.4, 0]} scale={pop(f, signs - 8) * fade(f, retry + 18, retry + 26)} />
      ) : null}
      {f >= signs && f < retry + 2 ? <VoxCoin spin={f * 0.15} position={[lerp(ROBOT_AT[0] + 0.3, from[0] + 0.1, eInOut(prog(f, retry - 10, retry))), lerp(2.6, 1.0, eInOut(prog(f, retry - 10, retry))), ROBOT_AT[2] + 0.4]} scale={0.05 * pop(f, signs)} /> : null}
      {/* the facilitator rises between them */}
      <VoxelSprite grid={SHIELD} palette={{ ...PAL, S: "#3a342d", L: f >= verified ? K.ok : K.dim }} depth={3} vox={0.1} position={[FACIL_AT[0], (1 - eOut(prog(f, facil - 6, facil + 10))) * -1.6, FACIL_AT[2]]} scale={f >= facil - 6 ? 1 : 0} />
      <Chain at={l7.at} until={l9.at} />
      <Burst at={ok + 20} origin={[ROBOT_AT[0], 0.6, ROBOT_AT[2]]} colors={[K.ok, C.paper, K.req, K.due]} />
      <Burst at={l9.at + 30} origin={[0, 1.4, 0]} count={70} colors={[K.ok, C.paper, K.sol2, K.usdc]} />
    </ThreeCanvas>
  );
};

// ---------------------------------------------------------------- overlays
const TITLES: Record<string, string> = { l0: "WHAT IS x402?", l1: "THE OLD WAY", l2: "ENTER x402", l3: "1 · REQUEST", l4: "2 · PAY ME FIRST", l5: "3 · SIGN + RETRY", l6: "4 · VERIFY + SETTLE", l7: "ON SOLANA", l8: "5 · 200 OK", l9: "x402" };
const STEP: Record<string, number> = { l3: 1, l4: 2, l5: 3, l6: 4, l7: 4, l8: 5 };

const Header: React.FC = () => {
  const f = useCurrentFrame();
  const cur = sceneOf(f);
  const title = TITLES[cur.id];
  const shown = Math.min(title.length, Math.max(0, Math.floor((f - cur.at + 6) * 1.2)));
  const step = STEP[cur.id] ?? 0;
  const cursor = Math.floor(f / 8) % 2 === 0 || shown < title.length;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 120 }}>
      <div style={{ display: "flex", gap: 10, height: 22 }}>
        {[1, 2, 3, 4, 5].map((k) => {
          const fill = k < step ? 1 : k === step ? eOut(prog(f, cur.at - 4, cur.at + 10)) : 0;
          return (
            <div key={k} style={{ flex: 1, background: K.line, position: "relative", opacity: step ? 1 : 0.25 }}>
              <div style={{ position: "absolute", inset: 0, width: `${fill * 100}%`, background: K.ok }} />
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 30, display: "inline-flex", alignItems: "center", background: "rgba(20,17,15,.82)", padding: "10px 18px" }}>
        <span style={{ fontFamily: pixel, fontWeight: 700, fontSize: 60, color: K.text, lineHeight: 1, whiteSpace: "nowrap" }}>{title.slice(0, shown)}</span>
        <span style={{ display: "inline-block", width: 34, height: 60, marginLeft: 8, background: cursor ? K.ok : "transparent" }} />
      </div>
    </div>
  );
};

/** Code card that types itself; highlighted lines light up when spoken. */
const Code: React.FC<{ at: number; until: number; label: string; color: string; hiColor?: string; lines: { t: string; c?: string; hi?: number }[] }> = ({ at, until, label, color, hiColor = K.ok, lines }) => {
  const f = useCurrentFrame();
  if (f < at - 2 || f > until + 10) return null;
  const inT = eOut(prog(f, at, at + 12));
  const outT = eInOut(prog(f, until, until + 10));
  let budget = Math.max(0, (f - at - 4) * 4);
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: 1190, transform: `translateY(${(1 - inT) * 80 + outT * 60}px) scale(${0.94 + 0.06 * inT})`, opacity: inT * (1 - outT) }}>
      <div style={{ display: "inline-block", fontFamily: pixel, fontSize: 26, background: color, color: K.bg, padding: "6px 16px" }}>{label}</div>
      <div style={{ background: "rgba(30,26,23,.95)", border: `4px solid ${color}`, boxShadow: `10px 10px 0 ${color}55`, padding: "20px 26px", fontFamily: mono, fontWeight: 500, fontSize: 31, lineHeight: 1.5, color: K.text, whiteSpace: "pre" }}>
        {lines.map((l, k) => {
          const n = Math.min(l.t.length, budget);
          budget -= l.t.length;
          const lit = l.hi !== undefined && f >= l.hi;
          const flash = l.hi !== undefined ? Math.max(0, 1 - Math.abs(f - l.hi - 3) / 6) : 0;
          return (
            <div key={k} style={{ color: lit ? K.bg : l.c ?? K.text, background: lit ? hiColor : "transparent", margin: "0 -8px", padding: "0 8px", transform: `scale(${1 + flash * 0.03})`, transformOrigin: "left center", minHeight: "1.5em" }}>
              {l.t.slice(0, n)}
              {n < l.t.length && n > 0 ? <span style={{ background: color, color: color }}>_</span> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Codes: React.FC = () => {
  const ids = ["l0", "l2", "l3", "l4", "l5", "l6", "l8"] as const;
  const [l0, l2, l3, l4, l5, l6, l8] = ids.map(L);
  return (
    <>
      <Code at={wAt("l0", "open") - 4} until={end(l0)} label="DEFINITION" color={K.ok} lines={[{ t: "x402 = HTTP 402 + stablecoins", hi: wAt("l0", "protocol") }, { t: "open protocol · Coinbase, 2025", c: K.dim }, { t: "payer: a human or an AI agent", hi: wAt("l0", "AI,") }, { t: "pays per request, over HTTP", hi: wAt("l0", "request.") }]} />
      <Code at={L("l1").at + 6} until={end(L("l1"))} label="THE OLD WAY" color={K.due} hiColor={K.due} lines={[{ t: "[ ] create an account", hi: wAt("l1", "account,") }, { t: "[ ] add a credit card", hi: wAt("l1", "credit") }, { t: "[ ] generate an API key", hi: wAt("l1", "key.") }, { t: "...before the first call", c: K.dim }]} />
      <Code at={wAt("l2", "status") - 4} until={end(l2)} label="RFC 2068 · 1997" color={K.due} lines={[{ t: "402 Payment Required", c: K.due }, { t: "\"reserved for future use\"", c: K.dim }, { t: "x402: the future arrived", hi: wAt("l2", "Required.") }]} />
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
          { t: "}] }  // 10000 = $0.01", c: K.dim },
        ]}
      />
      <Code at={wAt("l5", "retries,") - 4} until={end(l5)} label="CLIENT → SERVER · RETRY" color={K.ok} lines={[{ t: "GET /api/weather HTTP/1.1" }, { t: "X-PAYMENT: eyJ4NDAyVmVyc2lv…", hi: wAt("l5", "X-PAYMENT") }, { t: "  ↳ signed USDC transfer", c: K.dim }]} />
      <Code at={wAt("l6", "verifies") - 4} until={end(l6)} label="SERVER → FACILITATOR" color={K.ok} lines={[{ t: "POST /verify → isValid: true", hi: wAt("l6", "verifies") + 6 }, { t: "POST /settle → tx 5Hq3…9ZkW", hi: wAt("l6", "settles") + 6 }]} />
      <Code at={wAt("l8", "200,") - 2} until={end(l8)} label="SERVER → CLIENT" color={K.ok} lines={[{ t: "HTTP/1.1 200 OK", c: K.ok }, { t: "{ \"city\": \"Lisbon\", \"temp\": 21 }", hi: wAt("l8", "data,") }, { t: "X-PAYMENT-RESPONSE: tx 5Hq3…", hi: wAt("l8", "hash.") }]} />
    </>
  );
};

/** On Solana: three live numbers, counted as they are said. */
const Stats: React.FC = () => {
  const f = useCurrentFrame();
  const l7 = L("l7");
  if (f < l7.at - 2 || f > end(l7) + 10) return null;
  const ms = Math.round(400 * eOut(prog(f, wAt("l7", "four"), wAt("l7", "milliseconds,") + 4)));
  const items: [number, string, string, string][] = [
    [wAt("l7", "block."), "1", "BLOCK", K.sol2],
    [wAt("l7", "four") - 2, `~${ms}`, "MILLISECONDS", K.ok],
    [wAt("l7", "fraction") - 2, "<$0.001", "IN FEES", K.req],
  ];
  const out = eInOut(prog(f, end(l7), end(l7) + 10));
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: 1190, display: "flex", flexDirection: "column", gap: 18, opacity: 1 - out }}>
      {items.map(([at, big, small, col], k) => {
        const t = pop(f, at, 14);
        return (
          <div key={k} style={{ display: "flex", alignItems: "baseline", gap: 24, background: "rgba(30,26,23,.95)", border: `4px solid ${col}`, padding: "14px 26px", transform: `translateX(${(1 - t) * -400}px)`, opacity: t > 0 ? 1 : 0 }}>
            <span style={{ fontFamily: pixel, fontWeight: 700, fontSize: 76, color: col, minWidth: 330 }}>{big}</span>
            <span style={{ fontFamily: pixel, fontSize: 34, color: K.text }}>{small}</span>
          </div>
        );
      })}
    </div>
  );
};

const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const l9 = L("l9");
  if (f < l9.at - 4) return null;
  const items: [string, string][] = [["accounts.", "NO ACCOUNTS"], ["keys.", "NO API KEYS"], ["wallet.", "HTTP + WALLET"]];
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: 1210, display: "flex", flexDirection: "column", gap: 20, alignItems: "center" }}>
      {items.map(([w, label], k) => {
        const t = pop(f, wAt("l9", w) - 2, 14);
        return (
          <div key={k} style={{ transform: `scale(${t}) rotate(${(1 - t) * (k % 2 ? 6 : -6)}deg)`, fontFamily: pixel, fontWeight: 700, fontSize: 58, color: k === 2 ? K.bg : K.text, background: k === 2 ? K.ok : "rgba(30,26,23,.95)", border: `4px solid ${k === 2 ? K.ok : K.line}`, padding: "8px 30px" }}>
            {label}
          </div>
        );
      })}
    </div>
  );
};

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const cur = LINES.find((l) => f >= l.at - 2 && f < l.at + l.frames + 6);
  if (!cur) return null;
  const chunks: Word[][] = [];
  let c: Word[] = [];
  cur.words.forEach((w) => {
    c.push(w);
    if (c.length >= 4 || /[.,:?]$/.test(w.w)) {
      chunks.push(c);
      c = [];
    }
  });
  if (c.length) chunks.push(c);
  const chunk = [...chunks].reverse().find((ch) => f >= ch[0].at - 2) ?? chunks[0];
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: 1690, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0 16px" }}>
      {chunk.map((w, k) => {
        const t = pop(f, w.at - 1, 8);
        const on = f >= w.at;
        return (
          <span key={k} style={{ display: "inline-block", fontFamily: display, fontWeight: 700, fontSize: 64, lineHeight: 1.12, color: on ? K.text : "rgba(246,239,224,.3)", transform: `translateY(${(1 - t) * 14}px) scale(${0.9 + 0.1 * t})`, textShadow: "0 4px 0 #000" }}>
            {w.w}
          </span>
        );
      })}
    </div>
  );
};

/** Coloured pixel frame that flashes on the big state changes. */
const Flash: React.FC = () => {
  const f = useCurrentFrame();
  const hits: [number, string][] = [[wAt("l1", "account,"), K.due], [wAt("l1", "credit"), K.due], [wAt("l1", "key."), K.due], [wAt("l2", "replaces"), K.ok], [wAt("l4", "402,"), K.due], [wAt("l6", "verifies") + 6, K.ok], [wAt("l8", "200,"), K.ok]];
  const hit = hits.find(([at]) => f >= at && f < at + 10);
  if (!hit) return null;
  const a = 1 - (f - hit[0]) / 10;
  return <AbsoluteFill style={{ boxShadow: `inset 0 0 0 ${Math.round(28 * a)}px ${hit[1]}`, opacity: a }} />;
};

/** A quick shake on the hits, applied to the whole frame. */
const shakeAt = (f: number): string => {
  const hits = [wAt("l2", "replaces"), wAt("l4", "402,"), wAt("l8", "200,")];
  const h = hits.find((at) => f >= at && f < at + 8);
  if (h === undefined) return "none";
  const a = (1 - (f - h) / 8) * 12;
  return `translate(${Math.sin(f * 3.1) * a}px, ${Math.cos(f * 2.3) * a}px)`;
};

export const X402Alive: React.FC = () => {
  const f = useCurrentFrame();
  const speaking = (fr: number) => LINES.some((l) => fr >= l.at - 4 && fr <= l.at + l.frames + 4);
  const fx = (at: number, name: string, v = 0.35) => (
    <Sequence key={`${name}${at}`} from={Math.max(0, Math.round(at))} durationInFrames={40} layout="none">
      <Audio src={staticFile(`x402v/${name}.mp3`)} volume={v} />
    </Sequence>
  );
  return (
    <AbsoluteFill style={{ background: K.bg }}>
      <AbsoluteFill style={{ transform: shakeAt(f) }}>
        <World />
      </AbsoluteFill>
      <Header />
      <Codes />
      <Stats />
      <Outro />
      <Captions />
      <Flash />
      {LINES.map((l) => (
        <Sequence key={l.id} from={l.at} durationInFrames={l.frames + 12} layout="none">
          <Audio src={staticFile(`x402v/${l.id}.mp3`)} />
        </Sequence>
      ))}
      <Audio src={staticFile("x402v/music.mp3")} loop volume={(fr) => (speaking(fr) ? 0.1 : 0.22) * Math.min(1, fr / 12) * fade(fr, TOTAL - 40, TOTAL)} />
      {fx(wAt("l1", "account,"), "deny", 0.25)}
      {fx(wAt("l1", "credit"), "deny", 0.25)}
      {fx(wAt("l1", "key."), "deny", 0.25)}
      {fx(wAt("l2", "replaces"), "coin", 0.35)}
      {fx(wAt("l3", "calls"), "blip", 0.3)}
      {fx(wAt("l4", "402,"), "deny", 0.3)}
      {fx(wAt("l5", "signs"), "coin", 0.35)}
      {fx(wAt("l5", "retries,"), "blip", 0.3)}
      {fx(wAt("l6", "verifies") + 6, "blip", 0.3)}
      {fx(L("l7").at + 22, "coin", 0.3)}
      {fx(wAt("l8", "200,"), "coin", 0.4)}
      {fx(L("l9").at + 30, "coin", 0.35)}
    </AbsoluteFill>
  );
};
