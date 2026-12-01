import type React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { arc, back, eInOut, eOut, keys3, lerp, prog } from "../lib/anim";
import { C, display, mono } from "../theme";
import { Critter } from "../three/Critter";
import { Box, Cloud, Coin, Confetti, Label, Parcel, Stall, Tree } from "../three/Props";
import { Stage } from "../three/Stage";
import { hard, Sfx as RemoteSfx } from "../ui/Ui";
import { LINES, line, SCENE, TOTAL, wordAt } from "./timing";

export { TOTAL as X402EN_TOTAL };

// lime means "paid / ok"; orange means "payment required"
const PAID = C.lime;
const DUE = C.orange;

const pop = (f: number, at: number, dur = 14) => back(prog(f, at, at + dur));
const fade = (f: number, a: number, b: number) => 1 - prog(f, a, b);
const s0 = (v: number) => Math.max(0.0001, v);

/** remotion.media has no pop: that one comes from the local kit. */
const Sfx: React.FC<{ at: number; name: string; volume?: number }> = ({ at, name, volume = 0.22 }) =>
  name === "pop" ? (
    <Sequence from={Math.max(0, Math.round(at))} durationInFrames={40} layout="none">
      <Audio src={staticFile("kanii/pop.mp3")} volume={volume} />
    </Sequence>
  ) : (
    <RemoteSfx at={at} name={name} volume={volume} />
  );

const Tag: React.FC<{ bg?: string; fg?: string; size?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ bg = C.ink, fg = C.paper, size = 30, children, style }) => (
  <span style={{ fontFamily: mono, fontWeight: 800, fontSize: size, background: bg, color: fg, border: `4px solid ${C.ink}`, padding: "6px 16px", whiteSpace: "nowrap", display: "inline-block", ...style }}>{children}</span>
);

const Scenery: React.FC = () => (
  <>
    <Cloud position={[-12, 9.5, -22]} scale={2.2} />
    <Cloud position={[11, 10.5, -24]} scale={2.6} />
    <Tree position={[-9, 0, -7]} scale={1.3} />
    <Tree position={[9.5, 0, -8]} scale={1.1} color="#6dbb5c" />
    <Tree position={[-11, 0, -2]} scale={0.9} />
  </>
);

/** The x402 wordmark: a lime block behind the x. */
const Word402: React.FC<{ size: number; x: number; xScale?: number }> = ({ size, x, xScale = 1 }) => (
  <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start", transform: `translateX(${x}px)` }}>
    <div style={{ position: "relative", marginRight: size * 0.03, transform: `scale(${xScale})`, opacity: xScale > 0.01 ? 1 : 0, width: xScale > 0.01 ? "auto" : 0 }}>
      <div style={{ position: "absolute", left: -size * 0.04, right: -size * 0.04, top: size * 0.3, bottom: size * 0.16, background: PAID, border: `5px solid ${C.ink}` }} />
      <span style={{ position: "relative", fontFamily: display, fontWeight: 700, fontSize: size, lineHeight: 1, color: C.ink }}>x</span>
    </div>
    <span style={{ fontFamily: display, fontWeight: 700, fontSize: size, lineHeight: 1, color: C.ink, letterSpacing: -size * 0.03, textShadow: `${size * 0.02}px ${size * 0.02}px 0 ${C.paper}` }}>402</span>
  </div>
);

// ---------------------------------------------------------------- scenes

