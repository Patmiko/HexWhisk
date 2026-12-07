import request from "supertest";

import type { INestApplication } from "@nestjs/common";

import { AuthTokenService } from "../src/auth/auth-token.service";
import { PrismaService } from "../src/prisma/prisma.service";
import { cleanDatabase } from "./clean-database";
import { createEmailServiceMock, createTestApp, loginAs } from "./helpers";
import { SAMPLE_PASSWORD, SAMPLE_RECIPE_IDS, SAMPLE_USERS, seedDatabase } from "./seed-database";

jest.setTimeout(20_000);

describe("AuthController (e2e)", () => {
  let app: INestApplication;
  let tokens: AuthTokenService;
  let prisma: PrismaService;
  const emailServiceMock = createEmailServiceMock();
  const mika = SAMPLE_USERS.mika;

  beforeAll(async () => {
    app = await createTestApp(emailServiceMock);
    tokens = app.get(AuthTokenService);
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    await cleanDatabase();
    await seedDatabase();
  });

  afterAll(async () => {
    await app.close();
  });

  const post = (path: string, body: Record<string, unknown>) =>
    request(app.getHttpServer()).post(path).send(body);

  const tokenFromLink = (call: unknown[]): string => {
    const url = String(call[1]);
    return decodeURIComponent(url.split(/token=|reset-password\//u).pop() ?? "");
  };

  describe("POST /auth/register", () => {
    it("creates an unverified account with a handle and emails a link", async () => {
      const res = await post("/auth/register", {
        email: "  NewCook@HexWhisk.app ",
        password: "password",
        name: "New Cook",
      }).expect(201);

      expect(res.body.message).toContain("verification email");
      expect(emailServiceMock.sendVerificationMail).toHaveBeenCalledWith(
        "newcook@hexwhisk.app",
        expect.stringContaining("/auth/verify-email?token="),
      );
      await post("/auth/login", { email: "newcook@hexwhisk.app", password: "password" }).expect(403);
      const profile = await request(app.getHttpServer()).get("/profiles/newcook").expect(200);
      expect(profile.body.creator.name).toBe("New Cook");
    });

    it("rejects an email that already has a verified account, in any letter case", async () => {
      await post("/auth/register", { email: "MIKA@hexwhisk.app", password: "password" }).expect(409);
    });

    it("lets someone register again before verifying, replacing the password", async () => {
      await post("/auth/register", { email: "typo@hexwhisk.app", password: "first-password" }).expect(201);
      await post("/auth/register", { email: "typo@hexwhisk.app", password: "second-password" }).expect(201);

      const link = tokenFromLink(emailServiceMock.sendVerificationMail.mock.calls[1]);
      await request(app.getHttpServer()).get("/auth/verify-email").query({ token: link }).expect(200);

      await post("/auth/login", { email: "typo@hexwhisk.app", password: "first-password" }).expect(401);
      await post("/auth/login", { email: "typo@hexwhisk.app", password: "second-password" }).expect(200);
    });

    it("answers 503 when the verification email can't be sent", async () => {
      emailServiceMock.sendVerificationMail.mockRejectedValueOnce(new Error("SMTP down"));
      await post("/auth/register", { email: "unlucky@hexwhisk.app", password: "password" }).expect(503);
    });

    it.each([
      ["a short password", { email: "a@hexwhisk.app", password: "short" }],
      ["a password over 72 characters", { email: "a@hexwhisk.app", password: "x".repeat(73) }],
      ["an invalid email", { email: "not-an-email", password: "password" }],
      ["a null name", { email: "a@hexwhisk.app", password: "password", name: null }],
      ["a name over 40 characters", { email: "a@hexwhisk.app", password: "password", name: "x".repeat(41) }],
      ["an unknown field", { email: "a@hexwhisk.app", password: "password", role: "ADMIN" }],
    ])("rejects %s", async (_case, body) => {
      await post("/auth/register", body).expect(400);
    });
  });

  describe("POST /auth/login", () => {
    it("logs in with any letter case in the email", async () => {
      const res = await post("/auth/login", { email: " Mika@HexWhisk.APP", password: SAMPLE_PASSWORD }).expect(200);
      expect(res.body).toHaveProperty("access_token");
    });

    it("gives the same 401 for a wrong password and an unknown email", async () => {
      const wrongPassword = await post("/auth/login", { email: mika.email, password: "wrong-password" }).expect(401);
      const unknownEmail = await post("/auth/login", { email: "nobody@hexwhisk.app", password: "password" }).expect(401);
      expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
    });
  });

  describe("access tokens", () => {
    it("returns the signed-in user's id, email and role", async () => {
      const token = await loginAs(app, mika.email);
      const res = await request(app.getHttpServer())
        .get("/auth/profile")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);
      expect(res.body).toEqual({ id: mika.id, email: mika.email, role: "USER" });
    });

    it("requires a token", async () => {
      await request(app.getHttpServer()).get("/auth/profile").expect(401);
    });

    it("refuses email links as login tokens, so they can't wipe other users' likes", async () => {
      const verification = await tokens.signEmailVerification({ id: mika.id });
      const reset = await tokens.signPasswordReset({ id: mika.id, tokenVersion: 0 });
      const likesBefore = await prisma.recipeLike.count({
        where: { recipeId: SAMPLE_RECIPE_IDS.misoNoodles },
      });

      for (const token of [verification, reset]) {
        await request(app.getHttpServer())
          .delete(`/recipes/${SAMPLE_RECIPE_IDS.misoNoodles}/like`)
          .set("Authorization", `Bearer ${token}`)
          .expect(401);
        await request(app.getHttpServer())
          .get("/recipes/saved")
          .set("Authorization", `Bearer ${token}`)
          .expect(401);
      }

      await expect(
        prisma.recipeLike.count({ where: { recipeId: SAMPLE_RECIPE_IDS.misoNoodles } }),
      ).resolves.toBe(likesBefore);
    });

    it("stops working as soon as the account is disabled", async () => {
      const token = await loginAs(app, mika.email);
      await prisma.user.update({ where: { id: mika.id }, data: { isEnabled: false } });
      await request(app.getHttpServer())
        .get("/auth/profile")
        .set("Authorization", `Bearer ${token}`)
        .expect(401);
    });

    it("picks up a role change on the next request", async () => {
      const token = await loginAs(app, mika.email);
      await prisma.user.update({ where: { id: mika.id }, data: { role: "MODERATOR" } });
      const res = await request(app.getHttpServer())
        .get("/auth/profile")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);
      expect(res.body.role).toBe("MODERATOR");
    });
  });

  describe("GET /auth/verify-email", () => {
    it("verifies the account from the link", async () => {
      await post("/auth/register", { email: "verify@hexwhisk.app", password: "password" }).expect(201);
      const link = tokenFromLink(emailServiceMock.sendVerificationMail.mock.calls[0]);

      const res = await request(app.getHttpServer())
        .get("/auth/verify-email")
        .query({ token: link })
        .expect(200);
      expect(res.body.message).toBe("Email verified successfully");
      await post("/auth/login", { email: "verify@hexwhisk.app", password: "password" }).expect(200);
    });

    it("rejects invalid tokens, access tokens and a missing token", async () => {
      const access = await loginAs(app, mika.email);
      await request(app.getHttpServer()).get("/auth/verify-email").query({ token: "invalid" }).expect(400);
      await request(app.getHttpServer()).get("/auth/verify-email").query({ token: access }).expect(400);
      await request(app.getHttpServer()).get("/auth/verify-email").expect(400);
    });
  });

  describe("POST /auth/resend-verification", () => {
    it("sends a new link to an unverified account", async () => {
      await post("/auth/register", { email: "later@hexwhisk.app", password: "password" }).expect(201);
      await prisma.emailAction.deleteMany();

      await post("/auth/resend-verification", { email: "Later@hexwhisk.app" }).expect(200);
      expect(emailServiceMock.sendVerificationMail).toHaveBeenCalledTimes(2);
    });

    it("answers the same for verified and unknown emails without sending anything", async () => {
      const verified = await post("/auth/resend-verification", { email: mika.email }).expect(200);
      const unknown = await post("/auth/resend-verification", { email: "nobody@hexwhisk.app" }).expect(200);
      expect(verified.body).toEqual(unknown.body);
      expect(emailServiceMock.sendVerificationMail).not.toHaveBeenCalled();
    });
  });

  describe("POST /auth/forgot-password", () => {
    it("answers the same for existing and unknown emails", async () => {
      const existing = await post("/auth/forgot-password", { email: mika.email }).expect(200);
      const unknown = await post("/auth/forgot-password", { email: "nobody@hexwhisk.app" }).expect(200);

      expect(existing.body).toEqual(unknown.body);
      expect(emailServiceMock.sendPasswordResetMail).toHaveBeenCalledTimes(1);
      expect(emailServiceMock.sendPasswordResetMail).toHaveBeenCalledWith(
        mika.email,
        expect.stringContaining("/reset-password/"),
      );
    });

    it("answers the same when sending the email fails", async () => {
      emailServiceMock.sendPasswordResetMail.mockRejectedValueOnce(new Error("SMTP down"));
      await post("/auth/forgot-password", { email: mika.email }).expect(200);
    });
  });

  describe("POST /auth/reset-password", () => {
    async function resetLink(): Promise<string> {
      await post("/auth/forgot-password", { email: mika.email }).expect(200);
      return tokenFromLink(emailServiceMock.sendPasswordResetMail.mock.calls.at(-1) ?? []);
    }

    it("sets the new password, logs out old sessions and works only once", async () => {
      const oldToken = await loginAs(app, mika.email);
      const link = await resetLink();

      const res = await post("/auth/reset-password", { token: link, newPassword: "NewPass123!" }).expect(200);
      expect(res.body.message).toBe("Password updated successfully");

      await post("/auth/login", { email: mika.email, password: SAMPLE_PASSWORD }).expect(401);
      await post("/auth/login", { email: mika.email, password: "NewPass123!" }).expect(200);
      await request(app.getHttpServer())
        .get("/auth/profile")
        .set("Authorization", `Bearer ${oldToken}`)
        .expect(401);
      await post("/auth/reset-password", { token: link, newPassword: "Another123!" }).expect(400);
    });

    it("rejects invalid tokens, access tokens and short passwords", async () => {
      const access = await loginAs(app, mika.email);
      await post("/auth/reset-password", { token: "invalid", newPassword: "NewPass123!" }).expect(400);
      await post("/auth/reset-password", { token: access, newPassword: "NewPass123!" }).expect(400);
      await post("/auth/reset-password", { token: await resetLink(), newPassword: "short" }).expect(400);
    });
  });
});
