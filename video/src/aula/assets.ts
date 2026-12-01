/**
 * Which optional assets exist in public/aula. They are bought from Rialto by scripts/video/aula-buy.ts;
 * set a flag when the file is there so a missing one never breaks a render.
 */
export const ASSETS = {
  /** public/aula/paper.png */
  paper: true,
  /** public/aula/music.mp3 */
  music: true,
} as const;
