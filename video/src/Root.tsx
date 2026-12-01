import type React from "react";
import { Composition, Folder } from "remotion";
import { DURATIONS, FPS, ORDER, TOTAL } from "./timeline";
import { HeroCard } from "./HeroCard";
import { Thumbs } from "./Thumbs";
import { RialtoPitch, SCENES } from "./Video";
import { DEMO_SCENES, RialtoDemo } from "./demo/Demo";
import { DEMO_DURATIONS, DEMO_ORDER, DEMO_TOTAL } from "./demo/timeline";
import { KaniiShowcase, TOTAL as KANII_TOTAL } from "./kanii/Kanii";
import { KaniiShowcase2, TOTAL2 as KANII2_TOTAL } from "./kanii/Kanii2";
import { X402Explainer, X402_TOTAL } from "./x402/X402Video";
import { X402En, X402EN_TOTAL } from "./x402en/X402En";
import { X402Vertical, TOTAL as X402V_TOTAL } from "./x402v/X402Vertical";
import { X402Alive, ALIVE_TOTAL } from "./x402v/Alive";
import { AulaSistemaNervoso, TOTAL as AULA_TOTAL } from "./aula/AulaVideo";

const size = { width: 1920, height: 1080, fps: FPS };

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="RialtoPitch" component={RialtoPitch} durationInFrames={TOTAL} defaultProps={{ narration: true, music: true, sfx: true }} {...size} />
    <Composition id="RialtoDemo" component={RialtoDemo} durationInFrames={DEMO_TOTAL} defaultProps={{ narration: true, music: true, sfx: true }} {...size} />
    <Composition id="AulaSistemaNervoso" component={AulaSistemaNervoso} durationInFrames={AULA_TOTAL} {...size} />
    <Composition id="KaniiShowcase" component={KaniiShowcase} durationInFrames={KANII_TOTAL} {...size} />
    <Composition id="KaniiShowcase2" component={KaniiShowcase2} durationInFrames={KANII2_TOTAL} {...size} />
    <Composition id="X402Explainer" component={X402Explainer} durationInFrames={X402_TOTAL} {...size} />
    <Composition id="X402En" component={X402En} durationInFrames={X402EN_TOTAL} {...size} />
    <Composition id="X402Vertical" component={X402Vertical} durationInFrames={X402V_TOTAL} width={1080} height={1920} fps={30} />
    <Composition id="X402Alive" component={X402Alive} durationInFrames={ALIVE_TOTAL} width={1080} height={1920} fps={30} />
    <Composition id="Thumbs" component={Thumbs} durationInFrames={2} {...size} />
    <Composition id="HeroCard" component={HeroCard} durationInFrames={1} width={800} height={800} fps={FPS} />
    <Folder name="Scenes">
      {ORDER.map((id) => (
        <Composition key={id} id={`scene-${id}`} component={SCENES[id].component} durationInFrames={DURATIONS[id]} {...size} />
      ))}
    </Folder>
    <Folder name="Demo-scenes">
      {DEMO_ORDER.map((id) => (
        <Composition key={id} id={`demo-${id}`} component={DEMO_SCENES[id].component} durationInFrames={DEMO_DURATIONS[id]} {...size} />
      ))}
    </Folder>
  </>
);
