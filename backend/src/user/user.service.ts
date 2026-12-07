import { User } from "@prisma/client";
import * as bcrypt from "bcrypt";

import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";

// import { CreateUserDto } from './dto/create-user.dto';
import { RESERVED_HANDLES } from "../common/handles";
import { PrismaService } from "../prisma/prisma.service";
import { CreateUserResponseDto } from "./dto/create-user-response.dto";
import { userToMetadata } from "./dto/user-metadata";
import { UserUpdateResponseDto } from "./dto/user-update-response.dto";
import { CreateUserDto } from "./dto/create-user.dto";

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async disableUser(email: string) {
    const user = await this.findByIdOrFail(email);
    user.isEnabled = false;
    await this.mergeUserData(user);
  }
  async enableUser(email: string) {
    const user = await this.findByIdOrFail(email);
    user.isEnabled = true;
    await this.mergeUserData(user);
  }
  async verifyUser(email: string) {
    const user = await this.findByIdOrFail(email);
    user.isVerified = true;
    await this.mergeUserData(user);
  }

  async findOne(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findMetadataOrFail(email: string) {
    const user = await this.findByIdOrFail(email);
    return userToMetadata(user);
  }

  async updateUserData(
    email: string,
    newAboutMe: string | null | undefined,
    newName: string | null | undefined,
  ): Promise<UserUpdateResponseDto> {
    const user = await this.findByIdOrFail(email);
    if (newAboutMe !== undefined) {
      user.bio = newAboutMe;
    }
    if (newName !== undefined) {
      user.name = newName;
    }
    return await this.mergeUserData(user);
  }

  private async mergeUserData(user: User): Promise<UserUpdateResponseDto> {
    return await this.prisma.user.update({
      where: { email: user.email },
      data: { ...user },
    });
  }
  async changeUserPassword(email:string,newPassword:string) {
    try {
    await this.prisma.user.update({
      where: { email },
      data: { password:bcrypt.hashSync(newPassword,10)},
    });}
    catch (error){
      throw new Error(error)
    }
  }

  private async findByIdOrFail(email: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user === null) {
      throw new NotFoundException(`User with email ${email} not found`);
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

  async createUser(
    dto:CreateUserDto
  ): Promise<CreateUserResponseDto> {
    if ((await this.findOne(dto.email)) !== null) {
      throw new ConflictException("User with the given email already exists");
    }
    return this.prisma.user.create({
      data: {
        email:dto.email,
        handle: await this.availableHandle(dto.email),
        password: bcrypt.hashSync(dto.password, 10),
        name: dto.name ?? '',
        bio: dto.bio ?? '',
        isEnabled: true,
        role: "USER",
      },
    });
  }
}
