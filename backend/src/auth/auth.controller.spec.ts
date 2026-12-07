import { Test } from "@nestjs/testing";

import { AuthTokenService } from "./auth-token.service";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";

const authService = {
  signIn: jest.fn().mockResolvedValue({ access_token: "token" }),
  signUp: jest.fn().mockResolvedValue({ message: "sent" }),
  resendVerification: jest.fn().mockResolvedValue({ message: "resent" }),
  verifyEmail: jest.fn().mockResolvedValue({ message: "verified" }),
  forgotPassword: jest.fn().mockResolvedValue({ message: "link" }),
  resetPassword: jest.fn().mockResolvedValue({ message: "updated" }),
};

describe("AuthController", () => {
  let controller: AuthController;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: AuthTokenService, useValue: {} },
      ],
    }).compile();
    controller = module.get(AuthController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("passes each request to the auth service", async () => {
    await expect(controller.signIn({ email: "a@b.co", password: "password" })).resolves.toEqual({
      access_token: "token",
    });
    expect(authService.signIn).toHaveBeenCalledWith("a@b.co", "password");

    const registration = { email: "a@b.co", password: "password", name: "A" };
    await controller.signUp(registration);
    expect(authService.signUp).toHaveBeenCalledWith(registration);

    await controller.resendVerification({ email: "a@b.co" });
    expect(authService.resendVerification).toHaveBeenCalledWith("a@b.co");

    await controller.verify({ token: "verify" });
    expect(authService.verifyEmail).toHaveBeenCalledWith("verify");

    await controller.forgot({ email: "a@b.co" });
    expect(authService.forgotPassword).toHaveBeenCalledWith("a@b.co");

    await controller.reset({ token: "reset", newPassword: "new-password" });
    expect(authService.resetPassword).toHaveBeenCalledWith("reset", "new-password");
  });

  it("returns the signed-in user from the profile endpoint", () => {
    const user = { id: "user-id", email: "a@b.co", role: "USER" as const };
    expect(controller.getProfile(user)).toBe(user);
  });
});
