import type React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { eInOut, prog } from "../lib/anim";
import { ASSETS } from "./assets";
import { SCENE_COMPONENTS } from "./scenes";
import { body, mono, N } from "./theme";
import { OUTRO, SCENES, SCENE_FRAMES, SENTENCES, TOTAL, VOICE_AT, VOICE_FRAMES, secondsToFrames } from "./timing";
import { Page, Sfx, Wobble } from "./ui";

export { TOTAL };

/** The page turns: a sheet of paper sweeps across and hides the cut. */
const PageTurn: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const p = prog(f, at - 11, at + 11);
  if (p <= 0 || p >= 1) return null;
  const x = 1 - 2 * eInOut(p);
  return (
    <>
      <Sfx at={at - 11} name="page" volume={0.5} />
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${x * 100}%)`, background: `linear-gradient(90deg, rgba(29,43,83,.25), ${N.paper} 6%)`, boxShadow: "-30px 0 50px rgba(29,43,83,.3)" }}>
        <div style={{ position: "absolute", left: 168, top: 0, bottom: 0, width: 3, background: `${N.margin}b0` }} />
      </div>
    </>
  );
};

/** What is being said, handwritten at the foot of the page: spoken words in ink, the rest faded. */
const Caption: React.FC = () => {
  const frame = useCurrentFrame();
  const t = (frame - VOICE_AT) / 30;
  const s = SENTENCES.find((q) => t >= q.start - 0.05 && t <= q.end + 0.35);
  if (!s) return null;
  const inP = prog(frame - VOICE_AT, secondsToFrames(s.start) - 2, secondsToFrames(s.start) + 6);
  return (
    <div style={{ position: "absolute", left: 230, right: 100, bottom: 38, display: "flex", justifyContent: "center", opacity: inP }}>
      <div style={{ background: `${N.white}f2`, border: `4px solid ${N.ink}`, borderRadius: "10px 20px 12px 18px", padding: "10px 28px 12px", boxShadow: `7px 8px 0 ${N.shadow}`, fontFamily: body, fontWeight: 700, fontSize: 42, lineHeight: 1.25, color: N.ink, textAlign: "center", maxWidth: 1500 }}>
        {s.words.map((w, i) => (
          <span key={i} style={{ opacity: t >= w.start - 0.02 ? 1 : 0.28, background: t >= w.start && t <= w.end ? `${N.yellow}` : "transparent", borderRadius: 6, padding: "0 3px" }}>
            {w.text}{" "}
          </span>
        ))}
      </div>
    </div>
  );
};

export const AulaSistemaNervoso: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeEnd = prog(frame, TOTAL - 20, TOTAL - 2);
  return (
    <AbsoluteFill style={{ background: N.paper }}>
      <Page hasPaper={ASSETS.paper} />
      <Wobble />
      {SCENES.map((s) => {
        const [a, b] = SCENE_FRAMES[s.id];
        const C = SCENE_COMPONENTS[s.id];
        return (
          <Sequence key={s.id} from={a} durationInFrames={b - a} name={s.title} layout="none">
            <C />
          </Sequence>
        );
      })}
      {SCENES.slice(1).map((s) => (
        <PageTurn key={s.id} at={SCENE_FRAMES[s.id][0]} />
      ))}
      <Caption />
      {frame > TOTAL - 90 ? (
        <div style={{ position: "absolute", left: 1010, top: 150, width: 800, opacity: prog(frame, TOTAL - 90, TOTAL - 70) * (1 - fadeEnd), fontFamily: mono, fontWeight: 500, fontSize: 24, color: N.ink }}>
          Esquemas autorais · ilustrações do encéfalo geradas por IA (Rialto) · confira em um atlas de anatomia
        </div>
      ) : null}
      <div style={{ position: "absolute", right: 60, top: 22, fontFamily: mono, fontWeight: 800, fontSize: 24, color: N.blue, opacity: 0.6 }}>SISTEMA NERVOSO · neurofisiologia</div>
      <Sequence from={VOICE_AT} durationInFrames={VOICE_FRAMES + 10} layout="none">
        <Audio src={staticFile("aula/voice.mp3")} volume={1} />
      </Sequence>
      {ASSETS.music ? <Audio src={staticFile("aula/music.mp3")} loop volume={(f) => 0.1 * Math.min(1, f / 30) * (1 - prog(f, TOTAL - 50, TOTAL - 4))} /> : null}
      <AbsoluteFill style={{ background: N.paper, opacity: fadeEnd, pointerEvents: "none" }} />
      <div style={{ display: "none" }}>{OUTRO}</div>
    </AbsoluteFill>
  );
};
