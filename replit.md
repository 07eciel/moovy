# MOOVY

A modern mobile app (Expo/React Native) for navigating SOTRACO bus lines in Burkina Faso — browse lines by city, search stops, view schedules, and contribute corrections.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/mobile run dev` — Expo dev server (mobile + web)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks from OpenAPI spec (then fix `lib/api-zod/src/index.ts` to `export * from "./generated/api"`)
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` (Postgres), `SESSION_SECRET` (JWT signing)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + Drizzle ORM + PostgreSQL
- Mobile: Expo 54, Expo Router, React Query, Inter font
- Validation: Zod, drizzle-zod, Orval (OpenAPI codegen)
- Auth: JWT (jsonwebtoken) + bcryptjs, stored in AsyncStorage

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for the API contract
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks
- `lib/api-zod/src/generated/api.ts` — generated Zod schemas (import as `@workspace/api-zod`)
- `lib/db/src/schema/` — Drizzle schema (users, cities, lignes/arrets/horaires, contributions)
- `artifacts/api-server/src/` — Express routes, auth middleware, seed script
- `artifacts/mobile/app/` — Expo Router screens (`(tabs)/`, `line/`, `city/`, `auth/`, `admin/`)
- `artifacts/mobile/constants/colors.ts` — MOOVY design tokens (green #16A34A, yellow #FACC15)

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval generates React Query hooks + Zod validators; both server and client use these schemas
- JWT stored in AsyncStorage (mobile); `setAuthTokenGetter` wires it into every API call via `@workspace/api-client-react`
- Seed runs at server startup (skipped if DB non-empty); seeds all SOTRACO data + admin account
- DB seeded from hard-coded SOTRACO JSON: Ouagadougou (17 lignes), Bobo Dioulasso (5), Koudougou (3), Ouahigouya (3)
- Schedules: 05:00–22:00 every hour (18 departures per line)
- `lib/api-zod/src/index.ts` must stay as `export * from "./generated/api"` — orval overwrites it on codegen

## Product

- **Public browsing**: view all cities, lines, stops, and schedules without login
- **Search**: find lines by number, name, or stop name
- **Auth**: register/login with JWT, role-based (user vs admin)
- **Contributions**: anyone can submit corrections/additions (admin approval flow)
- **Admin panel**: approve/reject contributions, CRUD lines and cities
- **Next bus badge**: live countdown to the next departure

## User preferences

- Design: Apple-style Bento UI, 2026 aesthetic
- Brand: green (#16A34A) primary, yellow (#FACC15) accent
- Language: French throughout the UI
- Admin credentials: admin@moovy.bf / Admin@2026!

## Gotchas

- Always fix `lib/api-zod/src/index.ts` after running orval codegen (orval overwrites it)
- Run `pnpm --filter @workspace/db run push` after schema changes before starting server
- The mobile app uses `EXPO_PUBLIC_DOMAIN` env var to set the API base URL via `setBaseUrl`
- `cookieParser` and `cors({ origin: true })` required for cross-origin requests from Expo web

## Pointers

- `pnpm-workspace` skill: monorepo structure, TypeScript setup
- `expo` skill: Expo conventions, mobile patterns
- `react-vite` skill: if adding a web artifact
