import request from "supertest";

import type { INestApplication } from "@nestjs/common";

import { cleanDatabase } from "./clean-database";
import { createTestApp, loginAs } from "./helpers";
import { SAMPLE_PASSWORD, SAMPLE_USERS, seedDatabase } from "./seed-database";

jest.setTimeout(20_000);

describe("User (e2e)", () => {
  let app: INestApplication;
  let adminToken: string;
  let moderatorToken: string;
  let mikaToken: string;
  let lunaToken: string;

  beforeAll(async () => {
    app = await createTestApp();
    await cleanDatabase();
    await seedDatabase();
    adminToken = await loginAs(app, SAMPLE_USERS.admin.email);
    moderatorToken = await loginAs(app, SAMPLE_USERS.moderator.email);
    mikaToken = await loginAs(app, SAMPLE_USERS.mika.email);
    lunaToken = await loginAs(app, SAMPLE_USERS.luna.email);
  });

  // Sample users have fixed ids, so the tokens above stay valid after re-seeding.
  beforeEach(async () => {
    await cleanDatabase();
    await seedDatabase();
  });

  afterAll(async () => {
    await app.close();
  });

  const login = (email: string) =>
    request(app.getHttpServer()).post("/auth/login").send({ email, password: SAMPLE_PASSWORD });

  describe("GET /user/me", () => {
    it("returns the id, email and role from the account", async () => {
      const res = await request(app.getHttpServer())
        .get("/user/me")
        .set("Authorization", `Bearer ${mikaToken}`)
        .expect(200);
      expect(res.body).toEqual({
        id: SAMPLE_USERS.mika.id,
        email: SAMPLE_USERS.mika.email,
        role: "USER",
      });
    });

    it("requires sign-in", async () => {
      await request(app.getHttpServer()).get("/user/me").expect(401);
    });
  });

  describe("PATCH /user", () => {
    it("updates your own name and bio", async () => {
      const res = await request(app.getHttpServer())
        .patch("/user")
        .set("Authorization", `Bearer ${mikaToken}`)
        .send({ name: "Mika M.", newAboutMe: "Midnight cook" })
        .expect(200);
      expect(res.body).toEqual({
        email: SAMPLE_USERS.mika.email,
        name: "Mika M.",
        bio: "Midnight cook",
      });
    });

    it("does not let a normal user change someone else's account", async () => {
      await request(app.getHttpServer())
        .patch("/user")
        .set("Authorization", `Bearer ${lunaToken}`)
        .send({ email: SAMPLE_USERS.mika.email, name: "Hacked" })
        .expect(409);
    });

    it("lets an admin change another account", async () => {
      const res = await request(app.getHttpServer())
        .patch("/user")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ email: SAMPLE_USERS.luna.email, name: "Luna C." })
        .expect(200);
      expect(res.body.name).toBe("Luna C.");
    });

    it("rejects fields that are too long or unknown", async () => {
      await request(app.getHttpServer())
        .patch("/user")
        .set("Authorization", `Bearer ${mikaToken}`)
        .send({ name: "x".repeat(16) })
        .expect(400);
      await request(app.getHttpServer())
        .patch("/user")
        .set("Authorization", `Bearer ${mikaToken}`)
        .send({ role: "ADMIN" })
        .expect(400);
    });
  });

  describe("POST /user/disable/:email", () => {
    it("lets a moderator disable an account, which then can't log in", async () => {
      await request(app.getHttpServer())
        .post(`/user/disable/${SAMPLE_USERS.luna.email}`)
        .set("Authorization", `Bearer ${moderatorToken}`)
        .expect(204);
      await login(SAMPLE_USERS.luna.email).expect(401);
    });

    it("forbids normal users from disabling anyone", async () => {
      await request(app.getHttpServer())
        .post(`/user/disable/${SAMPLE_USERS.mika.email}`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(403);
      await login(SAMPLE_USERS.mika.email).expect(200);
    });

    it("requires sign-in", async () => {
      await request(app.getHttpServer())
        .post(`/user/disable/${SAMPLE_USERS.mika.email}`)
        .expect(401);
    });

    it("returns 404 for an unknown account", async () => {
      await request(app.getHttpServer())
        .post("/user/disable/nobody@hexwhisk.app")
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(404);
    });
  });

  describe("POST /user/enable/:email", () => {
    it("lets an admin re-enable a disabled account", async () => {
      await request(app.getHttpServer())
        .post(`/user/disable/${SAMPLE_USERS.luna.email}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(204);
      await login(SAMPLE_USERS.luna.email).expect(401);

      await request(app.getHttpServer())
        .post(`/user/enable/${SAMPLE_USERS.luna.email}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .expect(204);
      await login(SAMPLE_USERS.luna.email).expect(200);
    });

    it("is for admins only: moderators and normal users get 403", async () => {
      for (const token of [moderatorToken, mikaToken]) {
        await request(app.getHttpServer())
          .post(`/user/enable/${SAMPLE_USERS.luna.email}`)
          .set("Authorization", `Bearer ${token}`)
          .expect(403);
      }
    });
  });
});
