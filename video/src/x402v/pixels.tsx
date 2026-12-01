import type React from "react";

/** Pixel art drawn from string grids: one character per pixel, '.' is transparent. */
export type Palette = Record<string, string>;

export const Sprite: React.FC<{ grid: string[]; palette: Palette; px: number; style?: React.CSSProperties }> = ({ grid, palette, px, style }) => {
  const w = Math.max(...grid.map((r) => r.length));
  const h = grid.length;
  return (
    <svg width={w * px} height={h * px} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" style={{ display: "block", ...style }}>
      {grid.flatMap((row, y) =>
        [...row].map((ch, x) => (ch === "." || !palette[ch] ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={palette[ch]} />)),
      )}
    </svg>
  );
};

// The client: Rialto's orange critter, in pixels.
export const ROBOT = [
  "......LL......",
  "......KK......",
  "..KKKKKKKKKK..",
  ".KOOOOOOOOOOK.",
  ".KOOOOOOOOOOK.",
  ".KOKKKKKKKKOK.",
  ".KOKEEKKEEKOK.",
  ".KOKEEKKEEKOK.",
  ".KOKKKKKKKKOK.",
  ".KOOOOOOOOOOK.",
  ".KOOOOOOOOOOK.",
  "..KKKKKKKKKK..",
  "...KK....KK...",
  "..KKK....KKK..",
];
export const ROBOT_HAPPY = ROBOT.map((r, i) => (i === 6 ? ".KOKEKKKKEKOK." : i === 7 ? ".KOKKEKKEKKOK." : r));

export const SERVER = [
  ".KKKKKKKKKKKK.",
  ".KPPPPPPPPPPK.",
  ".KPLPPDDDDDPK.",
  ".KPPPPPPPPPPK.",
  ".KKKKKKKKKKKK.",
  ".KPPPPPPPPPPK.",
  ".KPMPPDDDDDPK.",
  ".KPPPPPPPPPPK.",
  ".KKKKKKKKKKKK.",
  ".KPPPPPPPPPPK.",
  ".KPMPPDDDDDPK.",
  ".KPPPPPPPPPPK.",
  ".KKKKKKKKKKKK.",
  "...KK....KK...",
];

export const PACKET = [
  "KKKKKKKKKKKK",
  "KWWWWWWWWWWK",
  "KCWWWWWWWWCK",
  "KWCWWWWWWCWK",
  "KWWCWWWWCWWK",
  "KWWWCCCCWWWK",
  "KWWWWWWWWWWK",
  "KKKKKKKKKKKK",
];

export const LOCK = [
  "...KKKKKK...",
  "..KK....KK..",
  "..K......K..",
  "..K......K..",
  "KKKKKKKKKKKK",
  "KYYYYYYYYYYK",
  "KYYYYKKYYYYK",
  "KYYYYKKYYYYK",
  "KYYYYYKYYYYK",
  "KYYYYYYYYYYK",
  "KKKKKKKKKKKK",
];

export const CARD = [
  "KKKKKKKKKKKKKK",
  "KBBBBBBBBBBBBK",
  "KKKKKKKKKKKKKK",
  "KBBBBBBBBBBBBK",
  "KBYYBBBBBBBBBK",
  "KBYYBBBBBBBBBK",
  "KBBBBBBWWWWBBK",
  "KBBBBBBBBBBBBK",
  "KKKKKKKKKKKKKK",
];

export const KEY = [
  ".KKKK.........",
  "KYYYYK........",
  "KYKKYKKKKKKKKK",
  "KYKKYYYYYYYYYK",
  "KYYYYKKKKYKYKK",
  ".KKKK....K.K..",
];

export const WALLET = [
  "..KKKKKKKKKKK.",
  ".KBBBBBBBBBBBK",
  "KKKKKKKKKKKKKK",
  "KGGGGGGGGGGGGK",
  "KGGGGGGGGKKKKK",
  "KGGGGGGGGKYYYK",
  "KGGGGGGGGKYYYK",
  "KGGGGGGGGKKKKK",
  "KGGGGGGGGGGGGK",
  "KKKKKKKKKKKKKK",
];

export const SHIELD = [
  "KKKKKKKKKKKK",
  "KSSSSSSSSSSK",
  "KSSSSSSSSLSK",
  "KSSSSSSSLLSK",
  "KSLSSSSLLSSK",
  "KSLLSSLLSSSK",
  "KSSLLLLSSSSK",
  "KSSSLLSSSSSK",
  ".KSSSSSSSSK.",
  "..KSSSSSSK..",
  "...KSSSSK...",
  "....KKKK....",
];

/** 5×7 pixel font for the voxel titles. */
export const GLYPHS: Record<string, string[]> = {
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  x: [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
};
