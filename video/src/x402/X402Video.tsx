import type React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { back, c01, eInOut, eOut, lerp, prog } from "../lib/anim";
import { C, display, mono } from "../theme";
import { hard, Sfx as RemoteSfx } from "../ui/Ui";
import { LINES, line, SCENE, TOTAL, wordAt } from "./timing";

export { TOTAL as X402_TOTAL };

/** remotion.media has no pop or scribble: those two come from the local kit. */
const LOCAL: Record<string, string> = { pop: "kanii/pop.mp3", scribble: "aula/sfx/scribble.mp3" };
const Sfx: React.FC<{ at: number; name: string; volume?: number }> = ({ at, name, volume = 0.25 }) =>
  LOCAL[name] ? (
    <Sequence from={Math.max(0, Math.round(at))} durationInFrames={40} layout="none">
      <Audio src={staticFile(LOCAL[name])} volume={volume} />
    </Sequence>
  ) : (
    <RemoteSfx at={at} name={name} volume={volume} />
  );

// lime means "paid / ok"; orange means "payment required"
const PAID = C.lime;
const DUE = C.orange;

const pop = (f: number, at: number, dur = 14) => back(prog(f, at, at + dur));
const fade = (f: number, a: number, b: number) => 1 - prog(f, a, b);

/** Ink-bordered card with the house hard shadow. */
const Card: React.FC<{ x: number; y: number; w: number; h?: number; bg?: string; shadow?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ x, y, w, h, bg = "#fffaf0", shadow = 10, style, children }) => (
  <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${x}px, ${y}px)`, width: w, height: h, background: bg, border: `5px solid ${C.ink}`, boxShadow: hard(shadow), ...style }}>{children}</div>
);

const Tag: React.FC<{ bg?: string; fg?: string; size?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ bg = C.ink, fg = C.paper, size = 30, children, style }) => (
  <span style={{ fontFamily: mono, fontWeight: 800, fontSize: size, background: bg, color: fg, border: `4px solid ${C.ink}`, padding: "6px 16px", whiteSpace: "nowrap", display: "inline-block", ...style }}>{children}</span>
);

/** The agent: the orange critter of the Rialto films, flattened to 2D. */
const Agent: React.FC<{ x: number; y: number; joy?: number; scale?: number }> = ({ x, y, joy = 0, scale = 1 }) => {
  const f = useCurrentFrame();
  const breathe = Math.sin(f / 9) * 4;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${x - 120}px, ${y - 130 + breathe}px) scale(${scale})`, transformOrigin: "120px 260px" }}>
      <div style={{ width: 240, height: 230, background: C.orange, border: `6px solid ${C.ink}`, borderRadius: 34, boxShadow: hard(10), position: "relative" }}>
        <div style={{ position: "absolute", left: 32, top: 58, width: 164, height: 66, background: C.ink, borderRadius: 18, display: "flex", justifyContent: "space-around", alignItems: "center" }}>
          {[0, 1].map((k) =>
            joy > 0.5 ? (
              <span key={k} style={{ fontFamily: mono, fontWeight: 800, fontSize: 44, color: PAID, lineHeight: 1 }}>{k ? "<" : ">"}</span>
            ) : (
              <div key={k} style={{ width: 22, height: 34 * (f % 90 < 4 ? 0.15 : 1), background: C.paper, borderRadius: 8 }} />
            ),
          )}
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", width: 150, marginLeft: 45 }}>
        {[0, 1].map((k) => <div key={k} style={{ width: 34, height: 30, background: C.ink, borderRadius: "0 0 10px 10px" }} />)}
      </div>
      <div style={{ textAlign: "center", marginTop: 14 }}><Tag size={26}>agente</Tag></div>
    </div>
  );
};