/** 1997's forgotten status code, on a stall nobody could pay. */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const at402 = wordAt("a", "402");
  const nobody = wordAt("a", "nobody");
  const xAt = wordAt("b", "x402");
  const inside = wordAt("b", "inside");
  const cam = keys3(f, [[0, [0, 3.2, 10.5]], [at402, [0, 3.6, 12]], [xAt, [0, 3.6, 12]], [SCENE.flow, [-1.5, 3.4, 9.5]]]);
  const big = pop(f, 2, 18);
  return (
    <AbsoluteFill>
      <Stage cam={cam} target={[0, 3.3, -2]}>
        <Scenery />
        <Stall position={[0, 0, -3]} color={DUE} label="API" />
        {/* the sign that has hung there since 1997, with a little cobweb of dust: grey until it is used */}
        <Label text={f >= inside ? "402 → $0.01" : "402"} w={1.9} h={0.7} position={[0, 4.35 + arc(f, inside, 10, 0.3), -2.8]} bg={f >= inside ? PAID : f >= at402 ? DUE : "#d8d1c2"} font={0.55} scale={s0(pop(f, at402 - 2, 12) * 0.6 + 0.4)} />
        <Critter position={[-2.2, 0, 0.6]} yaw={0.5} eyes={f >= nobody && f < xAt ? "sad" : f >= xAt ? "happy" : "open"} look={[0.5, 0.6]} hop={arc(f, xAt, 14, 0.8)} armR={f >= inside ? 1 : 0} />
      </Stage>
      <div style={{ position: "absolute", left: 0, right: 0, top: 70, transform: `scale(${big})`, opacity: big > 0 ? 1 : 0 }}>
        <Word402 size={230} x={eInOut(prog(f, xAt - 2, xAt + 12)) * 70} xScale={pop(f, xAt - 2, 16)} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, display: "flex", justifyContent: "center", gap: 20 }}>
        <div style={{ transform: `scale(${pop(f, wordAt("a", "1997."))})` }}><Tag size={30}>HTTP · 1997</Tag></div>
        <div style={{ transform: `scale(${pop(f, wordAt("a", "Payment"))})`, opacity: fade(f, xAt - 4, xAt + 4) }}><Tag size={30} bg={DUE} fg={C.ink}>Payment Required</Tag></div>
        <div style={{ transform: `scale(${pop(f, inside)})`, position: "absolute" }}><Tag size={30} bg={PAID} fg={C.ink}>payment inside the request</Tag></div>
      </div>
      <Sfx at={at402} name="switch" volume={0.25} />
      <Sfx at={xAt} name="pop" volume={0.3} />
      <Sfx at={inside} name="ding" volume={0.2} />
    </AbsoluteFill>
  );
};

