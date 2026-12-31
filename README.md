# Vibe — Telegram social platform starter

Starter monorepo for a Telegram bot + Telegram Mini App. It includes:
- React/Vite Mini App shell with switchable themes
- Age-range preference helper with strict minor/adult separation
- NestJS API skeleton
- grammY Telegram bot skeleton
- Prisma/PostgreSQL schema

## Safety rule implemented
Age preferences are adjustable, but never override the safety boundary:
- Under-18 users can only discover other under-18 users.
- Adult users (18+) can only discover other adults.
- For minors, the default range is a narrow age window (±2 years); users may narrow it further, but cannot expand beyond the minor age group.
- Adult preferences are adjustable within 18+ only.
This is a product-safety rule, not legal advice. Before launch, obtain a privacy/safeguarding review and implement robust age assurance, moderation, reporting, and deletion workflows.

## Requirements
- Node.js 20+
- PostgreSQL 15+
- Telegram bot token from BotFather

## Run the Mini App
```bash
cd apps/miniapp
npm install
npm run dev
```

## Run the API skeleton
```bash
cd apps/api
npm install
npm run start:dev
```

## Run the bot skeleton
```bash
cd apps/bot
npm install
npm run dev
```

The API and bot are scaffolds: production auth, database migrations, media pipeline, moderation, and age assurance are not yet implemented.
