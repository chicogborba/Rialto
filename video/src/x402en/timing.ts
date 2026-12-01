import a from "../../public/x402en/a.json";
import b from "../../public/x402en/b.json";
import c from "../../public/x402en/c.json";
import d from "../../public/x402en/d.json";
import e from "../../public/x402en/e.json";
import f from "../../public/x402en/f.json";
import g from "../../public/x402en/g.json";
import h from "../../public/x402en/h.json";
import i from "../../public/x402en/i.json";
import j from "../../public/x402en/j.json";

export const FPS = 30;

interface Clip {
  text: string;
  alignment: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
}
export interface Word {
  text: string;
  /** absolute frames */
  at: number;
  end: number;
}
export interface Line {
  id: string;
  text: string;
  at: number;
  frames: number;
  words: Word[];
}

const CLIPS: Record<string, Clip> = { a, b, c, d, e, f, g, h, i, j } as Record<string, Clip>;

/** Air after each line, in frames: longer where the picture needs room to act. */
const GAP: Record<string, number> = { a: 14, b: 22, c: 10, d: 16, e: 14, f: 26, g: 14, h: 24, i: 22, j: 0 };
export const START = 10;

export const LINES: Line[] = (() => {
  let t = START;
  return Object.entries(CLIPS).map(([id, clip]) => {
    const al = clip.alignment;
    const words: Word[] = [];
    let cur: Word | null = null;
    al.characters.forEach((ch, k) => {
      const s = t + Math.round(al.character_start_times_seconds[k] * FPS);
      const en = t + Math.round(al.character_end_times_seconds[k] * FPS);
      if (/\s/.test(ch)) {
        if (cur) words.push(cur);
        cur = null;
        return;
      }
      if (!cur) cur = { text: "", at: s, end: en };
      cur.text += ch;
      cur.end = en;
    });
    if (cur) words.push(cur);
    const frames = Math.round(al.character_end_times_seconds[al.character_end_times_seconds.length - 1] * FPS);
    const line = { id, text: clip.text, at: t, frames, words };
    t += frames + GAP[id];
    return line;
  });
})();

export const line = (id: string): Line => LINES.find((l) => l.id === id)!;
/** Frame a word (by its text, case and punctuation ignored) is spoken in a line; nth match. */
export const wordAt = (id: string, w: string, nth = 0): number => {
  const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}$]/gu, "");
  const hits = line(id).words.filter((x) => norm(x.text) === norm(w));
  const hit = hits[nth] ?? hits[0];
  if (!hit) throw new Error(`no word "${w}" in line ${id}`);
  return hit.at;
};

const last = LINES[LINES.length - 1];
export const TOTAL = last.at + last.frames + 75;

/** Scenes: each starts a few frames before its first line. */
export const SCENE = {
  hook: 0,
  flow: line("c").at - 8,
  perks: line("g").at - 8,
  rialto: line("i").at - 8,
  end: line("j").at - 10,
};
