// src/infrastructure/database/prisma.client.ts
// Singleton Prisma client — reused across all repositories
//
// MySQL connection notes:
//   - Prisma uses its own connection pool managed by the Rust query engine.
//   - To configure pool size, append query params to DATABASE_URL:
//       mysql://user:pass@host:3306/db?connection_limit=10&pool_timeout=20
//   - For SSL (production), add: &sslaccept=strict or &sslcert=/path/to/cert
//   - MySQL requires utf8mb4 charset for full Unicode support (emoji, etc.).
//     Create your database with:
//       CREATE DATABASE casino_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

import { PrismaClient } from '@prisma/client';

declare global {
  // Prevent multiple instances in development (hot reload)
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  global.__prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}
