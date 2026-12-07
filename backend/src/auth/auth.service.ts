import type { User } from "@prisma/client";
import * as bcrypt from "bcrypt";

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";

import { EmailService } from "../email/email.service";
import { UserService } from "../user/user.service";
import { AuthTokenService } from "./auth-token.service";
import type { LoginResponseDto } from "./dto/login-response.dto";
import type { MessageResponseDto } from "./dto/message-response.dto";
import type { RegisterDto } from "./dto/register.dto";

export const VERIFICATION_SENT = "The verification email has been sent. Please check your mailbox.";
export const VERIFICATION_RESENT = "If that account still needs verifying, a new link has been sent.";
export const RESET_LINK_SENT = "If that email exists, a link has been sent.";
export const EMAIL_VERIFIED = "Email verified successfully";
export const PASSWORD_UPDATED = "Password updated successfully";

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly userService: UserService,
    private readonly tokens: AuthTokenService,
    private readonly mail: EmailService,
  ) {}

  async signIn(email: string, password: string): Promise<LoginResponseDto> {
    const user = await this.userService.findOne(email);
    const passwordMatches =
      user !== null && (await bcrypt.compare(password, user.password).catch(() => false));
    if (user === null || !passwordMatches) {
      throw new UnauthorizedException("Invalid email or password");
    }
    if (!user.isEnabled) {
      throw new ForbiddenException("This account is disabled");
    }
    if (!user.isVerified) {
      throw new ForbiddenException("Verify your email before logging in");
    }
    return { access_token: await this.tokens.signAccess(user) };
  }

  /**
   * Registering again with an email that was never verified replaces that account's password
   * and sends a new link, so a typo or a failed email never locks the address.
   */
  async signUp(dto: RegisterDto): Promise<MessageResponseDto> {
    const existing = await this.userService.findOne(dto.email);
    if (existing?.isVerified === true) {
      throw new ConflictException("An account with this email already exists");
    }
    const user =
      existing === null
        ? await this.userService.createUser(dto)
        : await this.userService.replaceUnverifiedAccount(existing.id, dto);
    await this.sendVerification(user);
    return { message: VERIFICATION_SENT };
  }

  /** Always answers the same, so it can't be used to find out which emails have accounts. */
  async resendVerification(email: string): Promise<MessageResponseDto> {
    const user = await this.userService.findOne(email);
    if (user !== null && !user.isVerified && user.isEnabled) {
      try {
        await this.sendVerification(user);
      } catch (error) {
        this.logger.warn(`Verification email to ${user.id} not sent: ${String(error)}`);
      }
    }
    return { message: VERIFICATION_RESENT };
  }

  async verifyEmail(token: string): Promise<MessageResponseDto> {
    const userId = await this.tokens.verifyEmailVerification(token);
    if (!(await this.userService.markVerified(userId))) {
      throw new BadRequestException("This link is invalid or has expired");
    }
    return { message: EMAIL_VERIFIED };
  }

  /** Always answers the same; the email is sent in the background so timing reveals nothing either. */
  async forgotPassword(email: string): Promise<MessageResponseDto> {
    const user = await this.userService.findOne(email);
    if (user !== null) {
      const token = await this.tokens.signPasswordReset(user);
      const url = `${AuthService.frontendUrl()}/reset-password/${token}`;
      void this.mail.sendPasswordResetMail(user.email, url).catch((error: unknown) => {
        this.logger.warn(`Password reset email to ${user.id} not sent: ${String(error)}`);
      });
    }
    return { message: RESET_LINK_SENT };
  }

  /**
   * A reset link works once: changing the password raises the account's token version,
   * which also logs out every device. Using the link proves the email, so it verifies the account too.
   */
  async resetPassword(token: string, newPassword: string): Promise<MessageResponseDto> {
    const claims = await this.tokens.verifyPasswordReset(token);
    const user = await this.userService.findById(claims.userId);
    if (user === null || user.tokenVersion !== claims.tokenVersion) {
      throw new BadRequestException("This link is invalid or has expired");
    }
    await this.userService.changePassword(user.id, newPassword);
    return { message: PASSWORD_UPDATED };
  }

  private async sendVerification(user: Pick<User, "id" | "email">): Promise<void> {
    const token = await this.tokens.signEmailVerification(user);
    const url = `${AuthService.frontendUrl()}/auth/verify-email?token=${token}`;
    try {
      await this.mail.sendVerificationMail(user.email, url);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(`Verification email to ${user.id} failed: ${String(error)}`);
      throw new ServiceUnavailableException(
        "We couldn't send the verification email. Try again in a moment.",
      );
    }
  }

  private static frontendUrl(): string {
    return process.env.FRONTEND_URL ?? "http://localhost:3000";
  }
}
