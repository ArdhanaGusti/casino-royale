# 🎰 Royal Casino Platform

Full-stack online casino mini-games platform. Clean architecture. TypeScript throughout.

```
casino-platform/
├── backend/     ← Node.js + Express + TypeScript (the only backend)
└── frontend/    ← React + Vite + TypeScript
```

---

## 🚀 Quick Start

### 1. Prerequisites
- Node.js 18+
- MySQL 5.7.8+

### 2. Create the database
```sql
CREATE DATABASE casino_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Backend setup
```bash
cd backend
npm install
cp .env.example .env          # fill in DATABASE_URL, JWT_SECRET
npm run db:migrate             # create tables
npm run db:generate            # generate Prisma client
npm run db:seed                # seed demo users + settings
npm run dev                    # start on port 3001
```

### 4. Frontend setup
```bash
cd frontend
npm install
npm run dev                    # start on port 5173 (proxies /api → 3001)
```

---

## 🔑 Demo Accounts (after seeding)

| Role   | Email                  | Password    |
|--------|------------------------|-------------|
| Player | player@casino.local    | Player123!  |
| Admin  | admin@casino.local     | Admin123!   |

---

## 📁 Backend Structure

```
backend/
├── prisma/
│   ├── schema.prisma          ← MySQL schema
│   └── seed.ts                ← Demo data seeder
├── src/
│   ├── config/
│   │   └── app.config.ts      ← All env vars (game settings, JWT, DB)
│   ├── domain/                ← Pure business logic — no framework deps
│   │   ├── entities/          ← User, Wallet, GameHistory
│   │   ├── repositories/      ← Interface contracts (IUserRepository, etc.)
│   │   └── services/
│   │       └── GameEngine.ts  ← ⭐ All RNG & win probability logic
│   ├── application/
│   │   └── usecases/          ← AuthUseCases, WalletUseCases, GameUseCases, AdminUseCases
│   ├── infrastructure/
│   │   ├── database/
│   │   │   └── prisma.client.ts
│   │   └── repositories/      ← Prisma implementations of domain interfaces
│   ├── presentation/
│   │   ├── middleware/        ← auth.middleware.ts, error.middleware.ts
│   │   └── routes/            ← auth, wallet, game, admin, profile routes
│   └── index.ts               ← App bootstrap + dependency injection
└── package.json
```

## 📁 Frontend Structure

```
frontend/
├── src/
│   ├── components/
│   │   └── layout/Layout.tsx  ← Sidebar + nav
│   ├── pages/
│   │   ├── games/             ← SlotMachinePage, DiceRollPage, CoinFlipPage, RoulettePage
│   │   ├── DashboardPage.tsx
│   │   ├── ProfilePage.tsx
│   │   ├── AdminPage.tsx
│   │   ├── LoginPage.tsx
│   │   └── RegisterPage.tsx
│   ├── services/
│   │   └── api.ts             ← Typed Axios client for all backend endpoints
│   ├── stores/
│   │   └── index.ts           ← Zustand stores: useAuthStore, useWalletStore
│   └── App.tsx                ← Router + route guards
├── tailwind.config.js
├── vite.config.ts
└── tsconfig.json
```

---

## 🎮 Modifying Win Rates

**Option 1 — Admin Panel (no restart):**
Go to `/admin` → Settings → change any win rate or RTP value.

**Option 2 — Environment (requires restart):**
```env
# backend/.env
SLOT_WIN_RATE=0.35      # was 0.30 → now 35% chance of winning per spin
COINFLIP_WIN_RATE=0.50  # fair 50/50 coin
```

**Option 3 — Code (`backend/src/domain/services/GameEngine.ts`):**
Each game function has a clearly-marked comment block explaining:
- Where the win decision is made
- How the payout multiplier is calculated
- What to change for different house edges

---

## 🔌 API Reference

All endpoints return `{ success: boolean, data: T }` or `{ success: false, error: { code, message } }`.

### Auth
| Method | Endpoint               | Auth | Body                                   |
|--------|------------------------|------|----------------------------------------|
| POST   | /api/auth/register     | No   | `{email, username, password}`          |
| POST   | /api/auth/login        | No   | `{email, password}`                    |
| POST   | /api/auth/refresh      | No   | `{refreshToken}`                       |
| POST   | /api/auth/logout       | No   | `{refreshToken}`                       |
| GET    | /api/auth/google       | No   | —  (redirects to Google)              |

### Wallet
| Method | Endpoint                      | Auth |
|--------|-------------------------------|------|
| GET    | /api/wallet                   | Yes  |
| POST   | /api/wallet/daily-bonus       | Yes  |
| GET    | /api/wallet/transactions      | Yes  |

### Games
| Method | Endpoint           | Body                                            |
|--------|--------------------|--------------------------------------------------|
| POST   | /api/games/slot    | `{betAmount}`                                    |
| POST   | /api/games/dice    | `{betAmount, playerChoice: 1–6}`                |
| POST   | /api/games/coinflip| `{betAmount, playerChoice: "HEADS"\|"TAILS"}`  |
| POST   | /api/games/roulette| `{betAmount, betType, betValue}`                |
| GET    | /api/games/history | `?page=1&limit=20`                              |

### Admin (ADMIN role required)
| Method | Endpoint                            | Body                       |
|--------|-------------------------------------|----------------------------|
| GET    | /api/admin/users                    | —                          |
| POST   | /api/admin/users/:id/ban            | `{reason}`                 |
| POST   | /api/admin/users/:id/unban          | —                          |
| POST   | /api/admin/users/:id/adjust-balance | `{amount, reason}`         |
| GET    | /api/admin/settings                 | —                          |
| PUT    | /api/admin/settings                 | `{key, value}`             |
| GET    | /api/admin/transactions             | `?page=1&limit=20`         |

### Profile
| Method | Endpoint         | Body                        |
|--------|------------------|-----------------------------|
| GET    | /api/profile/me  | —                           |
| PUT    | /api/profile/me  | `{username?, avatar?}`      |
