# Project structure

Rialto is one product with three delivery surfaces: the Next.js platform, a local MCP signer, and a separate Remotion video project. This guide is the short answer to “where should this go?”

## Map

```text
app/                  Next.js App Router: pages, layouts, metadata and HTTP routes
  api/                Route handlers grouped by product boundary
  admin/              Operator experience
  app/                Signed-in visual console
  dashboard/          Account management
  demo/               The side-by-side game proof

components/           React UI, grouped by the screen or product capability that owns it
  account/ admin/     Dashboard and operator screens
  agent/ agents/      Decision console and critter editor/avatar
  home/ landing/      Marketing page and its three.js scenes
  demo/               Embedded game and video frame
  primitives/ ui/      Reusable house primitives and generated shadcn primitives
  shell/ site/        Shared navigation, page frames and legal page shell

lib/                  Framework-independent application code and server integrations
  agent/ routing/     Planning, constraints, qualification, scoring and explanations
  auth/ security/     Accounts, sessions, keys, encryption, SSRF and rate limits
  billing/ x402/      Commission math, payment rails, wallet delegation and Solana
  db/ gateway/        Prisma access, seller execution and first-party integrations
  mcp/                Tool schemas, instructions and hosted MCP route helpers
  client/             Browser-only API, SSE, wallet and React hooks

public/               Files served unchanged
  brand/              Logos and brand art
  demo/games/         The two preserved game builds and their assets
  video/              Rendered media used by the site

mcp/                  Local stdio MCP signer entry point
prisma/               Schema and seed data
scripts/              Operational scripts; subfolders identify the target (admin, e2e, x402, video)
tests/                Vitest coverage by capability
deploy/               Docker Compose and one-time server setup
video/                Stand-alone Remotion workspace for pitch and demo films
docs/                 Architecture, operations, credits and contributor-facing project guides
```

## Placement rules

| If you are adding… | Put it in… | Keep in mind |
|---|---|---|
| A page or server endpoint | `app/` | Only `page.tsx`, `layout.tsx` and `route.ts` define public routes. Colocate route-specific helpers in a private `_` directory when they are not reusable. |
| A screen or product UI element | `components/<feature>/` | Group by owner feature, not by HTML element. Promote it to `primitives/` only after it is genuinely reused. |
| A business rule, payment or provider integration | `lib/<domain>/` | Keep it framework-independent where possible and add a focused test. |
| Browser state, wallet integration or API fetching | `lib/client/` | Client-only code belongs here; do not import it into a server route. |
| A game, logo, video or public sample | `public/` | Public files have stable URLs. Do not move the demo games: their preserved paths are part of the proof. |
| A one-off operational action | `scripts/<purpose>/` | Make it non-interactive when practical and document the required environment variables near the script. |
| A cross-cutting technical explanation | `docs/` | Keep the README as the front door; link deeper material from it. |

## Dependency direction

```text
app routes  ──▶  components  ──▶  lib
     │                              ▲
     └──────────────▶  lib  ─────────┘

scripts / mcp  ───────────────────▶  lib
tests          ───────────────────▶  lib, then route or component seams when needed
```

- `app/` orchestrates a request or page; it should not contain business logic that other entry points need.
- `components/` may depend on `lib/client/` and shared types, but payment, database and server secrets stay in `lib/` server domains.
- `lib/` must not import `app/` or `components/`.
- `scripts/` and `mcp/` reuse `lib/`; they do not duplicate payment or policy rules.

## Before opening a pull request

```bash
npm run check     # route types, TypeScript, ESLint and Vitest
npm run build     # production build when routes or configuration changed
```

For the static GitHub Pages surface, also run `npm run build:pages`. For live-payment changes, follow the checks in [ROADMAP.md](../ROADMAP.md) and [DEPLOYMENT.md](DEPLOYMENT.md).
