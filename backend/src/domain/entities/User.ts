// src/domain/entities/User.ts
// Pure domain entity — no framework dependencies
// This represents the core business concept of a User

export type UserRole = 'PLAYER' | 'ADMIN';

export interface UserProps {
  id: string;
  email: string;
  username: string;
  passwordHash?: string | null;
  googleId?: string | null;
  role: UserRole;
  isBanned: boolean;
  banReason?: string | null;
  avatar?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class User {
  readonly id: string;
  readonly email: string;
  readonly username: string;
  readonly passwordHash: string | null;
  readonly googleId: string | null;
  readonly role: UserRole;
  readonly isBanned: boolean;
  readonly banReason: string | null;
  readonly avatar: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: UserProps) {
    this.id = props.id;
    this.email = props.email;
    this.username = props.username;
    this.passwordHash = props.passwordHash ?? null;
    this.googleId = props.googleId ?? null;
    this.role = props.role;
    this.isBanned = props.isBanned;
    this.banReason = props.banReason ?? null;
    this.avatar = props.avatar ?? null;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  isAdmin(): boolean {
    return this.role === 'ADMIN';
  }

  canPlay(): boolean {
    return !this.isBanned;
  }

  toPublicProfile() {
    return {
      id: this.id,
      email: this.email,
      username: this.username,
      role: this.role,
      avatar: this.avatar,
      createdAt: this.createdAt,
    };
  }
}