/** ask → 402 → pay → 200, between the critter and an API stall. */
const Flow: React.FC = () => {
  const f = useCurrentFrame();
  const ask = wordAt("c", "asks");
  const a402 = wordAt("d", "402,");
  const price = wordAt("d", "price,");
  const token = wordAt("d", "token,");
  const where = wordAt("d", "where");
  const signs = wordAt("e", "signs");
  const again = wordAt("e", "again.");
  const checked = wordAt("f", "checked,");
  const settled = wordAt("f", "settled");
  const ok = wordAt("f", "200.");
  const AG: [number, number, number] = [-4.2, 0, 0.5];
  const ST: [number, number, number] = [4.2, 0, -1.5];
  const cam = keys3(f, [
    [SCENE.flow, [-1.5, 3.6, 10]],
    [SCENE.flow + 30, [0, 5.2, 14]],
    [a402 - 4, [0, 5.2, 14]],
    [a402 + 20, [2.4, 4.4, 10.5]],
    [signs - 10, [2.4, 4.4, 10.5]],
    [signs + 14, [-1, 4.6, 12]],
    [ok - 6, [0, 5, 13]],
    [ok + 30, [0, 4.6, 12.5]],
  ]);
  const target = keys3(f, [[SCENE.flow, [0, 1.8, -1]], [a402 + 20, [2.6, 2.4, -1.4]], [signs + 14, [0, 1.9, -0.6]], [ok + 30, [0, 2.2, -0.6]]]);
  const fly = (at: number, from: [number, number, number], to: [number, number, number], h: number, dur = 22) => {
    const t = eInOut(prog(f, at, at + dur));
    return [lerp(from[0], to[0], t), lerp(from[1], to[1], t) + Math.sin(t * Math.PI) * h, lerp(from[2], to[2], t)] as [number, number, number];
  };
  const reqOut = f >= ask && f < ask + 24;
  const reqAgain = f >= again && f < again + 24;
  const coinT = prog(f, signs, signs + 20);
  const parcelT = prog(f, ok + 2, ok + 30);
  const stHop = arc(f, a402 - 2, 10, 0.35) + arc(f, checked, 10, 0.35) + arc(f, ok, 10, 0.4);
  const sign = f >= ok ? "200 OK" : "402";
  const signColor = f >= ok ? PAID : DUE;
  const WIRE: [number, string, string][] = [
    [ask, "→ GET /image", C.paper],
    [a402, "← 402 Payment Required", DUE],
    [again, "→ X-PAYMENT: signed USDC", C.cyan],
    [ok, "← 200 OK  image.png", PAID],
  ];
  return (
    <AbsoluteFill>
      <Stage cam={cam} target={target}>
        <Scenery />
        <Stall position={[ST[0], stHop, ST[2]]} rotation={[0, -0.35, 0]} color={C.cyan} label="🖼 IMAGES API" />
        {f >= a402 - 2 ? <Label text={sign} w={1.7} h={0.62} position={[ST[0] - 0.3, 4.45 + stHop, ST[2] + 0.6]} rotation={[0, -0.35, 0]} bg={signColor} font={0.55} scale={s0(pop(f, f >= ok ? ok : a402 - 2, 12))} /> : null}
        {/* the 402 carries its terms */}
        {[[price, "$0.01"], [token, "USDC"], [where, "pay to 7xKp…3fQ"]].map(([at, text], k) => (
          <Label key={k} text={text as string} w={2.3} h={0.42} position={[ST[0] - 3.2, 3.6 - k * 0.55, ST[2] + 1.2]} rotation={[0, 0.15, 0]} bg="#fffaf0" font={0.55} scale={s0(pop(f, at as number, 12) * fade(f, signs + 6, signs + 14))} />
        ))}
        {/* the chain that settles it */}
        {[0, 1, 2].map((k) => (
          <Box key={k} size={[0.6, 0.6, 0.6]} position={[ST[0] + 2.2, 0.3 + k * 0.62, ST[2] + 1.6]} color={k === 2 ? C.mint : C.purple} scale={s0(pop(f, settled + k * 4, 12))} />
        ))}
        {reqOut || reqAgain ? (
          <group position={fly(reqOut ? ask : again, [AG[0] + 0.8, 1.9, AG[2]], [ST[0] - 0.6, 2.2, ST[2] + 0.6], 2.2)} rotation={[0, f * 0.2, 0.2]}>
            <Label text={reqOut ? "GET /image" : "GET /image\n+ X-PAYMENT"} w={1.6} h={reqOut ? 0.5 : 0.8} bg="#fffaf0" font={0.38} />
          </group>
        ) : null}
        {f >= signs && f < signs + 22 ? <Coin position={fly(signs, [AG[0] + 0.8, 1.8, AG[2]], [ST[0] - 0.6, 1.4, ST[2] + 0.6], 3, 20)} spin={f * 0.5} rotation={[0, f * 0.4, 0]} scale={1.6 - coinT * 0.2} /> : null}
        {f >= ok + 2 && f < ok + 32 ? <Parcel position={fly(ok + 2, [ST[0] - 0.6, 1.5, ST[2] + 0.6], [AG[0] + 0.9, 0.7, AG[2] + 0.4], 3.2, 28)} rotation={[parcelT * 4, parcelT * 6, 0]} scale={1.1} /> : null}
        <Critter
          position={AG}
          yaw={0.7}
          eyes={f >= ok + 26 ? "happy" : f >= a402 && f < signs ? "wide" : "open"}
          look={[0.5, 0.3]}
          armR={arc(f, ask - 6, 16, 1) + arc(f, signs - 8, 16, 1) + arc(f, again - 6, 16, 1)}
          armL={f >= ok + 26 ? 1 : 0}
          hop={f >= ok + 26 ? Math.abs(Math.sin((f - ok) * 0.22)) * 0.5 : 0}
        />
        <Confetti t={f / 30} amount={prog(f, ok + 26, ok + 36)} position={[AG[0], 0, AG[2]]} />
      </Stage>
      {/* the wire, line by line */}
      <div style={{ position: "absolute", left: 96, top: 80, width: 700, background: C.ink, boxShadow: `12px 12px 0 ${PAID}`, padding: "22px 30px", fontFamily: mono, fontWeight: 800, fontSize: 34, lineHeight: 1.55, transform: `scale(${pop(f, ask - 6)})`, transformOrigin: "left top" }}>
        {WIRE.map(([at, text, color]) => (
          <div key={text} style={{ color, opacity: f >= at ? 1 : 0.14 }}>{text}</div>
        ))}
      </div>
      <Sfx at={ask} name="whip" volume={0.18} />
      <Sfx at={a402} name="switch" volume={0.28} />
      <Sfx at={signs + 18} name="ding" volume={0.2} />
      <Sfx at={again} name="whip" volume={0.18} />
      <Sfx at={checked} name="mouse-click" volume={0.3} />
      <Sfx at={ok} name="ding" volume={0.3} />
    </AbsoluteFill>
  );
};

