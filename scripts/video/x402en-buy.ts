import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { createBuyer, walletSecretFromEnv } from "../../lib/client/buyer";

/** Narration for the x402 explainer: one ElevenLabs clip per line, with per-character timings. */
const LINES: [string, string][] = [
  ["a", "The web has had a status code for payments since 1997. 402: Payment Required. Almost nobody used it."],
  ["b", "x402 finally does. It puts the payment inside the request."],
  ["c", "Here's how. An agent asks an API for something."],
  ["d", "The API answers 402, with a price, a token, and where to pay."],
  ["e", "The agent signs a USDC payment, and sends the request again."],
  ["f", "The payment is checked, settled on chain, and the answer comes back. 200."],
  ["g", "No sign-up. No API key. No monthly plan."],
  ["h", "Just cents per call, settled in seconds. Made for agents."],
  ["i", "On Rialto, every purchase works like this: your wallet pays the seller directly."],
  ["j", "x402. Payments, built into the web."],
];

async function main(): Promise<void> {
  const out = path.join(process.cwd(), "video/public/x402en");
  mkdirSync(out, { recursive: true });
  const buyer = await createBuyer({ baseUrl: process.env.RIALTO_URL ?? "https://galleriarialto.com", rialtoKey: process.env.RIALTO_KEY ?? "", walletSecret: walletSecretFromEnv(), totalLimitUsd: Number(process.env.RIALTO_TOTAL_LIMIT_USD ?? 10) });
  const q = LINES.map(([id, text]) => async () => {
    if (existsSync(path.join(out, `${id}.mp3`))) return;
    const r = await buyer.execute({ goal: `Say: "${text}"`, capability: "audio.speech", provider: "ElevenLabs Voice", budgetUsd: 0.2 });
    const f = (r.result as { final: { audio: string; alignment: unknown } }).final;
    writeFileSync(path.join(out, `${id}.mp3`), Buffer.from(f.audio, "base64"));
    writeFileSync(path.join(out, `${id}.json`), JSON.stringify({ text, alignment: f.alignment }));
    console.log("ok", id, r.totalCostUsd);
  });
  await Promise.all([0, 1].map(async () => { for (let j = q.shift(); j; j = q.shift()) { try { await j(); } catch (e) { console.error("FAIL", String(e).slice(0, 200)); } } }));
}
main().catch((e) => { console.error(e); process.exit(1); });
