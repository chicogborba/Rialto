import { SCENE_FRAMES, TOTAL, SENTENCES } from "../src/aula/timing";
console.log("sentences", SENTENCES.length, "total", TOTAL, (TOTAL / 30).toFixed(1) + "s");
for (const [k, [a, b]] of Object.entries(SCENE_FRAMES)) console.log(k, a, b, "mid", Math.round((a + b) / 2), "late", Math.round(a + (b - a) * 0.85));