/** What it takes away: three stalls fold up as they are named. */
const Perks: React.FC = () => {
  const f = useCurrentFrame();
  const words: [string, string, string][] = [["sign-up.", "SIGN-UP", C.gold], ["key.", "API KEY", C.purple], ["monthly", "MONTHLY PLAN", C.orange]];
  const cents = wordAt("h", "cents");
  const seconds = wordAt("h", "seconds.");
  const agents = wordAt("h", "agents.");
  const cam = keys3(f, [[SCENE.perks, [0, 5, 14]], [cents - 6, [0, 5, 14]], [cents + 24, [0, 3.2, 9]]]);
  return (
    <AbsoluteFill>
      <Stage cam={cam} target={[0, 1.9, -2]}>
        <Scenery />
        {words.map(([w, label, color], k) => {
          const at = wordAt("g", w);
          const fold = eInOut(prog(f, cents - 14 + k * 2, cents - 2 + k * 2));
          if (fold >= 1) return null;
          return <Stall key={k} position={[(k - 1) * 4.2, arc(f, at - 2, 10, 0.5) - fold * 1.2, -3]} color={color} label={label} scale={s0(pop(f, SCENE.perks + k * 5, 14) * (1 - fold))} dim={prog(f, at, at + 6) * 0.6} />;
        })}
        {f >= cents - 6 ? (
          <>
            <Critter position={[0, 0, -1]} eyes={f >= agents ? "happy" : "open"} hop={arc(f, agents, 14, 0.8)} armL={f >= agents ? 1 : 0} armR={f >= agents ? 1 : 0} scale={pop(f, cents - 6, 14)} />
            {[0, 1, 2, 3, 4].map((k) => {
              const t = prog(f, cents + k * 4, cents + k * 4 + 18);
              return <Coin key={k} position={[-2.4 + k * 1.2, 4 - eOut(t) * 1.4 + Math.sin(f * 0.1 + k) * 0.08, 0]} spin={f * 0.3 + k} rotation={[0, f * 0.1 + k, 0]} scale={s0(pop(f, cents + k * 4, 12) * 1.3)} />;
            })}
          </>
        ) : null}
      </Stage>
      <div style={{ position: "absolute", left: 0, right: 0, top: 80, display: "flex", justifyContent: "center", gap: 18 }}>
        {words.map(([w, label], k) => {
          const at = wordAt("g", w);
          const strike = eOut(prog(f, at + 4, at + 14));
          return (
            <div key={k} style={{ position: "relative", transform: `scale(${pop(f, at - 2)})`, opacity: fade(f, cents - 10, cents - 2) }}>
              <Tag size={40} bg="#fffaf0" fg={C.ink} style={{ boxShadow: hard(6) }}>{`no ${label.toLowerCase()}`}</Tag>
              <div style={{ position: "absolute", left: -6, top: "48%", height: 8, width: `${strike * 104}%`, background: C.red }} />
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 80, display: "flex", justifyContent: "center", gap: 40 }}>
        <div style={{ transform: `scale(${pop(f, cents)})` }}>
          <div style={{ background: PAID, border: `5px solid ${C.ink}`, boxShadow: hard(10), padding: "14px 34px", textAlign: "center" }}>
            <div style={{ fontFamily: display, fontWeight: 700, fontSize: 96, color: C.ink, lineHeight: 1 }}>$0.01</div>
            <div style={{ fontFamily: mono, fontWeight: 800, fontSize: 28, color: C.ink }}>per call</div>
          </div>
        </div>
        <div style={{ transform: `scale(${pop(f, seconds)})` }}>
          <div style={{ background: "#fffaf0", border: `5px solid ${C.ink}`, boxShadow: hard(10), padding: "14px 34px", textAlign: "center" }}>
            <div style={{ fontFamily: display, fontWeight: 700, fontSize: 96, color: C.ink, lineHeight: 1 }}>~2 s</div>
            <div style={{ fontFamily: mono, fontWeight: 800, fontSize: 28, color: C.ink }}>to settle</div>
          </div>
        </div>
      </div>
      {words.map(([w], k) => <Sfx key={k} at={wordAt("g", w) + 8} name="switch" volume={0.2} />)}
      <Sfx at={cents} name="pop" volume={0.25} />
      <Sfx at={seconds} name="pop" volume={0.25} />
    </AbsoluteFill>
  );
};

/** On Rialto the buyer's own wallet pays the seller and Rialto's fee, directly. */
const Rialto: React.FC = () => {
  const f = useCurrentFrame();
  const name = wordAt("i", "Rialto,");
  const wallet = wordAt("i", "wallet");
  const seller = wordAt("i", "seller");
  const direct = wordAt("i", "directly.");
  const cam = keys3(f, [[SCENE.rialto, [0, 5.4, 15]], [direct + 30, [0, 4.6, 12.5]]]);
  const fly = (at: number, to: [number, number, number], dur: number) => {
    const t = eInOut(prog(f, at, at + dur));
    return [lerp(-3.4, to[0], t), lerp(1.8, to[1], t) + Math.sin(t * Math.PI) * 3, lerp(0.2, to[2], t)] as [number, number, number];
  };
  return (
    <AbsoluteFill>
      <Stage cam={cam} target={[0, 2, -2]}>
        <Scenery />
        <Stall position={[4, arc(f, direct + 16, 10, 0.4), -2.5]} rotation={[0, -0.3, 0]} color={C.mint} label="SELLER" scale={s0(pop(f, seller - 2, 14))} />
        <Stall position={[0.6, arc(f, direct + 24, 10, 0.3), -6]} color={PAID} label="RIALTO FEE" scale={s0(pop(f, seller + 4, 14) * 0.7)} />
        <Critter position={[-4, 0, 0.2]} yaw={0.6} eyes={f >= direct + 20 ? "happy" : "open"} look={[0.5, 0.3]} armR={arc(f, direct - 8, 16, 1)} />
        {f >= wallet - 2 ? (
          <group position={[-3.2, 2.6 + Math.sin(f * 0.1) * 0.06, 1]} scale={s0(pop(f, wallet - 2, 12))} rotation={[0, 0.5, 0]}>
            <Box size={[1.1, 0.7, 0.25]} color={C.ink} />
            <Label text="WALLET" w={1} h={0.3} position={[0, 0, 0.14]} bg={C.ink} fg={C.paper} border={false} font={0.6} />
          </group>
        ) : null}
        {f >= direct && f < direct + 22 ? <Coin position={fly(direct, [3.6, 1.6, -1.8], 20)} spin={f * 0.5} rotation={[0, f * 0.4, 0]} scale={1.6} /> : null}
        {f >= direct + 6 && f < direct + 30 ? <Coin position={fly(direct + 6, [0.6, 1.4, -5.4], 22)} spin={f * 0.5} rotation={[0, f * 0.4, 0]} scale={0.9} /> : null}
      </Stage>
      <div style={{ position: "absolute", left: 0, right: 0, top: 70, textAlign: "center", transform: `scale(${pop(f, name - 2)})` }}>
        <span style={{ fontFamily: display, fontWeight: 700, fontSize: 110, color: C.ink, background: PAID, border: `5px solid ${C.ink}`, padding: "0 30px", boxShadow: hard(10) }}>Rialto</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", opacity: prog(f, direct + 22, direct + 30) }}>
        <Tag size={32}>no middleman holds the money</Tag>
      </div>
      <Sfx at={name} name="pop" volume={0.25} />
      <Sfx at={direct + 18} name="ding" volume={0.25} />
    </AbsoluteFill>
  );
};

const End: React.FC = () => {
  const f = useCurrentFrame();
  const L = line("j");
  const built = wordAt("j", "built");
  const cam = keys3(f, [[SCENE.end, [0, 2.8, 9]], [TOTAL, [0, 2.4, 7.4]]]);
  return (
    <AbsoluteFill>
      <Stage cam={cam} target={[0, 1.4, -1]} bg={C.paper}>
        <Scenery />
        <Critter position={[0, 0, 0]} eyes="happy" hop={arc(f, L.at, 14, 0.9) + arc(f, built, 14, 0.5)} armL={1} armR={0.6 + Math.sin(f * 0.3) * 0.4} />
        <Coin position={[-2.4, 1.2 + Math.sin(f * 0.08) * 0.15, 0.5]} spin={f * 0.2} rotation={[0, f * 0.15, 0]} scale={1.3} />
        <Coin position={[2.5, 1.0 + Math.sin(f * 0.08 + 2) * 0.15, 0.4]} spin={f * 0.2} rotation={[0, f * 0.15 + 1, 0]} scale={1.1} />
      </Stage>
      <div style={{ position: "absolute", left: 0, right: 0, top: 90, transform: `scale(${pop(f, L.at - 4, 16)})`, opacity: f >= L.at - 4 ? 1 : 0 }}>
        <Word402 size={250} x={0} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 380, textAlign: "center", opacity: prog(f, built - 6, built + 6), transform: `translateY(${(1 - eOut(prog(f, built - 6, built + 14))) * 20}px)` }}>
        <span style={{ fontFamily: display, fontWeight: 700, fontSize: 64, color: C.ink, background: "#fffaf0", border: `5px solid ${C.ink}`, boxShadow: hard(8), padding: "4px 26px" }}>payments, built into the web</span>
      </div>
      <Sfx at={L.at - 2} name="pop" volume={0.3} />
    </AbsoluteFill>
  );
};

