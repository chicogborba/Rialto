import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createBuyer, walletSecretFromEnv } from "../../lib/client/buyer";

/** Vertical x402 explainer: narration (ElevenLabs v4 Turbo), a chiptune bed and three 8-bit effects. */
const LINES: [string, string][] = [
  ["l0", "What is x402? It's an open payment protocol that lets anyone, human or AI, pay for an API inside a normal web request."],
  ["l1", "Your AI agent needs data. But the API wants an account, a credit card, and an API key."],
  ["l2", "x402 replaces all of that with one HTTP status code. 402: Payment Required."],
  ["l3", "Step one. The client calls the endpoint, like any normal request."],
  ["l4", "Step two. The server replies 402, with a JSON body: the amount, the token, the network, and the address to pay."],
  ["l5", "Step three. The client signs a USDC transfer with its wallet, and retries, with the signature in the X-PAYMENT header."],
  ["l6", "Step four. A facilitator verifies the signature, and settles the transfer on chain."],
  ["l7", "On Solana, that's one block. About four hundred milliseconds, for a fraction of a cent."],
  ["l8", "Step five. The server returns 200, with the data, and the transaction hash."],
  ["l9", "No accounts. No keys. Just HTTP and a wallet. That's x402."],
];
const SFX: [string, string][] = [
  ["coin", "8-bit retro video game coin pickup sound, short bright chime"],
  ["blip", "8-bit retro video game menu confirm blip, very short"],
  ["deny", "8-bit retro video game error buzz, short low beep"],
];

async function main(): Promise<void> {
  const out = path.join(process.cwd(), "video/public/x402v");
  mkdirSync(out, { recursive: true });
  const buyer = await createBuyer({ baseUrl: process.env.RIALTO_URL ?? "https://galleriarialto.com", rialtoKey: process.env.RIALTO_KEY ?? "", walletSecret: walletSecretFromEnv(), totalLimitUsd: Number(process.env.RIALTO_TOTAL_LIMIT_USD ?? 10) });
  const get = async (url: string, file: string) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
    if (!res.ok) throw new Error(`${url} → ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  };
  const save = async (audio: string, file: string) => (audio.startsWith("http") ? get(audio, file) : writeFileSync(file, Buffer.from(audio, "base64")));
  const jobs: (() => Promise<void>)[] = [];
  for (const [id, text] of LINES) {
    jobs.push(async () => {
      const file = path.join(out, `${id}.mp3`);
      if (existsSync(file)) return;
      const r = await buyer.execute({ goal: `Say: "${text}"`, capability: "audio.speech", provider: "ElevenLabs v4 Turbo", budgetUsd: 0.1 });
      await save((r.result as { final: { audio: string } }).final.audio, file);
      console.log("ok", id, r.totalCostUsd);
    });
  }
  jobs.push(async () => {
    const file = path.join(out, "music.mp3");
    if (existsSync(file)) return;
    const r = await buyer.execute({ goal: "Upbeat modern chiptune for a tech explainer, 8-bit square wave arpeggios over a clean electronic beat, confident and focused, 120 bpm, instrumental, loopable", capability: "audio.music", provider: "Google Lyria 3.5", budgetUsd: 0.3 });
    await save((r.result as { final: { audio: string } }).final.audio, file);
    console.log("ok music", r.totalCostUsd);
  });
  for (const [id, prompt] of SFX) {
    jobs.push(async () => {
      const file = path.join(out, `${id}.mp3`);
      if (existsSync(file)) return;
      const r = await buyer.execute({ goal: prompt, capability: "audio.sfx", provider: "ElevenLabs Sound Effects", budgetUsd: 0.1 });
      await save((r.result as { final: { audio: string } }).final.audio, file);
      console.log("ok", id, r.totalCostUsd);
    });
  }
  await Promise.all([0, 1].map(async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { try { await j(); } catch (e) { console.error("FAIL", String(e).slice(0, 200)); } } }));
}
main().catch((e) => { console.error(e); process.exit(1); });
