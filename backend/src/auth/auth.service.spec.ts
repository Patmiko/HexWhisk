import * as bcrypt from "bcrypt";

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";

import { EmailService } from "../email/email.service";
import { UserService } from "../user/user.service";
import { AuthTokenService } from "./auth-token.service";
import {
  AuthService,
  EMAIL_VERIFIED,
  PASSWORD_UPDATED,
  RESET_LINK_SENT,
  VERIFICATION_RESENT,
  VERIFICATION_SENT,
} from "./auth.service";

jest.mock("bcrypt", () => ({ compare: jest.fn() }));

const userService = {
  findOne: jest.fn(),
  findById: jest.fn(),
  createUser: jest.fn(),
  replaceUnverifiedAccount: jest.fn(),
  markVerified: jest.fn(),
  changePassword: jest.fn(),
};
const tokens = {
  signAccess: jest.fn(),
  signEmailVerification: jest.fn(),
  signPasswordReset: jest.fn(),
  verifyEmailVerification: jest.fn(),
  verifyPasswordReset: jest.fn(),
};
const mail = {
  sendVerificationMail: jest.fn(),
  sendPasswordResetMail: jest.fn(),
};

const account = {
  id: "user-id",
  email: "mika@hexwhisk.app",
  password: "hash",
  role: "USER",
  isEnabled: true,
  isVerified: true,
  tokenVersion: 2,
};

