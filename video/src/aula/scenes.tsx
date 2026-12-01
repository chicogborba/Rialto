import type React from "react";
import { useCurrentFrame } from "remotion";
import { eInOut, eOut, lerp, prog, rnd } from "../lib/anim";
import { SCENE_FRAMES, sentenceFrame, type SceneDef } from "./timing";
import { body, display, hand, mono, N } from "./theme";
import { Callout, Dim, Draw, Heading, Highlight, Plate, Pop, Pulse, Sfx, Sticky, Write } from "./ui";

/** frame (local to the scene) where sentence n is spoken, plus an offset */
const cueOf = (id: SceneDef["id"]) => (n: number, d = 0): number => sentenceFrame(n) - SCENE_FRAMES[id][0] + d;

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, filter: "url(#wobble-soft)" }}>
    {children}
  </svg>
);

/** A labelled rectangle of a block diagram. */
const Block: React.FC<{ at: number; x: number; y: number; w: number; h: number; tag?: string; title: string; sub?: string; color?: string }> = ({ at, x, y, w, h, tag, title, sub, color = N.blue }) => (
  <Pop at={at} x={x} y={y} from={0.85} style={{ width: w, height: h }}>
    <div style={{ width: w, height: h, background: `${N.white}f0`, border: `4px solid ${N.ink}`, borderRadius: 8, boxShadow: `8px 9px 0 ${color}55`, position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 26px", boxSizing: "border-box" }}>
      {tag ? <div style={{ position: "absolute", left: -4, top: -4, background: color, color: N.white, fontFamily: mono, fontWeight: 800, fontSize: 28, padding: "4px 14px", borderRadius: "4px 0 8px 0" }}>{tag}</div> : null}
      <div style={{ fontFamily: display, fontWeight: 700, fontSize: 42, letterSpacing: 1, color: N.ink, marginTop: tag ? 22 : 0 }}>{title}</div>
      {sub ? <div style={{ fontFamily: body, fontSize: 32, color: N.ink, opacity: 0.75, marginTop: 6 }}>{sub}</div> : null}
    </div>
  </Pop>
);

/** Pergunta → elaboração → resposta, as a block diagram. */
const Triad: React.FC<{ y: number; at: [number, number, number] }> = ({ y, at }) => (
  <>
    <Block at={at[0]} x={250} y={y} w={420} h={190} tag="1" title="PERGUNTA" sub="sistema sensitivo" color={N.blue} />
    <Block at={at[1]} x={760} y={y} w={420} h={190} tag="2" title="ELABORAÇÃO" sub="sistema integrador" color={N.orange} />
    <Block at={at[2]} x={1270} y={y} w={420} h={190} tag="3" title="RESPOSTA" sub="sistema motor" color={N.red} />
    <Svg>
      <Draw d={`M 680 ${y + 95} L 750 ${y + 95}`} at={at[1] + 4} dur={10} color={N.ink} width={7} head />
      <Draw d={`M 1190 ${y + 95} L 1260 ${y + 95}`} at={at[2] + 4} dur={10} color={N.ink} width={7} head />
    </Svg>
  </>
);

/** The same three steps as a slim row, for the end of a scene. */
const Recap: React.FC<{ y: number; at: [number, number, number] }> = ({ y, at }) => {
  const items = [
    { w: "PERGUNTA", color: N.blue },
    { w: "ELABORAÇÃO", color: N.orange },
    { w: "RESPOSTA", color: N.red },
  ];
  return (
    <>
      {items.map((it, i) => (
        <Pop key={it.w} at={at[i]} x={300 + i * 540} y={y} from={0.85}>
          <div style={{ background: it.color, color: N.white, fontFamily: display, fontWeight: 700, fontSize: 38, letterSpacing: 2, padding: "10px 30px", borderRadius: 8, boxShadow: `6px 7px 0 ${N.ink}`, whiteSpace: "nowrap" }}>
            {i + 1} · {it.w}
          </div>
        </Pop>
      ))}
      <Svg>
        <Draw d={`M 720 ${y + 36} L 800 ${y + 36}`} at={at[1] + 4} dur={10} color={N.ink} width={6} head />
        <Draw d={`M 1260 ${y + 36} L 1340 ${y + 36}`} at={at[2] + 4} dur={10} color={N.ink} width={6} head />
      </Svg>
    </>
  );
};

/* ------------------------------------------------------------------ 0 · intro */

export const Intro: React.FC = () => {
  const c = cueOf("intro");
  return (
    <>
      <Highlight at={6} x={246} y={214} w={830} h={30} color={N.yellow} dur={18} rotate={-0.6} />
      <Write text="SISTEMA NERVOSO" at={4} x={240} y={90} size={112} font="body" weight={700} dur={26} />
      <Write text="neurofisiologia · síntese da aula" at={30} x={246} y={262} size={36} font="mono" weight={500} color={N.blue} dur={30} />
      <Plate src="aula/anat/brain-lateral.png" at={14} x={1230} y={60} w={560} rotate={2} caption="Fig. 1 · vista lateral do encéfalo (ilustração gerada por IA)" />
      <Write text="O sistema nervoso mantém a relação com o meio ambiente em três componentes:" at={c(1, 4)} x={246} y={380} size={46} font="hand" color={N.ink} dur={40} width={900} />
      <Triad y={630} at={[c(2, -4), c(3, -4), c(4, -4)]} />
      <Sfx at={c(2, -4)} name="scribble" volume={0.2} />
    </>
  );
};

/* ------------------------------------------------------------------ 1 · sensitivo */

/** A train of nerve impulses scrolling across a window. Denser when the stimulus is stronger. */
const Spikes: React.FC<{ x: number; y: number; w: number; h: number; intensity: number; f: number; color?: string }> = ({ x, y, w, h, intensity, f, color = N.red }) => {
  const slots = 64;
  const shift = Math.floor(f * 0.5);
  const dens = 0.05 + intensity * 0.5;
  const bars: React.ReactNode[] = [];
  for (let i = 0; i < slots; i++) {
    const px = x + w - ((i + ((f * 0.5) % 1)) * w) / slots;
    const on = rnd(i + shift, 7) < dens;
    if (px < x || px > x + w) continue;
    bars.push(<line key={i} x1={px} x2={px} y1={y + h * 0.82} y2={on ? y + h * 0.12 : y + h * 0.78} stroke={color} strokeWidth={on ? 5 : 2} strokeLinecap="round" opacity={on ? 1 : 0.3} />);
  }
  return <g>{bars}</g>;
};

export const Sense: React.FC = () => {
  const f = useCurrentFrame();
  const c = cueOf("sense");
  const s7 = c(7);
  const intensity = lerp(0.1, 1, eInOut(prog(f, s7 + 4, s7 + 110)));
  const knobY = lerp(760, 400, intensity);
  return (
    <>
      <Heading n="1" text="SISTEMA SENSITIVO" at={0} color={N.blue} />
      <Write text="a PERGUNTA: receptores → impulsos nervosos" at={14} x={246} y={140} size={50} font="hand" color={N.red} dur={36} />
      <Svg>
        <Draw d="M 250 600 L 760 600" at={c(5, 8)} dur={14} color={N.ink} width={5} />
        <Draw d="M 250 680 L 760 680" at={c(5, 12)} dur={14} color={N.ink} width={3} dash="10 10" />
        <text x={258} y={642} fontFamily={mono} fontWeight={800} fontSize={26} fill={N.ink} opacity={0.7}>pele · músculos · articulações</text>
        <Draw d="M 420 600 C 420 540 460 520 520 520" at={c(6, 8)} dur={16} color={N.blue} width={7} />
        <circle cx={420} cy={600} r={22} fill={N.white} stroke={N.blue} strokeWidth={6} />
        <text x={420} y={609} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={24} fill={N.blue}>R</text>
        <Draw d="M 520 520 L 900 520" at={c(6, 22)} dur={24} color={N.blue} width={8} head />
        <Draw d="M 920 330 L 1700 330 L 1700 640 L 920 640 Z" at={c(5, 0)} dur={22} color={N.ink} width={5} fill={`${N.white}d8`} />
        {f > c(6, 20) ? <Spikes x={940} y={340} w={740} h={290} intensity={intensity} f={f} /> : null}
        <text x={920} y={308} fontFamily={mono} fontWeight={800} fontSize={28} fill={N.ink}>potenciais de ação no neurônio aferente</text>
        {f > s7 - 8 ? (
          <g opacity={eOut(prog(f, s7 - 8, s7 + 6))}>
            <line x1={1790} y1={380} x2={1790} y2={780} stroke={N.ink} strokeWidth={7} strokeLinecap="round" />
            <circle cx={1790} cy={knobY} r={28} fill={N.yellow} stroke={N.ink} strokeWidth={5} />
            <text x={1790} y={346} textAnchor="middle" fontFamily={display} fontWeight={700} fontSize={30} fill={N.red}>+ intenso</text>
            <text x={1790} y={830} textAnchor="middle" fontFamily={display} fontWeight={700} fontSize={30} fill={N.blue}>+ fraco</text>
          </g>
        ) : null}
        <Dim x1={330} y1={740} x2={600} y2={740} label="transdução" at={c(6, 36)} />
      </Svg>
      <Write text="calor · pressão · dor" at={c(6, 4)} x={250} y={420} size={48} font="hand" color={N.red} dur={26} />
      <Sticky at={c(6, 70)} x={250} y={770} w={560} rotate={-1.5} color={N.yellow}>
        transdução: estímulo → potencial de ação
      </Sticky>
      <Write text="↑ intensidade do estímulo = ↑ frequência de impulsos" at={s7 + 12} x={920} y={850} size={44} font="hand" color={N.red} dur={36} />
    </>
  );
};

/* ------------------------------------------------------------------ 2 · vias */

/** Dorsal column – medial lemniscus: ascends ipsilaterally, crosses in the medulla. The body is on the right. */
const DORSAL = "M 760 880 L 700 830 L 700 660 C 700 620 640 600 612 560 L 612 430 C 612 390 600 370 590 340 L 590 250";
/** Anterolateral: crosses at the level it enters, ascends contralaterally. */
const ANTLAT = "M 780 860 L 712 800 C 690 790 640 790 612 770 L 612 440 C 612 400 640 380 650 350 L 650 250";

export const Paths: React.FC = () => {
  const f = useCurrentFrame();
  const c = cueOf("paths");
  const loop = (t0: number, per: number) => ((f - t0) % per) / per;
  return (
    <>
      <Heading n="2" text="VIAS AFERENTES" at={0} color={N.blue} />
      <Svg>
        <Draw d="M 560 250 C 560 180 760 180 760 250 L 760 320 L 560 320 Z" at={4} dur={16} color={N.ink} width={4} fill={`${N.paperDark}aa`} />
        <text x={660} y={222} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={24} fill={N.ink} stroke={N.paper} strokeWidth={6} paintOrder="stroke">CÓRTEX</text>
        <text x={790} y={246} fontFamily={mono} fontWeight={500} fontSize={20} fill={N.ink}>giro pós-central</text>
        <ellipse cx={660} cy={385} rx={74} ry={40} fill={`${N.green}88`} stroke={N.ink} strokeWidth={4} />
        <text x={660} y={393} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={24} fill={N.ink} stroke={N.paper} strokeWidth={6} paintOrder="stroke">TÁLAMO</text>
        <Draw d="M 590 440 L 590 520 C 590 540 580 560 585 590 L 740 590 C 745 560 735 540 735 520 L 735 440 Z" at={8} dur={16} color={N.ink} width={4} fill={`${N.paperDark}aa`} />
        <text x={662} y={500} textAnchor="middle" fontFamily={mono} fontWeight={500} fontSize={20} fill={N.ink}>tronco</text>
        <Draw d="M 600 590 L 600 900 L 730 900 L 730 590" at={10} dur={20} color={N.ink} width={4} fill={`${N.paperDark}aa`} />
        <text x={592} y={640} textAnchor="end" fontFamily={mono} fontWeight={800} fontSize={22} fill={N.ink}>BULBO</text>
        <text x={665} y={886} textAnchor="middle" fontFamily={mono} fontWeight={500} fontSize={20} fill={N.ink}>medula</text>
        <line x1={662} y1={170} x2={662} y2={910} stroke={N.ink} strokeWidth={2} strokeDasharray="10 10" opacity={0.45} />
        <Draw d={DORSAL} at={c(9, 0)} dur={50} color={N.blue} width={11} />
        <Draw d={ANTLAT} at={c(10, 0)} dur={50} color={N.orange} width={8} />
        {f > c(9, 50) ? <Pulse d={DORSAL} t={loop(c(9, 50), 40)} color={N.blue} r={13} /> : null}
        {f > c(10, 50) ? <Pulse d={ANTLAT} t={loop(c(10, 50), 100)} color={N.orange} r={11} trail={0.04} /> : null}
        
      </Svg>
      <Callout n={1} at={c(9, 24)} px={700} py={720} lx={800} ly={600} label="COLUNA DORSAL" sub="ipsilateral · cruza no bulbo" color={N.blue} w={380} />
      <Callout n={2} at={c(10, 24)} px={640} py={780} lx={800} ly={780} label="ÂNTERO-LATERAL" sub="cruza na medula" color={N.orange} w={450} />
      <Pop at={c(9, 4)} x={1170} y={160} style={{ width: 660 }}>
        <div style={{ borderLeft: `10px solid ${N.blue}`, padding: "6px 0 6px 22px" }}>
          <div style={{ fontFamily: display, fontWeight: 700, fontSize: 30, color: N.ink }}>COLUNA DORSAL · LEMNISCO MEDIAL</div>
          <div style={{ fontFamily: body, fontSize: 30, color: N.ink, marginTop: 6 }}>rápida · 30–110 m/s · fibras calibrosas</div>
          <div style={{ fontFamily: hand, fontWeight: 700, fontSize: 44, color: N.blue, marginTop: 6 }}>tato fino · vibração · posição</div>
        </div>
      </Pop>
      <Pop at={c(10, 4)} x={1170} y={400} style={{ width: 660 }}>
        <div style={{ borderLeft: `10px solid ${N.orange}`, padding: "6px 0 6px 22px" }}>
          <div style={{ fontFamily: display, fontWeight: 700, fontSize: 30, color: N.ink }}>SISTEMA ÂNTERO-LATERAL</div>
          <div style={{ fontFamily: body, fontSize: 32, color: N.ink, marginTop: 6 }}>mais lenta · 8–40 m/s · fibras delgadas</div>
          <div style={{ fontFamily: hand, fontWeight: 700, fontSize: 44, color: N.orange, marginTop: 6 }}>dor · temperatura · tato grosseiro</div>
        </div>
      </Pop>
      <Pop at={c(11, 20)} x={1270} y={660} style={{ width: 560 }}>
        <div style={{ fontFamily: display, fontWeight: 700, fontSize: 32, color: N.ink, marginBottom: 8 }}>SOMATOTOPIA · HOMÚNCULO DE PENFIELD</div>
        <Homunculus at={c(11, 28)} />
      </Pop>
    </>
  );
};

/** A coronal strip of the postcentral gyrus: body parts in order, drawn in proportion to their cortical area. */
const Homunculus: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  // from the medial surface (foot) to the lateral one (tongue); width is the share of cortex
  const parts: [string, number][] = [["pé", 26], ["perna", 40], ["tronco", 58], ["mão", 120], ["face", 78], ["lábios", 82], ["língua", 56]];
  const total = parts.reduce((s, [, w]) => s + w, 0);
  let x = 0;
  return (
    <svg width={560} height={131} viewBox="0 0 640 150">
      {parts.map(([name, w], i) => {
        const wpx = (w / total) * 640;
        const x0 = x;
        x += wpx;
        const p = eOut(prog(f, at + i * 5, at + i * 5 + 10));
        const big = w >= 78;
        return (
          <g key={name} opacity={p}>
            <rect x={x0 + 2} y={20 + (1 - p) * 20} width={wpx - 4} height={big ? 84 : 60} rx={6} fill={big ? `${N.red}55` : `${N.blue}33`} stroke={N.ink} strokeWidth={3} />
            <text x={x0 + wpx / 2} y={big ? 70 : 58} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={wpx < 52 ? 15 : 19} fill={N.ink}>
              {name}
            </text>
          </g>
        );
      })}
      <text x={0} y={140} fontFamily={mono} fontSize={17} fill={N.ink} opacity={0.7}>medial</text>
      <text x={640} y={140} textAnchor="end" fontFamily={mono} fontSize={17} fill={N.ink} opacity={0.7}>lateral</text>
    </svg>
  );
};

/* ------------------------------------------------------------------ 3 · dor */

export const Pain: React.FC = () => {
  const f = useCurrentFrame();
  const c = cueOf("pain");
  const A = "M 560 380 L 1560 380";
  const C = "M 560 640 q 62 -42 124 0 t 124 0 t 124 0 t 124 0 t 124 0 t 124 0 t 124 0 t 124 0";
  const aStart = c(13, 4);
  const cStart = c(14, 4);
  const lapA = 36;
  const lapC = 118;
  const tA = f < aStart ? 0 : ((f - aStart) % lapA) / lapA;
  const tC = f < cStart ? 0 : ((f - cStart) % lapC) / lapC;
  return (
    <>
      <Heading n="3" text="DOR · DUAS VELOCIDADES" at={0} color={N.red} />
      <Svg>
        <Draw d="M 300 280 L 300 760 M 1620 280 L 1620 760" at={c(12, 0)} dur={18} color={N.ink} width={4} dash="14 12" />
        <text x={322} y={262} textAnchor="start" fontFamily={display} fontWeight={700} fontSize={28} fill={N.ink}>ESTÍMULO</text><text x={322} y={296} textAnchor="start" fontFamily={display} fontWeight={700} fontSize={28} fill={N.ink}>NOCIVO</text>
        <text x={1620} y={262} textAnchor="middle" fontFamily={display} fontWeight={700} fontSize={28} fill={N.ink}>SNC · CÓRTEX</text>
        <Draw d={A} at={c(13, -6)} dur={20} color={N.blue} width={7} />
        <Draw d={C} at={c(14, -6)} dur={26} color={N.orange} width={14} />
        {f >= aStart ? <Pulse d={A} t={tA} color={N.blue} r={13} trail={0.05} /> : null}
        {f >= cStart ? <Pulse d={C} t={tC} color={N.orange} r={18} trail={0.03} /> : null}
        {f >= aStart && tA > 0.88 ? <circle cx={1560} cy={380} r={26 + (tA - 0.88) * 200} fill="none" stroke={N.blue} strokeWidth={5} opacity={1 - (tA - 0.88) * 8} /> : null}
        {f >= cStart && tC > 0.88 ? <circle cx={1560} cy={640} r={30 + (tC - 0.88) * 200} fill="none" stroke={N.orange} strokeWidth={6} opacity={1 - (tC - 0.88) * 8} /> : null}
      </Svg>
      <Write text="Fibras Aδ" at={c(13, -4)} x={600} y={290} size={58} font="body" weight={700} color={N.blue} dur={16} />
      <Write text="finas, mielinizadas · rápidas · dor aguda, bem localizada" at={c(13, 8)} x={600} y={420} size={40} font="hand" color={N.blue} dur={36} />
      <Write text="Fibras C" at={c(14, -4)} x={600} y={690} size={58} font="body" weight={700} color={N.orange} dur={16} />
      <Write text="amielínicas · lentas · dor lenta, difusa, que persiste" at={c(14, 10)} x={600} y={790} size={40} font="hand" color={N.orange} dur={36} />
      <Sticky at={c(14, 44)} x={1240} y={830} w={520} rotate={-2} color={N.yellow}>
        80% das fibras aferentes de dor são do tipo C
      </Sticky>
    </>
  );
};

/* ------------------------------------------------------------------ 4 · integrador */

export const Integrator: React.FC = () => {
  const c = cueOf("integrator");
  // the plate is shown 1000 px wide inside a 14 px frame; the points below are in the plate's own pixels
  const PX = 280;
  const PY = 180;
  const W = 1000;
  const pt = (x: number, y: number) => ({ x: PX + 14 + x, y: PY + 14 + y });
  const cortex = pt(400, 95);
  const stem = pt(530, 400);
  const cerebellum = pt(650, 360);
  const thalamus = pt(490, 232);
  return (
    <>
      <Heading n="4" text="SISTEMA INTEGRADOR" at={0} color={N.orange} />
      <Plate src="aula/anat/brain-sagittal.png" at={c(15, 0)} x={PX} y={PY} w={W} rotate={-1} caption="Fig. 2 · corte sagital mediano · ilustração gerada por IA" />
      <Callout n={1} at={c(16, 0)} px={cortex.x} py={cortex.y} lx={1340} ly={220} label="CÓRTEX" sub="percebe e planeja" color={N.blue} w={420} />
      <Callout n={4} at={c(18, 12)} px={thalamus.x} py={thalamus.y} lx={1340} ly={370} label="TÁLAMO" sub="retransmite ao córtex" color={N.green} w={420} />
      <Callout n={2} at={c(17, 0)} px={stem.x} py={stem.y} lx={1340} ly={520} label="TRONCO ENCEFÁLICO" sub="FC · respiração · vigília" color={N.red} w={480} />
      <Callout n={3} at={c(18, 0)} px={cerebellum.x} py={cerebellum.y} lx={1340} ly={670} label="CEREBELO" sub="planeja e monitora o movimento" color={N.teal} w={460} />
      <Pop at={c(18, 20)} x={300} y={850} style={{ width: 1100 }}>
        <div style={{ fontFamily: body, fontSize: 30, color: N.ink, borderLeft: `8px solid ${N.violet}`, paddingLeft: 18 }}>
          <b style={{ fontFamily: display, letterSpacing: 1 }}>NÚCLEOS DA BASE</b> · profundos, fora deste corte: auxiliam a programar o movimento.
        </div>
      </Pop>
    </>
  );
};

/* ------------------------------------------------------------------ 5 · memória */

export const Memory: React.FC = () => {
  const f = useCurrentFrame();
  const c = cueOf("memory");
  const lap = prog(f, c(21, 4), c(21, 130));
  const laps = lap * 3;
  const thick = 6 + Math.floor(laps) * 8 + (laps % 1) * 8;
  return (
    <>
      <Heading n="5" text="MEMÓRIA" at={0} color={N.violet} />
      <Block at={c(20, -12)} x={260} y={210} w={560} h={230} tag="CURTO PRAZO" title="TEMPORÁRIA" sub="capacidade limitada · precisa de revisão" color={N.violet} />
      <Block at={c(20, 36)} x={1120} y={210} w={560} h={230} tag="LONGO PRAZO" title="PERMANENTE" sub="maior capacidade de armazenamento" color={N.teal} />
      <Svg>
        <Draw d="M 830 325 L 1110 325" at={c(20, 18)} dur={22} color={N.ink} width={8} head />
        {f > c(20, 18) ? (
          <text x={970} y={295} textAnchor="middle" fontFamily={display} fontWeight={700} fontSize={32} fill={N.ink}>
            consolidação
          </text>
        ) : null}
        {f > c(21, 0) ? (
          <g>
            <ellipse cx={760} cy={720} rx={300} ry={120} fill="none" stroke={laps < 1 ? N.blue : laps < 2 ? N.violet : N.red} strokeWidth={thick} strokeLinecap="round" strokeDasharray={`${lap * 3 * 1650} 4000`} transform="rotate(-3 760 720)" />
          </g>
        ) : null}
        {f > c(21, 0) ? <Pulse d="M 460 720 A 300 120 0 1 1 1060 720 A 300 120 0 1 1 460 720" t={((f - c(21, 0)) % 36) / 36} color={N.red} r={12} /> : null}
      </Svg>
      <Write text="circuito reverberante de Hebb" at={c(21, 6)} x={520} y={690} size={48} font="hand" color={N.ink} dur={30} />
      <Write text="quanto mais uso, mais o circuito muda sua estrutura" at={c(21, 44)} x={1120} y={600} size={44} font="hand" color={N.red} dur={44} width={620} />
      <Sticky at={c(21, 90)} x={1160} y={790} w={480} rotate={2} color={N.yellow}>
        potenciação de longo prazo (LTP)
      </Sticky>
    </>
  );
};

/* ------------------------------------------------------------------ 6 · motor */

/** Corticospinal tract: from the motor cortex, down through the brainstem, crossing at the pyramidal decussation. */
const PYR = "M 560 250 L 560 330 C 560 400 600 420 612 470 L 612 600 C 612 650 690 650 706 700 L 706 800 C 706 830 740 850 752 880";
const PYR_UNCROSSED = "M 612 470 L 612 600 L 640 800";

export const Motor: React.FC = () => {
  const f = useCurrentFrame();
  const c = cueOf("motor");
  const t = f < c(23, 20) ? 0 : ((f - c(23, 20)) % 70) / 70;
  const stretch = 0.5 + 0.5 * Math.sin(f / 10);
  return (
    <>
      <Heading n="6" text="SISTEMA MOTOR" at={0} color={N.red} />
      <Svg>
        <g transform="translate(260 0)">
        <Draw d="M 480 250 C 480 180 680 180 680 250 L 680 320 L 480 320 Z" at={c(22, 0)} dur={16} color={N.ink} width={4} fill={`${N.paperDark}aa`} />
        <text x={580} y={216} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={20} fill={N.ink} stroke={N.paper} strokeWidth={6} paintOrder="stroke">CÓRTEX MOTOR</text>
        <text x={580} y={296} textAnchor="middle" fontFamily={mono} fontWeight={500} fontSize={20} fill={N.ink}>giro pré-central</text>
        <Draw d="M 520 440 L 520 700 C 520 720 530 740 540 760 L 770 760 C 780 740 790 720 790 700 L 790 440 Z" at={c(23, 0)} dur={18} color={N.ink} width={4} fill={`${N.paperDark}aa`} />
        <text x={655} y={425} textAnchor="middle" fontFamily={mono} fontWeight={500} fontSize={20} fill={N.ink} stroke={N.paper} strokeWidth={6} paintOrder="stroke">tronco · bulbo</text>
        <line x1={612} y1={170} x2={612} y2={910} stroke={N.ink} strokeWidth={2} strokeDasharray="10 10" opacity={0.45} />
        <Draw d={PYR} at={c(23, 6)} dur={50} color={N.red} width={11} />
        <Draw d={PYR_UNCROSSED} at={c(23, 40)} dur={24} color={N.red} width={5} dash="8 10" opacity={0.7} />
        {f >= c(23, 20) ? <Pulse d={PYR} t={t} color={N.red} r={13} /> : null}
        <rect x={706} y={800} width={110} height={80} rx={8} fill={`${N.paperDark}aa`} stroke={N.ink} strokeWidth={4} />
        <text x={761} y={836} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={19} fill={N.ink}>corno</text>
        <text x={761} y={860} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={19} fill={N.ink}>anterior</text>
        </g>
      </Svg>
      <Callout n={1} at={c(23, 8)} px={820} py={330} lx={700} ly={400} label="CORTICOESPINAL" sub="1 milhão de fibras por pirâmide" color={N.red} w={420} />
      <Callout n={2} at={c(23, 28)} px={872} py={560} lx={700} ly={620} label="DECUSSAÇÃO PIRAMIDAL" sub="70–90% cruzam a linha média" color={N.blue} w={460} />
      <Write text="as que não cruzam formam o trato anterior" at={c(23, 52)} x={1110} y={770} size={36} font="hand" color={N.ink} dur={34} width={560} />
      <Pop at={c(24, 0)} x={1230} y={170} style={{ width: 600, height: 400 }}>
        <svg width={600} height={400} viewBox="0 0 640 400">
          <g>
            <rect x={20} y={110} width={600} height={34} rx={17} fill={`${N.pink}66`} stroke={N.ink} strokeWidth={4} />
            <rect x={20} y={250} width={600} height={34} rx={17} fill={`${N.pink}66`} stroke={N.ink} strokeWidth={4} />
            <ellipse cx={320} cy={197} rx={150 + stretch * 30} ry={36} fill={`${N.yellow}aa`} stroke={N.ink} strokeWidth={4} />
            <path d={`M ${170 - stretch * 30} 197 ${Array.from({ length: 10 }, (_, i) => `L ${190 - stretch * 30 + i * (30 + stretch * 6)} ${197 + (i % 2 ? -20 : 20)}`).join(" ")}`} fill="none" stroke={N.blue} strokeWidth={5} />
            <path d="M 470 197 C 540 197 560 160 600 90 M 170 197 C 100 197 70 230 40 330" fill="none" stroke={N.blue} strokeWidth={6} strokeLinecap="round" />
          </g>
          <text x={320} y={370} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={24} fill={N.blue}>aferência: comprimento do músculo</text>
        </svg>
      </Pop>
      <Write text="FUSO MUSCULAR" at={c(24, 8)} x={1240} y={110} size={50} font="body" weight={700} color={N.ink} dur={22} />
      <Write text="informa o quanto o músculo está esticado" at={c(24, 30)} x={1240} y={590} size={38} font="hand" color={N.blue} dur={38} width={560} />
    </>
  );
};

/* ------------------------------------------------------------------ 7 · reflexo + fecho */

/** A spinal cord in cross section: white matter, gray matter with dorsal and ventral horns, central canal. */
const Cord: React.FC<{ cx: number; cy: number; s: number; at: number }> = ({ cx, cy, s, at }) => {
  const f = useCurrentFrame();
  const p = eOut(prog(f, at, at + 16));
  if (p <= 0) return null;
  const k = (v: number) => v * s;
  return (
    <g opacity={p}>
      <ellipse cx={cx} cy={cy} rx={k(150)} ry={k(118)} fill={N.paperDark} stroke={N.ink} strokeWidth={5} />
      <ellipse cx={cx} cy={cy + k(2)} rx={k(44)} ry={k(34)} fill="#9aa3b3" />
      <g stroke="#9aa3b3" strokeLinecap="round" fill="none">
        <path d={`M ${cx - k(10)} ${cy - k(14)} L ${cx - k(64)} ${cy - k(92)}`} strokeWidth={k(26)} />
        <path d={`M ${cx + k(10)} ${cy - k(14)} L ${cx + k(64)} ${cy - k(92)}`} strokeWidth={k(26)} />
        <path d={`M ${cx - k(14)} ${cy + k(6)} L ${cx - k(74)} ${cy + k(50)}`} strokeWidth={k(58)} />
        <path d={`M ${cx + k(14)} ${cy + k(6)} L ${cx + k(74)} ${cy + k(50)}`} strokeWidth={k(58)} />
        <path d={`M ${cx} ${cy - k(26)} L ${cx} ${cy + k(30)}`} strokeWidth={k(46)} />
      </g>
      <circle cx={cx} cy={cy - k(4)} r={k(7)} fill={N.white} stroke={N.ink} strokeWidth={3} />
    </g>
  );
};

export const Reflex: React.FC = () => {
  const f = useCurrentFrame();
  const c = cueOf("reflex");
  const CX = 900;
  const CY = 430;
  const S = 1.25;
  // receptor → dorsal root ganglion → dorsal horn → interneuron → ventral horn → ventral root → muscle
  const PATH = "M 1590 300 C 1480 300 1400 270 1300 268 L 1230 268 C 1150 268 1060 280 980 315 L 955 345 C 945 375 950 410 960 440 C 975 470 990 490 1000 505 C 1030 560 1070 620 1150 685 L 1300 737 L 1490 762";
  const go = c(25, 30);
  const cycle = 120;
  const k = f < go ? -1 : (f - go) % cycle;
  const t = k < 0 ? 0 : prog(k, 0, 90);
  const finalAt = c(27, -6);
  return (
    <>
      <Heading n="7" text="REFLEXO · O CICLO COMPLETO" at={0} color={N.teal} />
      <Svg>
        <Cord cx={CX} cy={CY} s={S} at={c(25, 0)} />
        <Draw d="M 980 315 C 1060 280 1150 268 1226 268" at={c(25, 10)} dur={14} color={N.blue} width={9} />
        <ellipse cx={1262} cy={268} rx={36} ry={24} fill={`${N.blue}33`} stroke={N.blue} strokeWidth={5} />
        <Draw d="M 1298 268 C 1400 270 1480 300 1570 300" at={c(25, 16)} dur={16} color={N.blue} width={9} />
        <circle cx={1590} cy={300} r={20} fill={N.white} stroke={N.blue} strokeWidth={6} />
        <circle cx={952} cy={380} r={12} fill={N.white} stroke={N.ink} strokeWidth={4} />
        <circle cx={1000} cy={505} r={16} fill={`${N.red}88`} stroke={N.red} strokeWidth={5} />
        <Draw d="M 1000 505 C 1030 560 1070 620 1150 685 L 1300 737 L 1490 762" at={c(25, 22)} dur={20} color={N.red} width={9} />
        <path d="M 1500 740 C 1540 700 1660 700 1720 740 C 1760 770 1700 820 1640 810 C 1580 800 1540 790 1500 780 Z" fill={`${N.pink}88`} stroke={N.ink} strokeWidth={5} />
        {k >= 0 ? <Pulse d={PATH} t={t} color={N.red} r={14} trail={0.04} /> : null}
        <text x={1590} y={262} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={22} fill={N.blue}>receptor (pele)</text>
        <text x={1262} y={232} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={20} fill={N.blue}>gânglio da raiz dorsal</text>
        <text x={1620} y={690} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={22} fill={N.red}>músculo flexor</text>
        <text x={700} y={300} textAnchor="end" fontFamily={mono} fontWeight={800} fontSize={20} fill={N.ink}>corno posterior</text>
        <text x={700} y={560} textAnchor="end" fontFamily={mono} fontWeight={800} fontSize={20} fill={N.ink}>corno anterior</text>
        <text x={900} y={640} textAnchor="middle" fontFamily={mono} fontWeight={800} fontSize={22} fill={N.ink}>medula espinal · corte transversal</text>
      </Svg>
      <Write text="sentiu" at={c(25, 40)} x={1380} y={380} size={54} font="body" weight={700} color={N.blue} dur={12} />
      <Write text="a medula respondeu" at={c(25, 52)} x={560} y={700} size={44} font="body" weight={700} color={N.ink} dur={20} />
      <Write text="retirou" at={c(25, 64)} x={1170} y={730} size={54} font="body" weight={700} color={N.red} dur={12} />
      <Write text="reflexo de retirada: polissináptico" at={c(26, 0)} x={246} y={140} size={44} font="hand" color={N.red} dur={34} />
      <Recap y={850} at={[c(27, -6), c(28, -6), c(29, -6)]} />
      <Sfx at={finalAt} name="pop" volume={0.3} />
    </>
  );
};

export const SCENE_COMPONENTS: Record<SceneDef["id"], React.FC> = {
  intro: Intro,
  sense: Sense,
  paths: Paths,
  pain: Pain,
  integrator: Integrator,
  memory: Memory,
  motor: Motor,
  reflex: Reflex,
};
