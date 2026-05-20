// src/domain/repositories/IUserRepository.ts
import { User } from '../entities/User';

export interface CreateUserData {
  email: string;
  username: string;
  passwordHash?: string;
  googleId?: string;
  avatar?: string;
}

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByGoogleId(googleId: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  create(data: CreateUserData): Promise<User>;
  update(id: string, data: Partial<CreateUserData & { isBanned: boolean; banReason: string | null }>): Promise<User>;
  findAll(page: number, limit: number): Promise<{ users: User[]; total: number }>;
}
