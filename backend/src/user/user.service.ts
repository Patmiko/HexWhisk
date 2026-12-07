import type { User } from "@prisma/client";
import * as bcrypt from "bcrypt";

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { RESERVED_HANDLES } from "../common/handles";
import { PrismaService } from "../prisma/prisma.service";
import type { UserMetadata } from "./dto/user-metadata";
import { userToMetadata } from "./dto/user-metadata";
import type { UserUpdateResponseDto } from "./dto/user-update-response.dto";

const BCRYPT_ROUNDS = 10;

export interface NewAccount {
  email: string;
  password: string;
  name?: string;
  bio?: string;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Account storage. Every update writes only the columns it changes, so two requests
 * running at the same time can't undo each other (e.g. a profile edit re-enabling a disabled account).
 */
@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email: normalizeEmail(email) } });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findMetadataOrFail(email: string): Promise<UserMetadata> {
    return userToMetadata(await this.findByEmailOrFail(email));
  }

  async createUser(account: NewAccount): Promise<User> {
    const email = normalizeEmail(account.email);
    if ((await this.findOne(email)) !== null) {
      throw new ConflictException("An account with this email already exists");
    }
    return this.prisma.user.create({
      data: {
        email,
        handle: await this.availableHandle(email),
        password: await bcrypt.hash(account.password, BCRYPT_ROUNDS),
        name: account.name ?? "",
        bio: account.bio ?? "",
        isEnabled: true,
        role: "USER",
      },
    });
  }

  /** Someone registered again before verifying: take the new password and details, invalidate old links. */
  async replaceUnverifiedAccount(id: string, account: NewAccount): Promise<User> {
    return this.prisma.user.update({
      where: { id, isVerified: false },
      data: {
        password: await bcrypt.hash(account.password, BCRYPT_ROUNDS),
        name: account.name,
        bio: account.bio,
        tokenVersion: { increment: 1 },
      },
    });
  }

  /** Returns false when no such account exists. */
  async markVerified(id: string): Promise<boolean> {
    const { count } = await this.prisma.user.updateMany({
      where: { id },
      data: { isVerified: true },
    });
    return count > 0;
  }

  /** Also verifies the email (the reset link proves it) and logs out every device. */
  async changePassword(id: string, newPassword: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: {
        password: await bcrypt.hash(newPassword, BCRYPT_ROUNDS),
        isVerified: true,
        tokenVersion: { increment: 1 },
      },
    });
  }

  /**
   * Staff can disable normal users; only admins can disable moderators; nobody can disable
   * an admin or their own account. Disabling also ends every session of that account.
   */
  async disableUser(actor: UserMetadata, email: string): Promise<void> {
    const target = await this.findByEmailOrFail(email);
    if (target.id === actor.id) {
      throw new BadRequestException("You can't disable your own account");
    }
    if (target.role === "ADMIN") {
      throw new ForbiddenException("Admin accounts can't be disabled");
    }
    if (target.role === "MODERATOR" && actor.role !== "ADMIN") {
      throw new ForbiddenException("Only admins can disable moderators");
    }
    await this.prisma.user.update({
      where: { id: target.id },
      data: { isEnabled: false, tokenVersion: { increment: 1 } },
    });
  }

  async enableUser(email: string): Promise<void> {
    const target = await this.findByEmailOrFail(email);
    await this.prisma.user.update({ where: { id: target.id }, data: { isEnabled: true } });
  }

  async updateUserData(
    email: string,
    bio: string | null | undefined,
    name: string | null | undefined,
  ): Promise<UserUpdateResponseDto> {
    const target = await this.findByEmailOrFail(email);
    return this.prisma.user.update({
      where: { id: target.id },
      data: { bio, name },
      select: { email: true, name: true, bio: true },
    });
  }

  private async findByEmailOrFail(email: string): Promise<User> {
    const user = await this.findOne(email);
    if (user === null) {
      throw new NotFoundException(`No account with email ${normalizeEmail(email)}`);
    }
    return user;
  }

  /** A unique starting handle from the email, e.g. "mika.moon@x.com" -> "mika.moon" or "mika.moon2". */
  private async availableHandle(email: string): Promise<string> {
    const local = email.split("@")[0].toLowerCase().replaceAll(/[^a-z0-9._]/gu, "");
    const base = (local.length >= 3 ? local : `cook${local}`).slice(0, 26);
    let candidate = base;
    let suffix = 2;
    while (
      RESERVED_HANDLES.has(candidate) ||
      (await this.prisma.user.findUnique({ where: { handle: candidate } })) !== null
    ) {
      candidate = `${base}${String(suffix)}`;
      suffix += 1;
    }
    return candidate;
  }
}
