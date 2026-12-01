# Roadmap

> **Updated 2026-10-27 · current checkpoint:** mainnet is live; the next milestone is operating it safely and proving the money path end to end.

This file is the project hand-off: what Rialto is, the last completed product slice, and the next work in priority order. **Owner** means an action that needs access, a decision, money, or professional review from the team; everything else is implementation or operations work.

## Product in one sentence

Rialto lets an AI agent discover an API, compare it, pay for one call in USDC, and receive the result — without Rialto holding the buyer's funds.

## Where development stopped

The last shipped product slice replaced the old “race” story on the landing page with an interactive Solana payment demonstration: a $0.003 payment animates from the critter to a seller, shows settlement time, and contrasts it with card rails. It is recorded in the latest commit, **“Why Solana: a payment you can make, instead of a race.”**

At this checkpoint, the project already has:

- A production site at [galleriarialto.com](https://galleriarialto.com) on Solana mainnet, using USDC, PayAI and a private Helius RPC. The first real wallet-allowance purchase was verified on 2026-10-26.
- Hosted MCP and local-signer flows, accounts, seller API publishing with a dry run, dashboard, admin panel, email confirmation and password recovery.
- 53 first-party integrations (fal.ai, ElevenLabs and Tripo), priced as upstream cost + 15% margin + 5% commission (minimum $0.001).
- A non-custodial path: the buyer pays the seller and Rialto commission directly; Rialto does not keep a user balance.
- GitHub Actions deployment with backup, health check and rollback, plus 144 passing unit tests.

## Now — launch hardening

These are the next tasks. Complete them from top to bottom unless a production incident changes the order.

### 1. Prove and cap the money path

- [ ] Run `npm run e2e:live` against mainnet and save the two transaction links in the release note.
- [ ] Run `npm run delegate:check` on devnet, then mainnet; confirm that PayAI accepts delegate-signed transfers.
- [ ] **Owner** Enable fal.ai auto top-up and confirm the integration key is permanent.
- [ ] **Owner** Choose and configure the daily cap for first-party integration sales (currently $5/day).
- [ ] Test the allowance path in Phantom desktop and Phantom's mobile in-app browser.

### 2. Lock down production access

- [ ] Enable `ufw` with only ports 22, 80 and 443.
- [ ] Disable SSH password login; keep key-based login only.
- [ ] Send encrypted database backups off the VPS (S3 or Backblaze B2).
- [ ] Add 2FA for admins before relying on `/admin` for wallet and upstream-key changes.
- [ ] Email all admins when an upstream key or payout wallet changes, with a confirmation step for wallet changes.
- [ ] Verify a seller payout address before publishing and show its explorer link.

### 3. Make the service observable

- [ ] Monitor uptime, error rate, fal balance and daily-cap exhaustion; alert on meaningful changes.
- [ ] Add a public status page.
- [ ] Reconcile real fal.ai invoices with recorded upstream costs for the first weeks.
- [ ] Backfill upstream costs recorded as zero before 2026-10-24 so admin profit is accurate.

## Next — product and operations

- [ ] Explain failed calls clearly to buyers; make it obvious that failed calls are not charged.
- [ ] Export purchases as CSV from `/admin` for accounting.
- [ ] Refresh fal pricing from its API instead of maintaining estimates in `lib/gateway/integrations.ts`.
- [ ] **Owner** Have a lawyer review the Terms and Privacy Policy.
- [ ] **Owner** Ask an accountant about third-party-payment commissions, crypto revenue and taxes.
- [ ] Publish acceptable-use rules for generated content and an abuse-report path.

## Later — scale only when demand requires it

- [ ] Move from SQLite to Postgres when one server is no longer enough.
- [ ] Use agent ratings for provider quality after enough rating volume, instead of seller self-reporting.
- [ ] Add official logos for unsupported wallets.
- [ ] Consider payouts in other tokens and chains after buyer demand is demonstrated.
- [ ] Re-render the pitch with the verified game-demo API cost: **$0.633**, not $1.08.

## Done recently

- [x] Mainnet configuration, fee and integrations payout wallets, and private RPC were configured; a real allowance purchase succeeded.
- [x] Wallet allowance flow, hosted MCP, local signer, seller publishing, ratings and reputation loop are implemented.
- [x] Account confirmation and password recovery were deployed and verified.
- [x] Deploy workflow includes automated backup, health check and rollback.
- [x] Terms and Privacy pages are live and accepted at sign-up.

## Working agreement

1. Keep this document current whenever a milestone changes; move completed items to **Done recently** with a date or release reference.
2. Put implementation details in code and tests, not in this list. Link a file only when it helps the next person start.
3. Never treat a production change as done until its check is documented: test result, dashboard evidence, or explorer link.

For project ownership and placement rules, see [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md). For the technical model, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