const Server: React.FC<{ x: number; y: number; ok: number; pulse: number }> = ({ x, y, ok, pulse }) => (
  <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${x - 140}px, ${y - 150}px)` }}>
    <div style={{ width: 280, padding: 18, background: "#fffaf0", border: `6px solid ${C.ink}`, boxShadow: hard(10), transform: `scale(${1 + pulse * 0.04})` }}>
      {[0, 1, 2].map((k) => (
        <div key={k} style={{ height: 52, marginBottom: k < 2 ? 12 : 0, background: C.sand, border: `4px solid ${C.ink}`, display: "flex", alignItems: "center", gap: 10, padding: "0 14px" }}>
          <div style={{ width: 16, height: 16, borderRadius: 8, background: ok > 0.5 && k === 0 ? PAID : C.ink }} />
          <div style={{ flex: 1, height: 8, background: C.ink, opacity: 0.25 }} />
        </div>
      ))}
    </div>
    <div style={{ textAlign: "center", marginTop: 18 }}><Tag size={26}>api.imagens</Tag></div>
  </div>
);

/** A rubber stamp that lands with a small shake. */
const Stamp: React.FC<{ at: number; text: string; bg: string; rot?: number; size?: number }> = ({ at, text, bg, rot = -8, size = 54 }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const t = c01((f - at) / 6);
  const s = lerp(1.9, 1, eOut(t));
  return (
    <div style={{ position: "absolute", right: -30, top: -42, transform: `rotate(${rot}deg) scale(${s})`, opacity: t, fontFamily: display, fontWeight: 700, fontSize: size, background: bg, color: C.ink, border: `5px solid ${C.ink}`, padding: "2px 20px", boxShadow: hard(6) }}>{text}</div>
  );
};

// ---------------------------------------------------------------- scenes

/** 402: the status code nobody used. */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const digits = ["4", "0", "2"];
  const xAt = wordAt("b", "x402");
  const xIn = pop(f, xAt - 2, 16);
  const shift = eInOut(prog(f, xAt - 2, xAt + 12)) * 120;
  const reqAt = wordAt("b", "requisição");
  const leave = eInOut(prog(f, SCENE.flow - 14, SCENE.flow));
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 230, display: "flex", justifyContent: "center", transform: `translate(${shift}px, ${-leave * 120}px) scale(${1 - leave * 0.2})` }}>
        <div style={{ position: "relative" }}>
          <div style={{ position: "absolute", right: "100%", top: 0, marginRight: 14, transform: `scale(${xIn})`, opacity: xIn > 0 ? 1 : 0 }}>
            <div style={{ position: "absolute", left: -14, right: -14, top: 120, bottom: 70, background: PAID, border: `5px solid ${C.ink}` }} />
            <span style={{ position: "relative", fontFamily: display, fontWeight: 700, fontSize: 400, lineHeight: 1, color: C.ink }}>x</span>
          </div>
          {digits.map((d, k) => {
            const t = pop(f, 2 + k * 5, 14);
            return <span key={k} style={{ display: "inline-block", fontFamily: display, fontWeight: 700, fontSize: 400, lineHeight: 1, color: C.ink, transform: `translateY(${(1 - t) * 80}px) scale(${0.6 + 0.4 * t})`, opacity: t > 0 ? 1 : 0 }}>{d}</span>;
          })}
        </div>
      </div>
      {/* the spec's own words */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 690, display: "flex", justifyContent: "center", gap: 24, opacity: fade(f, xAt - 6, xAt + 4) }}>
        <div style={{ transform: `scale(${pop(f, wordAt("a", "1997"))})` }}><Tag size={34}>HTTP · 1997</Tag></div>
        <div style={{ transform: `scale(${pop(f, wordAt("a", "Pagamento"))})` }}><Tag size={34} bg={DUE} fg={C.ink}>402 Payment Required</Tag></div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 790, textAlign: "center", fontFamily: mono, fontWeight: 500, fontSize: 30, color: C.ink, opacity: prog(f, wordAt("a", "esquecido"), wordAt("a", "esquecido") + 10) * fade(f, xAt - 6, xAt + 4) }}>
        “reserved for future use”
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 700, textAlign: "center", fontFamily: display, fontWeight: 700, fontSize: 70, color: C.ink, opacity: prog(f, reqAt - 4, reqAt + 8) }}>
        cobrar <span style={{ background: PAID, padding: "0 12px", border: `4px solid ${C.ink}` }}>dentro do pedido</span>
      </div>
    </AbsoluteFill>
  );
};

/** The request ticket travels: ask → 402 → pay → 200. */
const Flow: React.FC = () => {
  const f = useCurrentFrame();
  const AX = 330, SX = 1590, LANE = 470;
  const ask = wordAt("c", "pede");
  const back402 = wordAt("d", "402");
  const sign = wordAt("e", "assina");
  const retry = wordAt("e", "repete");
  const verified = wordAt("f", "verificado");
  const settled = wordAt("f", "liquidado");
  const ok = wordAt("f", "200");
  // where the ticket is along the lane: 0 at the agent, 1 at the server
  const legs: [number, number, number][] = [[ask, 0, 1], [back402 - 10, 1, 0], [retry, 0, 1], [ok - 12, 1, 0]];
  let pos = 0;
  for (const [at, a, b] of legs) if (f >= at) pos = lerp(a, b, eInOut(prog(f, at, at + 22)));
  const tx = lerp(AX + 150, SX - 470, pos);
  const enter = eOut(prog(f, SCENE.flow, SCENE.flow + 18));
  const rows: [number, string, string][] = [
    [wordAt("d", "preço"), "preço", "$0.01"],
    [wordAt("d", "moeda"), "moeda", "USDC"],
    [wordAt("d", "endereço"), "pagar", "7xKp…3fQ"],
  ];
  const coin = prog(f, sign - 14, sign);
  const flood = prog(f, ok, ok + 8) * fade(f, ok + 26, ok + 40);
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <AbsoluteFill style={{ background: PAID, opacity: flood * 0.85 }} />
      <Agent x={AX} y={LANE + 40} joy={prog(f, ok, ok + 1)} scale={enter} />
      <Server x={SX} y={LANE + 30} ok={prog(f, verified, verified + 1)} pulse={Math.max(0, 1 - Math.abs(f - verified) / 6)} />
      {/* the chain under the server once it settles */}
      {[0, 1, 2].map((k) => {
        const t = pop(f, settled + k * 3, 12);
        return <div key={k} style={{ position: "absolute", left: 0, top: 0, transform: `translate(${SX - 120 + k * 90}px, ${LANE + 290}px) scale(${t})`, width: 70, height: 50, background: k === 2 ? C.mint : C.ink, border: `4px solid ${C.ink}` }} />;
      })}
      <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${SX - 150}px, ${LANE + 360}px)`, opacity: prog(f, settled + 6, settled + 14), fontFamily: mono, fontWeight: 800, fontSize: 26, color: C.ink }}>liquidado na rede</div>
      {/* the ticket */}
      <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${tx}px, ${LANE - 160}px) scale(${enter}) rotate(${Math.sin(pos * Math.PI) * -3}deg)` }}>
        <Card x={0} y={0} w={420} shadow={10}>
          <div style={{ padding: "22px 26px", fontFamily: mono, fontSize: 30, color: C.ink, lineHeight: 1.45 }}>
            <div style={{ fontWeight: 800 }}>GET /imagem</div>
            {rows.map(([at, k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", opacity: prog(f, at - 2, at + 6) * fade(f, ok - 14, ok - 8), height: f < at - 2 || f > ok - 8 ? 0 : 44, overflow: "hidden" }}>
                <span style={{ opacity: 0.6 }}>{k}</span>
                <b>{v}</b>
              </div>
            ))}
            <div style={{ marginTop: 10, opacity: prog(f, retry - 6, retry), height: f < retry - 6 ? 0 : "auto" }}>
              <Tag size={24} bg={C.cyan} fg={C.ink}>X-PAYMENT: assinado</Tag>
            </div>
            {f >= ok ? <div style={{ marginTop: 12, height: 120, background: C.sand, border: `4px solid ${C.ink}`, display: "grid", placeItems: "center", fontWeight: 800 }}>imagem.png</div> : null}
          </div>
          <Stamp at={back402} text="402" bg={DUE} />
          <Stamp at={ok} text="200 OK" bg={PAID} rot={6} />
        </Card>
      </div>
      {/* the coin the agent signs */}
      {f >= sign - 14 && f < retry + 30 ? (
        <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${lerp(AX - 40, tx + 330, eInOut(coin))}px, ${lerp(LANE - 220, LANE - 150, coin) - Math.sin(coin * Math.PI) * 140}px)`, width: 92, height: 92, borderRadius: 46, background: "#2775ca", border: `5px solid ${C.ink}`, display: "grid", placeItems: "center", color: "#fff", fontFamily: display, fontWeight: 700, fontSize: 46, boxShadow: hard(5) }}>$</div>
      ) : null}
      {/* step counter */}
      <div style={{ position: "absolute", left: 96, top: 70, display: "flex", gap: 14 }}>
        {[["pede", ask], ["402", back402], ["paga", sign], ["200", ok]].map(([label, at], k) => {
          const on = f >= (at as number);
          return <Tag key={k} size={26} bg={on ? (k === 1 ? DUE : k === 3 ? PAID : C.ink) : "transparent"} fg={on && k !== 1 && k !== 3 ? C.paper : C.ink} style={{ opacity: on ? 1 : 0.25 }}>{`${k + 1} ${label}`}</Tag>;
        })}
      </div>
      <Sfx at={ask} name="whoosh" volume={0.18} />
      <Sfx at={back402} name="switch" volume={0.3} />
      <Sfx at={sign} name="pop" volume={0.3} />
      <Sfx at={retry} name="whoosh" volume={0.18} />
      <Sfx at={verified} name="mouse-click" volume={0.3} />
      <Sfx at={ok} name="ding" volume={0.3} />
    </AbsoluteFill>
  );
};

