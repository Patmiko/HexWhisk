import fs from "node:fs";
import path from "node:path";
import request from "supertest";

import type { INestApplication } from "@nestjs/common";

import { cleanDatabase } from "./clean-database";
import { createTestApp, loginAs } from "./helpers";
import { SAMPLE_USERS, seedDatabase } from "./seed-database";

jest.setTimeout(20_000);

describe("Profiles (e2e)", () => {
  let app: INestApplication;
  let mikaToken: string;
  let lunaToken: string;

  beforeAll(async () => {
    app = await createTestApp();
    await cleanDatabase();
    await seedDatabase();
    mikaToken = await loginAs(app, SAMPLE_USERS.mika.email);
    lunaToken = await loginAs(app, SAMPLE_USERS.luna.email);
  });

  afterAll(async () => {
    await app.close();
  });

  it("returns your profile in the app's CreatorProfile shape", async () => {
    const res = await request(app.getHttpServer())
      .get("/profiles/me")
      .set("Authorization", `Bearer ${mikaToken}`)
      .expect(200);

    expect(res.body).toEqual({
      creator: { id: SAMPLE_USERS.mika.id, name: "Mika Moon", handle: "mikamoon", avatarUrl: null },
      email: SAMPLE_USERS.mika.email,
      location: "Tokyo, JP",
      bio: SAMPLE_USERS.mika.bio,
      recipeCount: 2,
      followerCount: 2,
      followingCount: 1,
    });
  });

  it("requires sign-in for your own profile", async () => {
    await request(app.getHttpServer()).get("/profiles/me").expect(401);
  });

  it("shows another cook's public profile without their email", async () => {
    const res = await request(app.getHttpServer())
      .get("/profiles/julespark")
      .set("Authorization", `Bearer ${mikaToken}`)
      .expect(200);
    expect(res.body).toMatchObject({ creator: { handle: "julespark" }, recipeCount: 3, isFollowing: true });
    expect(res.body).not.toHaveProperty("email");

    await request(app.getHttpServer()).get("/profiles/nobody_here").expect(404);
  });

  it("updates your profile and keeps handles unique", async () => {
    const res = await request(app.getHttpServer())
      .patch("/profiles/me")
      .set("Authorization", `Bearer ${lunaToken}`)
      .send({ handle: "@Luna.Cooks", location: "Wrocław, PL" })
      .expect(200);
    expect(res.body).toMatchObject({ creator: { handle: "luna.cooks" }, location: "Wrocław, PL" });

    await request(app.getHttpServer())
      .patch("/profiles/me")
      .set("Authorization", `Bearer ${lunaToken}`)
      .send({ handle: "mikamoon" })
      .expect(409);

    await request(app.getHttpServer())
      .patch("/profiles/me")
      .set("Authorization", `Bearer ${lunaToken}`)
      .send({ handle: "no spaces!" })
      .expect(400);
  });

  it("follows and unfollows", async () => {
    const followed = await request(app.getHttpServer())
      .post("/profiles/luna.cooks/follow")
      .set("Authorization", `Bearer ${mikaToken}`)
      .expect(200);
    expect(followed.body).toEqual({ isFollowing: true, followerCount: 1 });

    const unfollowed = await request(app.getHttpServer())
      .delete("/profiles/luna.cooks/follow")
      .set("Authorization", `Bearer ${mikaToken}`)
      .expect(200);
    expect(unfollowed.body).toEqual({ isFollowing: false, followerCount: 0 });

    await request(app.getHttpServer())
      .post("/profiles/mikamoon/follow")
      .set("Authorization", `Bearer ${mikaToken}`)
      .expect(400);
  });

  it("shows activity on your recipes, newest first", async () => {
    const res = await request(app.getHttpServer())
      .get("/profiles/me/activity")
      .set("Authorization", `Bearer ${mikaToken}`)
      .expect(200);

    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toEqual(
      expect.objectContaining({ id: expect.any(String), message: expect.any(String), createdAt: expect.any(String) }),
    );
    const messages = res.body.map((item: { message: string }) => item.message);
    expect(messages).toContain("Luna Chen liked your Midnight miso noodles");
    expect(messages).toContain("Jules Park started following you");
    const times = res.body.map((item: { createdAt: string }) => Date.parse(item.createdAt));
    expect([...times].sort((first, second) => second - first)).toEqual(times);
  });

  describe("more cases", () => {
    it("shows a public profile to visitors without follow state", async () => {
      const res = await request(app.getHttpServer()).get("/profiles/mikamoon").expect(200);
      expect(res.body).toMatchObject({ creator: { handle: "mikamoon" }, isFollowing: false });
      expect(res.body).not.toHaveProperty("email");
    });

    it("needs sign-in and an existing cook to follow", async () => {
      await request(app.getHttpServer()).post("/profiles/mikamoon/follow").expect(401);
      await request(app.getHttpServer())
        .post("/profiles/nobody_here/follow")
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(404);
    });

    it("uploads, replaces and removes an avatar", async () => {
      const res = await request(app.getHttpServer())
        .patch("/profiles/me")
        .set("Authorization", `Bearer ${lunaToken}`)
        .attach("avatar", path.join(__dirname, "media", "test-image.png"))
        .expect(200);
      const url: string = res.body.creator.avatarUrl;
      expect(url).toMatch(/^\/media\/avatars\/.+\.png$/u);
      const file = path.join(process.cwd(), url);
      expect(fs.existsSync(file)).toBe(true);

      const replaced = await request(app.getHttpServer())
        .patch("/profiles/me")
        .set("Authorization", `Bearer ${lunaToken}`)
        .attach("avatar", path.join(__dirname, "media", "test-image.png"))
        .expect(200);
      const newFile = path.join(process.cwd(), replaced.body.creator.avatarUrl);
      expect(fs.existsSync(file)).toBe(false);
      expect(fs.existsSync(newFile)).toBe(true);

      const removed = await request(app.getHttpServer())
        .delete("/profiles/me/avatar")
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(200);
      expect(removed.body.creator.avatarUrl).toBeNull();
      expect(fs.existsSync(newFile)).toBe(false);

      await request(app.getHttpServer()).delete("/profiles/me/avatar").expect(401);
    });

    it("rejects avatars that are not images", async () => {
      await request(app.getHttpServer())
        .patch("/profiles/me")
        .set("Authorization", `Bearer ${lunaToken}`)
        .attach("avatar", Buffer.from("not an image"), "notes.txt")
        .expect(400);
    });
  });
  describe("null values", () => {
    it.each([["handle"], ["name"], ["bio"], ["location"]])("rejects a null %s", async (field) => {
      await request(app.getHttpServer())
        .patch("/profiles/me")
        .set("Authorization", `Bearer ${mikaToken}`)
        .send({ [field]: null })
        .expect(400);
    });
  });

  describe("sign-in required", () => {
    it("rejects editing a profile without a token", async () => {
      await request(app.getHttpServer()).patch("/profiles/me").send({ bio: "Hi" }).expect(401);
    });

    it("rejects reading activity without a token", async () => {
      await request(app.getHttpServer()).get("/profiles/me/activity").expect(401);
    });

    it("rejects unfollowing without a token", async () => {
      await request(app.getHttpServer()).delete("/profiles/mikamoon/follow").expect(401);
    });
  });
});