/** Lime then ink panels sweep across; the scene changes while the screen is covered. */
const Wipe: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  if (f < at - 10 || f > at + 14) return null;
  const x1 = (-1 + eInOut(prog(f, at - 10, at)) + eInOut(prog(f, at + 1, at + 13))) * 2100;
  const x2 = (-1 + eInOut(prog(f, at - 8, at + 1)) + eInOut(prog(f, at + 3, at + 14))) * 2100;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, background: PAID, transform: `translateX(${x1}px) skewX(-10deg)` }} />
      <div style={{ position: "absolute", inset: 0, background: C.ink, transform: `translateX(${x2}px) skewX(-10deg)` }} />
    </AbsoluteFill>
  );
};

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const cur = LINES.find((l) => f >= l.at - 2 && f < l.at + l.frames + 8);
  if (!cur || cur.id === "j") return null;
  const o = prog(f, cur.at - 2, cur.at + 6) * fade(f, cur.at + cur.frames + 2, cur.at + cur.frames + 8);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 52, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ maxWidth: 1500, background: "#fffdf7", border: `5px solid ${C.ink}`, boxShadow: hard(8), padding: "12px 28px", fontFamily: display, fontWeight: 700, fontSize: 40, lineHeight: 1.25, textAlign: "center" }}>
        {cur.words.map((w, k) => (
          <span key={k} style={{ color: f >= w.at ? C.ink : "rgba(23,18,15,.3)" }}>{w.text}{k < cur.words.length - 1 ? " " : ""}</span>
        ))}
      </div>
    </div>
  );
};

