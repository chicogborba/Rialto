import voice from "../../public/aula/voice.json";

export const FPS = 30;

interface Alignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

export interface Word {
  text: string;
  /** seconds from the start of the narration */
  start: number;
  end: number;
}

const al = (voice as { alignment: Alignment }).alignment;

/** Words of the narration with the time each one is spoken, from the character timings. */
export const WORDS: Word[] = (() => {
  const words: Word[] = [];
  let cur: { text: string; start: number; end: number } | null = null;
  al.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) {
      if (cur) words.push(cur);
      cur = null;
      return;
    }
    if (!cur) cur = { text: "", start: al.character_start_times_seconds[i], end: al.character_end_times_seconds[i] };
    cur.text += ch;
    cur.end = al.character_end_times_seconds[i];
  });
  if (cur) words.push(cur);
  return words;
})();

export interface Sentence {
  text: string;
  start: number;
  end: number;
  words: Word[];
}

/** Sentences end at . ? ! (a colon does not end one). */
export const SENTENCES: Sentence[] = (() => {
  const out: Sentence[] = [];
  let buf: Word[] = [];
  for (const w of WORDS) {
    buf.push(w);
    if (/[.?!]$/.test(w.text)) {
      out.push({ text: buf.map((b) => b.text).join(" "), start: buf[0].start, end: w.end, words: buf });
      buf = [];
    }
  }
  if (buf.length) out.push({ text: buf.map((b) => b.text).join(" "), start: buf[0].start, end: buf[buf.length - 1].end, words: buf });
  return out;
})();

/** The video waits this long before the voice starts, so the cover has a moment. */
export const VOICE_AT = 24;
export const secondsToFrames = (s: number): number => Math.round(s * FPS);
/** frame (in the whole video) where sentence n (1-based) starts */
export const sentenceFrame = (n: number): number => VOICE_AT + secondsToFrames(SENTENCES[n - 1]?.start ?? 0);
export const sentenceEndFrame = (n: number): number => VOICE_AT + secondsToFrames(SENTENCES[n - 1]?.end ?? 0);
export const VOICE_FRAMES = secondsToFrames(WORDS[WORDS.length - 1]?.end ?? 0);
export const OUTRO = 70;
export const TOTAL = VOICE_AT + VOICE_FRAMES + OUTRO;

export interface SceneDef {
  id: "intro" | "sense" | "paths" | "pain" | "integrator" | "memory" | "motor" | "reflex";
  title: string;
  /** first and last sentence (1-based, inclusive) */
  from: number;
  to: number;
}

export const SCENES: SceneDef[] = [
  { id: "intro", title: "Sistema Nervoso", from: 1, to: 4 },
  { id: "sense", title: "1 · Sensitivo: a pergunta", from: 5, to: 7 },
  { id: "paths", title: "Duas vias até o cérebro", from: 8, to: 11 },
  { id: "pain", title: "Dor: duas velocidades", from: 12, to: 14 },
  { id: "integrator", title: "2 · Integrador: a elaboração", from: 15, to: 18 },
  { id: "memory", title: "Memória", from: 19, to: 21 },
  { id: "motor", title: "3 · Motor: a resposta", from: 22, to: 24 },
  { id: "reflex", title: "O reflexo fecha o ciclo", from: 25, to: 29 },
];

/** [start, end) of each scene in frames. A scene starts a little before its first word and runs to the next one's. */
export const SCENE_FRAMES: Record<SceneDef["id"], [number, number]> = (() => {
  const r = {} as Record<SceneDef["id"], [number, number]>;
  SCENES.forEach((s, i) => {
    const start = i === 0 ? 0 : sentenceFrame(s.from) - 6;
    const next = SCENES[i + 1];
    const end = next ? sentenceFrame(next.from) - 6 : TOTAL;
    r[s.id] = [start, end];
  });
  return r;
})();