/** What it removes, then what it costs. */
const Perks: React.FC = () => {
  const f = useCurrentFrame();
  const items: [string, string][] = [["cadastro", "cadastro"], ["chave", "chave de API"], ["assinatura", "assinatura mensal"]];
  const hAt = line("h").at;
  const clear = eInOut(prog(f, hAt - 10, hAt + 4));
  const cents = wordAt("h", "Centavos");
  const secs = wordAt("h", "segundos");
  const agents = wordAt("h", "agentes");
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 230, display: "flex", flexDirection: "column", alignItems: "center", gap: 34, transform: `translateY(${-clear * 900}px)` }}>
        {items.map(([w, label], k) => {
          const at = wordAt("g", w);
          const t = pop(f, at - 2, 14);
          const strike = eOut(prog(f, at + 10, at + 20));
          return (
            <div key={k} style={{ position: "relative", fontFamily: display, fontWeight: 700, fontSize: 110, color: C.ink, opacity: t > 0 ? 1 : 0, transform: `scale(${0.6 + 0.4 * t})` }}>
              <span style={{ opacity: 1 - strike * 0.55 }}>{label}</span>
              <div style={{ position: "absolute", left: -20, top: "54%", height: 16, width: `calc(${strike * 100}% + 40px)`, background: C.ink, transform: "rotate(-2deg)" }} />
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, display: "flex", justifyContent: "center", gap: 70, opacity: clear }}>
        <div style={{ transform: `scale(${pop(f, cents)})`, textAlign: "center" }}>
          <Card x={0} y={0} w={560} bg={PAID} style={{ position: "relative", padding: "30px 0" }}>
            <div style={{ fontFamily: display, fontWeight: 700, fontSize: 150, color: C.ink, lineHeight: 1 }}>$0,01</div>
            <div style={{ fontFamily: mono, fontWeight: 800, fontSize: 34, color: C.ink, marginTop: 8 }}>por chamada</div>
          </Card>
        </div>
        <div style={{ transform: `scale(${pop(f, secs)})`, textAlign: "center" }}>
          <Card x={0} y={0} w={460} style={{ position: "relative", padding: "30px 0" }}>
            <div style={{ fontFamily: display, fontWeight: 700, fontSize: 150, color: C.ink, lineHeight: 1 }}>~2 s</div>
            <div style={{ fontFamily: mono, fontWeight: 800, fontSize: 34, color: C.ink, marginTop: 8 }}>pra liquidar</div>
          </Card>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", opacity: prog(f, agents - 4, agents + 6) }}>
        <Agent x={960} y={140} joy={1} scale={pop(f, agents - 4)} />
      </div>
      {items.map(([w], k) => <Sfx key={k} at={wordAt("g", w) + 10} name="scribble" volume={0.2} />)}
      <Sfx at={cents} name="pop" volume={0.25} />
      <Sfx at={secs} name="pop" volume={0.25} />
    </AbsoluteFill>
  );
};