describe("AuthService", () => {
  let service: AuthService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: userService },
        { provide: AuthTokenService, useValue: tokens },
        { provide: EmailService, useValue: mail },
      ],
    }).compile();
    service = module.get(AuthService);
    process.env.FRONTEND_URL = "https://hexwhisk.test";
    tokens.signEmailVerification.mockResolvedValue("verify-token");
    tokens.signPasswordReset.mockResolvedValue("reset-token");
    mail.sendVerificationMail.mockResolvedValue(undefined);
    mail.sendPasswordResetMail.mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("signIn", () => {
    it("returns an access token for the right password", async () => {
      userService.findOne.mockResolvedValue(account);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      tokens.signAccess.mockResolvedValue("access-token");

      await expect(service.signIn(account.email, "password")).resolves.toEqual({
        access_token: "access-token",
      });
      expect(tokens.signAccess).toHaveBeenCalledWith(account);
    });

    it("gives the same 401 for an unknown email and a wrong password", async () => {
      userService.findOne.mockResolvedValue(null);
      await expect(service.signIn("nobody@hexwhisk.app", "password")).rejects.toThrow(
        new UnauthorizedException("Invalid email or password"),
      );

      userService.findOne.mockResolvedValue(account);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      await expect(service.signIn(account.email, "wrong")).rejects.toThrow(
        new UnauthorizedException("Invalid email or password"),
      );
      expect(tokens.signAccess).not.toHaveBeenCalled();
    });

    it("treats a broken password hash as a wrong password", async () => {
      userService.findOne.mockResolvedValue(account);
      (bcrypt.compare as jest.Mock).mockRejectedValue(new Error("invalid hash"));
      await expect(service.signIn(account.email, "password")).rejects.toThrow(UnauthorizedException);
    });

    it("explains a disabled or unverified account only after the right password", async () => {
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      userService.findOne.mockResolvedValue({ ...account, isEnabled: false });
      await expect(service.signIn(account.email, "password")).rejects.toThrow(
        new ForbiddenException("This account is disabled"),
      );

      userService.findOne.mockResolvedValue({ ...account, isVerified: false });
      await expect(service.signIn(account.email, "password")).rejects.toThrow(
        new ForbiddenException("Verify your email before logging in"),
      );
    });
  });

  describe("signUp", () => {
    const dto = { email: "new@hexwhisk.app", password: "password", name: "New Cook" };

    it("creates the account and emails a verification link", async () => {
      userService.findOne.mockResolvedValue(null);
      userService.createUser.mockResolvedValue({ id: "new-id", email: dto.email });

      await expect(service.signUp(dto)).resolves.toEqual({ message: VERIFICATION_SENT });
      expect(userService.createUser).toHaveBeenCalledWith(dto);
      expect(mail.sendVerificationMail).toHaveBeenCalledWith(
        dto.email,
        "https://hexwhisk.test/auth/verify-email?token=verify-token",
      );
    });

    it("rejects an email that already has a verified account", async () => {
      userService.findOne.mockResolvedValue(account);
      await expect(service.signUp({ ...dto, email: account.email })).rejects.toThrow(
        ConflictException,
      );
      expect(mail.sendVerificationMail).not.toHaveBeenCalled();
    });

    it("takes over an unverified account and sends a new link", async () => {
      userService.findOne.mockResolvedValue({ ...account, isVerified: false });
      userService.replaceUnverifiedAccount.mockResolvedValue({ id: account.id, email: account.email });

      await service.signUp({ ...dto, email: account.email });

      expect(userService.replaceUnverifiedAccount).toHaveBeenCalledWith(account.id, {
        ...dto,
        email: account.email,
      });
      expect(userService.createUser).not.toHaveBeenCalled();
      expect(mail.sendVerificationMail).toHaveBeenCalled();
    });

    it("returns 503 when the email can't be sent", async () => {
      userService.findOne.mockResolvedValue(null);
      userService.createUser.mockResolvedValue({ id: "new-id", email: dto.email });
      mail.sendVerificationMail.mockRejectedValue(new Error("SMTP down"));

      await expect(service.signUp(dto)).rejects.toThrow(ServiceUnavailableException);
    });

    it("passes the email cooldown through", async () => {
      userService.findOne.mockResolvedValue({ ...account, isVerified: false });
      userService.replaceUnverifiedAccount.mockResolvedValue(account);
      mail.sendVerificationMail.mockRejectedValue(
        new HttpException("wait", HttpStatus.TOO_MANY_REQUESTS),
      );

      await expect(service.signUp({ ...dto, email: account.email })).rejects.toThrow(HttpException);
    });
  });

  describe("resendVerification", () => {
    it("sends a link to an unverified account", async () => {
      userService.findOne.mockResolvedValue({ ...account, isVerified: false });
      await expect(service.resendVerification(account.email)).resolves.toEqual({
        message: VERIFICATION_RESENT,
      });
      expect(mail.sendVerificationMail).toHaveBeenCalled();
    });

    it.each([
      ["an unknown email", null],
      ["a verified account", account],
      ["a disabled account", { ...account, isVerified: false, isEnabled: false }],
    ])("answers the same and sends nothing for %s", async (_case, stored) => {
      userService.findOne.mockResolvedValue(stored);
      await expect(service.resendVerification(account.email)).resolves.toEqual({
        message: VERIFICATION_RESENT,
      });
      expect(mail.sendVerificationMail).not.toHaveBeenCalled();
    });

    it("hides mail errors and cooldowns", async () => {
      userService.findOne.mockResolvedValue({ ...account, isVerified: false });
      mail.sendVerificationMail.mockRejectedValue(new Error("SMTP down"));
      await expect(service.resendVerification(account.email)).resolves.toEqual({
        message: VERIFICATION_RESENT,
      });
    });
  });

  describe("verifyEmail", () => {
    it("marks the account from the token as verified", async () => {
      tokens.verifyEmailVerification.mockResolvedValue("user-id");
      userService.markVerified.mockResolvedValue(true);
      await expect(service.verifyEmail("token")).resolves.toEqual({ message: EMAIL_VERIFIED });
      expect(userService.markVerified).toHaveBeenCalledWith("user-id");
    });

    it("rejects a token for an account that no longer exists", async () => {
      tokens.verifyEmailVerification.mockResolvedValue("gone");
      userService.markVerified.mockResolvedValue(false);
      await expect(service.verifyEmail("token")).rejects.toThrow(BadRequestException);
    });

    it("rejects an invalid token", async () => {
      tokens.verifyEmailVerification.mockRejectedValue(new BadRequestException());
      await expect(service.verifyEmail("bad")).rejects.toThrow(BadRequestException);
      expect(userService.markVerified).not.toHaveBeenCalled();
    });
  });

  describe("forgotPassword", () => {
    it("emails a reset link to an existing account", async () => {
      userService.findOne.mockResolvedValue(account);
      await expect(service.forgotPassword(account.email)).resolves.toEqual({
        message: RESET_LINK_SENT,
      });
      expect(tokens.signPasswordReset).toHaveBeenCalledWith(account);
      expect(mail.sendPasswordResetMail).toHaveBeenCalledWith(
        account.email,
        "https://hexwhisk.test/reset-password/reset-token",
      );
    });

    it("answers the same for an unknown email", async () => {
      userService.findOne.mockResolvedValue(null);
      await expect(service.forgotPassword("nobody@hexwhisk.app")).resolves.toEqual({
        message: RESET_LINK_SENT,
      });
      expect(mail.sendPasswordResetMail).not.toHaveBeenCalled();
    });

    it("answers the same when sending fails", async () => {
      userService.findOne.mockResolvedValue(account);
      mail.sendPasswordResetMail.mockRejectedValue(new Error("SMTP down"));
      await expect(service.forgotPassword(account.email)).resolves.toEqual({
        message: RESET_LINK_SENT,
      });
    });
  });

  describe("resetPassword", () => {
    it("changes the password when the token matches the account's version", async () => {
      tokens.verifyPasswordReset.mockResolvedValue({ userId: account.id, tokenVersion: 2 });
      userService.findById.mockResolvedValue(account);

      await expect(service.resetPassword("token", "new-password")).resolves.toEqual({
        message: PASSWORD_UPDATED,
      });
      expect(userService.changePassword).toHaveBeenCalledWith(account.id, "new-password");
    });

    it("rejects a link that was already used", async () => {
      tokens.verifyPasswordReset.mockResolvedValue({ userId: account.id, tokenVersion: 1 });
      userService.findById.mockResolvedValue(account);
      await expect(service.resetPassword("token", "new-password")).rejects.toThrow(
        BadRequestException,
      );
      expect(userService.changePassword).not.toHaveBeenCalled();
    });

    it("rejects a link for an account that no longer exists", async () => {
      tokens.verifyPasswordReset.mockResolvedValue({ userId: "gone", tokenVersion: 0 });
      userService.findById.mockResolvedValue(null);
      await expect(service.resetPassword("token", "new-password")).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
