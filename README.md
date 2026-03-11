# ShipSafe

**From vibe code to production in one click.**

ShipSafe scans your AI-generated code for security issues, exposed secrets, and dangerous architecture patterns — then fixes them automatically.

---

## Quick Start

```bash
# 1. Clone
git clone https://github.com/your-user/shipsafe.git
cd shipsafe

# 2. Install dependencies
pnpm install

# 3. Set up environment
cp .env.example .env.local
# Fill in your keys

# 4. Start local services (PostgreSQL + Redis)
docker-compose up -d

# 5. Run migrations
pnpm db:migrate

# 6. Start development
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Architecture

```
shipsafe/
├── apps/web/                # Next.js 14 — Frontend + API
│   ├── app/                 # App Router pages & API routes
│   ├── components/          # React components
│   └── lib/                 # Supabase, GitHub, Stripe helpers
├── packages/
│   ├── analyzer/            # Core analysis engine (4 layers)
│   │   └── src/
│   │       ├── scanner/     # File scanner, pattern matcher, AST, LLM
│   │       └── fixers/      # Proxy generator, frontend rewriter, env fixer
│   ├── shared/              # Types + constants
│   └── db/                  # PostgreSQL schema + migrations
├── docker-compose.yml       # Local dev stack
└── turbo.json               # Monorepo config
```

## Analysis Pipeline

| Layer | What it does | Speed | Cost |
|-------|-------------|-------|------|
| 1. File Scanner | Structure, framework detection, .env checks | < 1s | Free |
| 2. Pattern Matcher | Regex secrets, API URL detection, entropy | < 5s | Free |
| 3. AST Analyzer | Babel parsing, fetch/axios analysis, context | < 15s | Free |
| 4. LLM Analyzer | Claude contextual architecture review | < 30s | ~$0.15 |

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL (Supabase)
- **Auth**: Supabase Auth + GitHub OAuth
- **Queue**: BullMQ + Redis (Upstash)
- **AI**: Claude API (Sonnet)
- **Payments**: Stripe
- **Deployment**: Vercel

## License

MIT
