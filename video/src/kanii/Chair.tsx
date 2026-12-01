import type React from "react";
import { useMemo } from "react";
import * as THREE from "three";

export const K = {
  orange: "#e2581f",
  orangeDark: "#c24313",
  wood: "#ecc995",
  woodDark: "#d9ae75",
  ink: "#4a2414",
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The side frame: one flat orange board, Y-shaped, with the arch and the back post (z forward, y up). */
function sideShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-2.6, 0);
  s.lineTo(-2.15, 0);
  s.quadraticCurveTo(-1.85, 1.25, -1.0, 1.95);
  s.quadraticCurveTo(0.0, 2.5, 1.0, 1.95);
  s.quadraticCurveTo(1.55, 1.05, 1.95, 0);
  s.lineTo(2.45, 0);
  s.quadraticCurveTo(2.05, 1.4, 1.8, 2.45);
  s.lineTo(1.8, 2.75);
  s.lineTo(-1.7, 2.75);
  s.lineTo(-2.45, 5.9);
  s.lineTo(-2.85, 5.9);
  s.lineTo(-2.4, 3.0);
  s.quadraticCurveTo(-2.7, 1.5, -2.6, 0);
  return s;
}

function useNameTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const g = c.getContext("2d")!;
    g.font = "800 92px Nunito, 'Arial Rounded MT Bold', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "rgba(90,30,10,0.85)";
    g.fillText("Kanii", 256, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

const SideFrame: React.FC<{ side: 1 | -1 }> = ({ side }) => {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(sideShape(), { depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 24 });
    g.translate(0, 0, -0.1);
    return g;
  }, []);
  const tex = useNameTexture();
  return (
    // extrusion runs along local z; the board's plane is (x → world z, y → world y), so turn it a quarter
    <group rotation={[0, -Math.PI / 2, 0]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color={K.orange} roughness={0.5} />
      </mesh>
      <mesh position={[0.2, 2.42, -side * 0.16]} rotation={[0, side === -1 ? 0 : Math.PI, 0]}>
        <planeGeometry args={[1.5, 0.375]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
    </group>
  );
};

/** The kerf-bent plywood: a seat that curves up into the backrest, cut into thin slats where it bends. */
const Seat: React.FC = () => {
  const slats = useMemo(() => {
    // path in (z, y), from the front edge of the seat to the top of the back
    const curve = new THREE.SplineCurve([
      new THREE.Vector2(2.05, 2.92), new THREE.Vector2(1.0, 2.92), new THREE.Vector2(-0.6, 2.92), new THREE.Vector2(-1.2, 2.96),
      new THREE.Vector2(-1.5, 3.2), new THREE.Vector2(-1.65, 3.75), new THREE.Vector2(-1.82, 4.6), new THREE.Vector2(-2.0, 5.5), new THREE.Vector2(-2.12, 6.25),
    ]);
    const len = curve.getLength();
    const out: { z: number; y: number; ang: number; l: number }[] = [];
    const step = 0.17;
    const n = Math.floor(len / step);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      const kerf = u > 0.3; // the front part is solid
      out.push({ z: p.x, y: p.y, ang: Math.atan2(-t.y, t.x), l: (len / n) * (kerf ? 0.82 : 1.02) });
    }
    return out;
  }, []);
  return (
    <group>
      {slats.map((s, i) => (
        <mesh key={i} position={[0, s.y, s.z]} rotation={[s.ang, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.88, 0.16, s.l]} />
          <meshStandardMaterial color={i % 2 ? K.wood : "#f0d2a2"} roughness={0.75} />
        </mesh>
      ))}
    </group>
  );
};

const Peg: React.FC = () => {
  const geo = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.55, -0.1);
    sh.lineTo(0.55, -0.16);
    sh.lineTo(0.55, 0.16);
    sh.lineTo(-0.55, 0.1);
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
  }, []);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color={K.orangeDark} roughness={0.45} />
    </mesh>
  );
};

/** Per-part transform from how far each part has come together (0 = exploded, 1 = in place). */
export interface Parts {
  left: number;
  right: number;
  seat: number;
  pegL: number;
  pegR: number;
  /** each part's own entrance (0 = off screen, 1 = floating where it explodes) */
  enter: [number, number, number, number, number];
  bob: number;
}

export const Chair: React.FC<{ parts: Parts }> = ({ parts }) => {
  const bob = (k: number, amp: number) => Math.sin(parts.bob / 24 + k * 1.7) * amp;
  const mix = (ex: [number, number, number], p: number, k: number, enter: number, off: [number, number, number]) => {
    const e = 1 - enter;
    const float = 1 - p;
    return [
      lerp(ex[0], 0, p) + off[0] * e,
      lerp(ex[1], 0, p) + bob(k, 0.18) * float + off[1] * e,
      lerp(ex[2], 0, p) + off[2] * e,
    ] as [number, number, number];
  };
  const sc = (enter: number) => Math.max(0.0001, enter);
  const L = mix([-5.2, 0.9, 0.6], parts.left, 0, parts.enter[0], [-6, 5, 0]);
  const R = mix([5.2, 0.7, -0.6], parts.right, 1, parts.enter[1], [6, 5, 0]);
  const S = mix([0, 3.1, 0], parts.seat, 2, parts.enter[2], [0, 9, 0]);
  const PL = mix([-4.0, 3.6, 1.2], parts.pegL, 3, parts.enter[3], [-4, 6, 3]);
  const PR = mix([4.0, 3.2, 1.2], parts.pegR, 4, parts.enter[4], [4, 6, 3]);
  return (
    <group>
      <group position={[L[0] - 1.55, L[1], L[2]]} rotation={[0, (1 - parts.left) * 0.5, 0]} scale={sc(parts.enter[0])}>
        <SideFrame side={-1} />
      </group>
      <group position={[R[0] + 1.55, R[1], R[2]]} rotation={[0, -(1 - parts.right) * 0.5, 0]} scale={sc(parts.enter[1])}>
        <SideFrame side={1} />
      </group>
      <group position={S} rotation={[(1 - parts.seat) * 0.25, 0, 0]} scale={sc(parts.enter[2])}>
        <Seat />
      </group>
      <group position={[PL[0] - 1.72, PL[1] + 2.9, PL[2] - 0.1]} rotation={[0, 0, 0]} scale={sc(parts.enter[3])}>
        <Peg />
      </group>
      <group position={[PR[0] + 1.72, PR[1] + 2.9, PR[2] - 0.1]} rotation={[0, 0, 0]} scale={sc(parts.enter[4])}>
        <Peg />
      </group>
    </group>
  );
};