/** On Rialto the buyer's wallet pays the seller, and Rialto's fee, directly. */
const Rialto: React.FC = () => {
  const f = useCurrentFrame();
  const L = line("i");
  const name = wordAt("i", "Rialto");
  const wallet = wordAt("i", "carteira");
  const direct = wordAt("i", "direto");
  const seller = wordAt("i", "quem");
  const t = eInOut(prog(f, direct - 4, direct + 22));
  const t2 = eInOut(prog(f, direct + 4, direct + 28));
  const coin = (k: number, tt: number, x0: number, y0: number, x1: number, y1: number, size: number) =>
    f >= direct - 4 ? (
      <div key={k} style={{ position: "absolute", left: 0, top: 0, transform: `translate(${lerp(x0, x1, tt)}px, ${lerp(y0, y1, tt) - Math.sin(tt * Math.PI) * 200}px)`, width: size, height: size, borderRadius: size / 2, background: "#2775ca", border: `5px solid ${C.ink}`, display: "grid", placeItems: "center", color: "#fff", fontFamily: display, fontWeight: 700, fontSize: size / 2, boxShadow: hard(5) }}>$</div>
    ) : null;
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 110, textAlign: "center", transform: `scale(${pop(f, name - 2)})` }}>
        <span style={{ fontFamily: display, fontWeight: 700, fontSize: 120, color: C.ink, background: PAID, border: `5px solid ${C.ink}`, padding: "0 30px", boxShadow: hard(10) }}>Rialto</span>
      </div>
      <div style={{ transform: `scale(${pop(f, wallet - 2)})`, transformOrigin: "420px 560px" }}>
        <Card x={200} y={430} w={440} style={{ padding: 30, textAlign: "center" }}>
          <div style={{ fontFamily: display, fontWeight: 700, fontSize: 60, color: C.ink }}>sua carteira</div>
          <div style={{ fontFamily: mono, fontWeight: 500, fontSize: 28, color: C.ink, opacity: 0.6, marginTop: 6 }}>assina e paga</div>
        </Card>
      </div>
      <div style={{ transform: `scale(${pop(f, seller - 2)})`, transformOrigin: "1500px 560px" }}>
        <Card x={1280} y={430} w={440} style={{ padding: 30, textAlign: "center" }}>
          <div style={{ fontFamily: display, fontWeight: 700, fontSize: 60, color: C.ink }}>quem vende</div>
          <div style={{ fontFamily: mono, fontWeight: 500, fontSize: 28, color: C.ink, opacity: 0.6, marginTop: 6 }}>recebe na hora</div>
        </Card>
      </div>
      {coin(0, t, 600, 470, 1250, 470, 110)}
      {coin(1, t2, 600, 520, 935, 760, 60)}
      <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${835}px, ${840}px)`, opacity: prog(f, direct + 24, direct + 32) }}>
        <Tag size={26}>+ taxa do Rialto</Tag>
      </div>
      <Sfx at={direct + 20} name="ding" volume={0.25} />
      <div style={{ display: "none" }}>{L.at}</div>
    </AbsoluteFill>
  );
};

const End: React.FC = () => {
  const f = useCurrentFrame();
  const L = line("j");
  const big = pop(f, L.at - 4, 16);
  const tail = wordAt("j", "virou");
  const creep = 1 + prog(f, L.at, TOTAL) * 0.04;
  return (
    <AbsoluteFill style={{ background: C.paper, transform: `scale(${creep})` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, display: "flex", justifyContent: "center", transform: `scale(${big})`, opacity: big > 0 ? 1 : 0 }}>
        <div style={{ position: "relative", marginRight: 6 }}>
          <div style={{ position: "absolute", left: -14, right: -14, top: 110, bottom: 60, background: PAID, border: `5px solid ${C.ink}` }} />
          <span style={{ position: "relative", fontFamily: display, fontWeight: 700, fontSize: 340, lineHeight: 1, color: C.ink }}>x</span>
        </div>
        <span style={{ fontFamily: display, fontWeight: 700, fontSize: 340, lineHeight: 1, color: C.ink }}>402</span>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 680, textAlign: "center", fontFamily: display, fontWeight: 700, fontSize: 72, color: C.ink, opacity: prog(f, tail - 4, tail + 8), transform: `translateY(${(1 - eOut(prog(f, tail - 4, tail + 14))) * 24}px)` }}>
        pagar virou parte da internet
      </div>
    </AbsoluteFill>
  );
};

/** Lime then ink panels sweep across; the scene changes while the screen is covered. */
const Wipe: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  if (f < at - 10 || f > at + 14) return null;
  const a = eInOut(prog(f, at - 10, at));
  const b = eInOut(prog(f, at + 1, at + 13));
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, background: PAID, transform: `translateX(${(-1 + a + b) * 2000}px) skewX(-10deg)` }} />
      <div style={{ position: "absolute", inset: 0, background: C.ink, transform: `translateX(${(-1 + eInOut(prog(f, at - 8, at + 1)) + eInOut(prog(f, at + 3, at + 14))) * 2000}px) skewX(-10deg)` }} />
    </AbsoluteFill>
  );
};

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const cur = LINES.find((l) => f >= l.at - 2 && f < l.at + l.frames + 8);
  if (!cur || cur.id === "j") return null;
  const o = prog(f, cur.at - 2, cur.at + 6) * fade(f, cur.at + cur.frames + 2, cur.at + cur.frames + 8);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 48, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ maxWidth: 1500, background: C.ink, padding: "12px 28px", fontFamily: display, fontWeight: 700, fontSize: 38, lineHeight: 1.25, textAlign: "center" }}>
        {cur.words.map((w, k) => (
          <span key={k} style={{ color: f >= w.at ? C.paper : "rgba(246,239,224,.4)" }}>{w.text}{k < cur.words.length - 1 ? " " : ""}</span>
        ))}
      </div>
    </div>
  );
};

export const X402Explainer: React.FC = () => {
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
      {scenes.map(([a, b, S], k) => (
        <Sequence key={k} from={0} durationInFrames={TOTAL} layout="none">
          {f >= a && f < b ? <S /> : null}
        </Sequence>
      ))}
      {[SCENE.flow, SCENE.perks, SCENE.rialto, SCENE.end].map((at) => <Wipe key={at} at={at} />)}
      <Captions />
      {LINES.map((l) => (
        <Sequence key={l.id} from={l.at} durationInFrames={l.frames + 15} layout="none">
          <Audio src={staticFile(`x402/${l.id}.mp3`)} />
        </Sequence>
      ))}
      <Audio src={staticFile("music/getting-it-done.mp3")} loop volume={(fr) => (speaking(fr) ? 0.08 : 0.18) * Math.min(1, fr / 15) * fade(fr, TOTAL - 40, TOTAL)} />
      {[SCENE.flow, SCENE.perks, SCENE.rialto, SCENE.end].map((at) => <Sfx key={`w${at}`} at={at - 8} name="whip" volume={0.14} />)}
      <Sfx at={wordAt("b", "x402")} name="pop" volume={0.3} />
    </AbsoluteFill>
  );
};
