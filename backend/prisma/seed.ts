// prisma/seed.ts
// Seeds the database with demo users and default game settings.
// Run with: npm run db:seed

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── Admin user ──────────────────────────────
  const adminHash = await bcrypt.hash('Admin123!', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@casino.local' },
    update: {},
    create: {
      email: 'admin@casino.local',
      username: 'admin',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });
  await prisma.wallet.upsert({
    where: { userId: admin.id },
    update: {},
    create: { userId: admin.id, balance: BigInt(999_999) },
  });
  console.log('✅ Admin:  admin@casino.local  /  Admin123!');

  // ── Demo player ─────────────────────────────
  const playerHash = await bcrypt.hash('Player123!', 12);
  const player = await prisma.user.upsert({
    where: { email: 'player@casino.local' },
    update: {},
    create: {
      email: 'player@casino.local',
      username: 'demo_player',
      passwordHash: playerHash,
      role: 'PLAYER',
    },
  });
  await prisma.wallet.upsert({
    where: { userId: player.id },
    update: {},
    create: { userId: player.id, balance: BigInt(1_000) },
  });
  console.log('✅ Player: player@casino.local /  Player123!');

  // ── Default game settings ────────────────────
  // These values are loaded by the GameUseCases when no DB override exists.
  // Change them here or via the admin panel at runtime.
  const defaults = [
    // ── Win rates (probability of winning a round, 0.0–1.0) ──
    { key: 'game.slot.winRate',      value: '0.30'  }, // 30% → ~1 in 3 spins wins
    { key: 'game.dice.winRate',      value: '0.48'  }, // 48% → near-even odds
    { key: 'game.coinflip.winRate',  value: '0.47'  }, // 47% → slight house edge

    // ── RTP: multiplier on payouts (0.5–1.0) ──
    // e.g. rtp=0.92 means long-run payback is 92% of total wagered
    { key: 'game.slot.rtp',          value: '0.92'  },
    { key: 'game.dice.rtp',          value: '0.95'  },
    { key: 'game.coinflip.rtp',      value: '0.97'  },
    { key: 'game.roulette.rtp',      value: '0.973' }, // European roulette natural RTP
  ];

  for (const s of defaults) {
    await prisma.adminSettings.upsert({
      where: { key: s.key },
      update: {},
      create: { key: s.key, value: s.value, updatedBy: admin.id },
    });
  }
  console.log('✅ Default game settings seeded');
  console.log('');
  console.log('🎰 Seed complete! Start with: npm run dev');
}

main()
  .catch((err) => { console.error('Seed failed:', err); process.exit(1); })
  .finally(() => prisma.$disconnect());
