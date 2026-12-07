import request from "supertest";

import type { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

import { cleanDatabase } from "./clean-database";
import { createEmailServiceMock, createTestApp } from "./helpers";
import { seedDatabase } from "./seed-database";

jest.setTimeout(9999);

describe("AuthController (e2e)", () => {
  let app: INestApplication;
  let jwt: JwtService;

  // No real emails are sent in tests: the app gets this fake EmailService instead.
  const emailServiceMock = createEmailServiceMock();

  beforeAll(async () => {
    app = await createTestApp(emailServiceMock);
    jwt = app.get(JwtService);
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    await cleanDatabase();
    await seedDatabase();
  });

  afterAll(async () => {
    await app.close();
  });

  const testUser = {
    email: "admin@hexwhisk.app",
    password: "password",
  };

  describe("/auth/register (POST)", () => {
    it("should register a new user", async () => {
      const res = await request(app.getHttpServer())
        .post("/auth/register")
        .send({
          email: "newcook@hexwhisk.app",
          password: "password",
        })
        .expect(201);

      expect(res.body.message).toBe(
        "The verification email has been sent to the provided email. Please check you mailbox",
      );
      expect(emailServiceMock.sendVerificationMail).toHaveBeenCalledWith(
        "newcook@hexwhisk.app",
        expect.stringContaining("/auth/verify-email?token="),
      );
    }, 9999);

    it("should give the new user a handle and keep them unverified", async () => {
      await request(app.getHttpServer())
        .post("/auth/register")
        .send({ email: "newcook@hexwhisk.app", password: "password" })
        .expect(201);

      await request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: "newcook@hexwhisk.app", password: "password" })
        .expect(401);

      await request(app.getHttpServer()).get("/profiles/newcook").expect(200);
    });

    it("should fail if email already exists", async () => {
      await request(app.getHttpServer())
        .post("/auth/register")
        .send(testUser)
        .expect(409);
    });
  });

  describe("/auth/login (POST)", () => {
    it("should log in with valid credentials", async () => {
      const res = await request(app.getHttpServer())
        .post("/auth/login")
        .send(testUser)
        .expect(200);

      expect(res.body).toHaveProperty("access_token");
    });

    it("should return 401 for invalid credentials", async () => {
      await request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: testUser.email, password: "wrong" })
        .expect(401);
    });
  });

  describe("/auth/profile (GET)", () => {
    it("should return 401 without token", async () => {
      await request(app.getHttpServer()).get("/auth/profile").expect(401);
    });

    it("should return profile with valid token", async () => {
      const token = jwt.sign({ sub: testUser.email });
      const res = await request(app.getHttpServer())
        .get("/auth/profile")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      expect(res.body).toBeDefined();
    });
  });

  describe("/auth/verify-email (GET)", () => {
    it("should verify email with valid token", async () => {
      const token = jwt.sign({ sub: testUser.email, purpose: "email-verify" });
      const res = await request(app.getHttpServer())
        .get(`/auth/verify-email?token=${token}`)
        .expect(200);

      expect(res.body.message).toBe("Email verified successfully");
    });

    it("should fail with invalid token", async () => {
      await request(app.getHttpServer())
        .get("/auth/verify-email?token=invalidtoken")
        .expect(400);
    });
  });

  describe("/auth/forgot-password (POST)", () => {
    it("should respond even if user does not exist", async () => {
      const res = await request(app.getHttpServer())
        .post("/auth/forgot-password")
        .send({ email: "fake@none.com" })
        .expect(200);

      expect(res.body.message).toContain("link has been sent");
      expect(emailServiceMock.sendPasswordResetMail).not.toHaveBeenCalled();
    });

    it("should send a reset link to an existing user", async () => {
      await request(app.getHttpServer())
        .post("/auth/forgot-password")
        .send({ email: testUser.email })
        .expect(200);

      expect(emailServiceMock.sendPasswordResetMail).toHaveBeenCalledWith(
        testUser.email,
        expect.stringContaining("/reset-password/"),
      );
    });
  });

  describe("/auth/reset-password (POST)", () => {
    it("should reset password with valid token", async () => {
      const token = jwt.sign({
        sub: testUser.email,
        purpose: "reset-password",
      });
      const res = await request(app.getHttpServer())
        .post("/auth/reset-password")
        .send({ token, newPassword: "NewPass123!" })
        .expect(200);

      expect(res.body.message).toBe("Password updated successfully");
    });

    it("should fail with invalid token", async () => {
      await request(app.getHttpServer())
        .post("/auth/reset-password")
        .send({ token: "invalid", newPassword: "abc123" })
        .expect(400);
    });
  });
});