export const X402En: React.FC = () => {
  const f = useCurrentFrame();
  const scenes: [number, number, React.FC][] = [
    [SCENE.hook, SCENE.flow, Hook],
    [SCENE.flow, SCENE.perks, Flow],
    [SCENE.perks, SCENE.rialto, Perks],
    [SCENE.rialto, SCENE.end, Rialto],
    [SCENE.end, TOTAL, End],
  ];
  const speaking = (fr: number) => LINES.some((l) => fr >= l.at - 4 && fr <= l.at + l.frames + 4);
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      {scenes.map(([a, b, S], k) => (f >= a && f < b ? <S key={k} /> : null))}
      {[SCENE.flow, SCENE.perks, SCENE.rialto, SCENE.end].map((at) => <Wipe key={at} at={at} />)}
      <Captions />
      {LINES.map((l) => (
        <Sequence key={l.id} from={l.at} durationInFrames={l.frames + 15} layout="none">
          <Audio src={staticFile(`x402en/${l.id}.mp3`)} />
        </Sequence>
      ))}
      <Audio src={staticFile("music/getting-it-done.mp3")} loop volume={(fr) => (speaking(fr) ? 0.08 : 0.18) * Math.min(1, fr / 15) * fade(fr, TOTAL - 40, TOTAL)} />
      {[SCENE.flow, SCENE.perks, SCENE.rialto, SCENE.end].map((at) => <Sfx key={`w${at}`} at={at - 8} name="whoosh" volume={0.14} />)}
    </AbsoluteFill>
  );
};
