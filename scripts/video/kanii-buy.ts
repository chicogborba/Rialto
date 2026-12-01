import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { createBuyer, walletSecretFromEnv } from "../../lib/client/buyer";

const out = path.join(process.cwd(), "video/public/kanii");
mkdirSync(path.join(out, "voice"), { recursive: true });

async function main(): Promise<void> {
const buyer = await createBuyer({ baseUrl: process.env.RIALTO_URL ?? "https://galleriarialto.com", rialtoKey: process.env.RIALTO_KEY ?? "", walletSecret: walletSecretFromEnv(), totalLimitUsd: Number(process.env.RIALTO_TOTAL_LIMIT_USD ?? 10) });
const get = async (url: string, file: string) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
};
const speak = async (name: string, provider: string, text: string) => {
  const file = path.join(out, "voice", `${name}.mp3`);
  if (existsSync(file)) return;
  const r = await buyer.execute({ goal: `Fale: "${text}"`, capability: "audio.speech", provider, budgetUsd: 0.1 });
  const f = (r.result as { final: { audio: string } }).final;
  if (f.audio.startsWith("http")) await get(f.audio, file);
  else writeFileSync(file, Buffer.from(f.audio, "base64"));
  console.log("ok", name, r.totalCostUsd);
};

const LINES = [
  "Oi! Eu sou a Kanii.",
  "Olha só: eu sou feita de poucas peças, que se encaixam fácil.",
  "Meu assento se curva como uma carapaça, forte, pra proteger as descobertas de quem senta em mim.",
  "E dá até pra pendurar a mochila!",
  "Kanii. Imaginação, afeto e descoberta.",
];
const LINES2 = [
  "Oi! A gente é a Kanii. Móveis pra quem tem imaginação.",
  "Aqui, guardar não é uma regra. É a última etapa da brincadeira.",
  "Esta é a mesa. Tampo laranja de cantos arredondados, e uma base de duas peças que se encaixam em cruz.",
  "Peças pensadas pra facilitar a fabricação, com encaixe fácil e resistente.",
  "Agora, a cadeira. O assento se curva igual uma carapaça, com a técnica kerf bending, pra proteger e acolher as descobertas de quem senta.",
  "E dá pra pendurar a mochila no encosto.",
  "Kanii vem de kani, caranguejo em japonês: um abraço protetor que cuida do espaço e dos sonhos da criança.",
  "Kanii. Imaginação, afeto e descoberta.",
];
const mode = process.argv[2];
if (mode === "v2") {
  const q = LINES2.map((t, i) => () => speak(`v${i + 1}`, "ElevenLabs v4 Turbo", t));
  for (const [name, prompt] of [["whoosh", "a soft airy whoosh, short"], ["pop", "a cute bubble pop, very short"], ["click", "a wooden click, two wood pieces snapping, short"]] as const) {
    q.push(async () => {
      const f = path.join(out, `${name}.mp3`);
      if (existsSync(f)) return;
      const r = await buyer.execute({ goal: prompt, capability: "audio.sfx", provider: "ElevenLabs Sound Effects", budgetUsd: 0.1 });
      const fin = (r.result as { final: { audio: string } }).final;
      if (fin.audio.startsWith("http")) await get(fin.audio, f);
      else writeFileSync(f, Buffer.from(fin.audio, "base64"));
      console.log("ok", name, r.totalCostUsd);
    });
  }
  const w = [...q];
  await Promise.all([0, 1].map(async () => { for (let j = w.shift(); j; j = w.shift()) { try { await j(); } catch (e) { console.error("FAIL", String(e).slice(0, 200)); } } }));
}
if (mode === "all") {
  const jobs: (() => Promise<void>)[] = LINES.map((t, i) => () => speak(`l${i + 1}`, "ElevenLabs v4 Turbo", t));
  jobs.push(async () => {
    const f = path.join(out, "music.mp3");
    if (existsSync(f)) return;
    const r = await buyer.execute({ goal: "Playful warm product-showcase jingle for children's furniture, marimba, ukulele, soft hand claps, light bouncy beat, cheerful and gentle, instrumental, 30 seconds", capability: "audio.music", provider: "Google Lyria 3.5", budgetUsd: 0.3 });
    await get(String((r.result as { final: { audio: string } }).final.audio), f);
    console.log("ok music", r.totalCostUsd);
  });
  for (const [name, prompt] of [["snap", "two wooden furniture pieces snapping together, a satisfying clunk click, short"], ["whoosh", "a soft airy whoosh of an object flying through the air, short"]] as const) {
    jobs.push(async () => {
      const f = path.join(out, `${name}.mp3`);
      if (existsSync(f)) return;
      const r = await buyer.execute({ goal: prompt, capability: "audio.sfx", provider: "Sonilo Sound Effects", budgetUsd: 0.1 });
      const fin = (r.result as { final: { audio: string } }).final;
      if (fin.audio.startsWith("http")) await get(fin.audio, f);
      else writeFileSync(f, Buffer.from(fin.audio, "base64"));
      console.log("ok", name, r.totalCostUsd);
    });
  }
  // two at a time
  const q = [...jobs];
  await Promise.all([0, 1].map(async () => { for (let j = q.shift(); j; j = q.shift()) { try { await j(); } catch (e) { console.error("FAIL", String(e).slice(0, 200)); } } }));
}
if (mode === "test") {
  const t = "Oi! Eu sou a Kanii. Olha só, eu sou feita de poucas peças, que se encaixam fácil.";
  await Promise.all([speak("test-xai", "xAI Voice", t), speak("test-v4", "ElevenLabs v4 Turbo", t)]);
}
}
main().catch((e) => { console.error(e); process.exit(1); });
