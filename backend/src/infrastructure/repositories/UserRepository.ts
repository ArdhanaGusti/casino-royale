// src/infrastructure/repositories/UserRepository.ts

import { PrismaClient } from '@prisma/client';
import { User } from '../../domain/entities/User';
import { IUserRepository, CreateUserData } from '../../domain/repositories/IUserRepository';

export class UserRepository implements IUserRepository {
  constructor(private readonly db: PrismaClient) {}

  private map(raw: any): User {
    return new User({
      id: raw.id,
      email: raw.email,
      username: raw.username,
      passwordHash: raw.passwordHash,
      googleId: raw.googleId,
      role: raw.role,
      isBanned: raw.isBanned,
      banReason: raw.banReason,
      avatar: raw.avatar,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    });
  }

  async findById(id: string): Promise<User | null> {
    const raw = await this.db.user.findUnique({ where: { id } });
    return raw ? this.map(raw) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const raw = await this.db.user.findUnique({ where: { email } });
    return raw ? this.map(raw) : null;
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    const raw = await this.db.user.findUnique({ where: { googleId } });
    return raw ? this.map(raw) : null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const raw = await this.db.user.findUnique({ where: { username } });
    return raw ? this.map(raw) : null;
  }

  async create(data: CreateUserData): Promise<User> {
    const raw = await this.db.user.create({
      data: {
        email: data.email,
        username: data.username,
        passwordHash: data.passwordHash,
        googleId: data.googleId,
        avatar: data.avatar,
      },
    });
    return this.map(raw);
  }

  async update(id: string, data: any): Promise<User> {
    const raw = await this.db.user.update({ where: { id }, data });
    return this.map(raw);
  }

  async findAll(page: number, limit: number): Promise<{ users: User[]; total: number }> {
    const skip = (page - 1) * limit;
    const [raws, total] = await Promise.all([
      this.db.user.findMany({ skip, take: limit, orderBy: { createdAt: 'desc' } }),
      this.db.user.count(),
    ]);
    return { users: raws.map(r => this.map(r)), total };
  }
}
