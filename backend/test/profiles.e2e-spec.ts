import fs from "node:fs";
import path from "node:path";
import request from "supertest";

import type { INestApplication } from "@nestjs/common";

import { cleanDatabase } from "./clean-database";
import { createTestApp, loginAs } from "./helpers";
import { SAMPLE_PASSWORD, SAMPLE_RECIPE_IDS, SAMPLE_USERS, seedDatabase } from "./seed-database";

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
      isPublic: true,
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

  describe("private profiles", () => {
    const setVisibility = async (isPublic: boolean) =>
      request(app.getHttpServer())
        .patch("/profiles/me")
        .set("Authorization", `Bearer ${mikaToken}`)
        .send({ isPublic })
        .expect(200);

    afterEach(async () => {
      await setVisibility(true);
    });

    it("shows only name, handle and avatar to guests and other cooks", async () => {
      const updated = await setVisibility(false);
      expect(updated.body).toMatchObject({ isPublic: false, bio: SAMPLE_USERS.mika.bio });

      const limited = {
        creator: { id: SAMPLE_USERS.mika.id, name: "Mika Moon", handle: "mikamoon", avatarUrl: null },
        isPublic: false,
      };
      const asGuest = await request(app.getHttpServer()).get("/profiles/mikamoon").expect(200);
      expect(asGuest.body).toEqual(limited);
      const asLuna = await request(app.getHttpServer())
        .get("/profiles/mikamoon")
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(200);
      expect(asLuna.body).toEqual(limited);
    });

    it("still shows everything to the owner and to staff", async () => {
      await setVisibility(false);

      const asOwner = await request(app.getHttpServer())
        .get("/profiles/mikamoon")
        .set("Authorization", `Bearer ${mikaToken}`)
        .expect(200);
      expect(asOwner.body).toMatchObject({ isPublic: false, recipeCount: 2 });

      const moderatorToken = await loginAs(app, SAMPLE_USERS.moderator.email);
      const asModerator = await request(app.getHttpServer())
        .get("/profiles/mikamoon")
        .set("Authorization", `Bearer ${moderatorToken}`)
        .expect(200);
      expect(asModerator.body).toMatchObject({ bio: SAMPLE_USERS.mika.bio });
    });

    it("keeps recipes public", async () => {
      await setVisibility(false);
      const res = await request(app.getHttpServer())
        .get(`/recipes?authorId=${SAMPLE_USERS.mika.id}`)
        .expect(200);
      expect(res.body.length).toBe(2);
    });

    it("refuses new followers but lets existing ones unfollow", async () => {
      await setVisibility(false);
      await request(app.getHttpServer())
        .post("/profiles/mikamoon/follow")
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(403);
      await request(app.getHttpServer())
        .delete("/profiles/mikamoon/follow")
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(200);
    });

    it("accepts visibility as multipart text and rejects other values", async () => {
      const res = await request(app.getHttpServer())
        .patch("/profiles/me")
        .set("Authorization", `Bearer ${mikaToken}`)
        .field("isPublic", "false")
        .expect(200);
      expect(res.body.isPublic).toBe(false);

      await request(app.getHttpServer())
        .patch("/profiles/me")
        .set("Authorization", `Bearer ${mikaToken}`)
        .send({ isPublic: "maybe" })
        .expect(400);
      await request(app.getHttpServer())
        .patch("/profiles/me")
        .set("Authorization", `Bearer ${mikaToken}`)
        .send({ isPublic: null })
        .expect(400);
    });
  });

  // Runs last: it deletes Jules and everything Jules posted.
  describe("deleting your account", () => {
    let julesToken: string;

    beforeAll(async () => {
      julesToken = await loginAs(app, SAMPLE_USERS.jules.email);
    });

    it("needs sign-in and the right password", async () => {
      await request(app.getHttpServer())
        .delete("/profiles/me")
        .send({ password: SAMPLE_PASSWORD })
        .expect(401);
      await request(app.getHttpServer())
        .delete("/profiles/me")
        .set("Authorization", `Bearer ${julesToken}`)
        .send({ password: "wrong password" })
        .expect(403);
      await request(app.getHttpServer())
        .delete("/profiles/me")
        .set("Authorization", `Bearer ${julesToken}`)
        .send({})
        .expect(400);
    });

    it("deletes the account, its content and its files", async () => {
      const avatar = await request(app.getHttpServer())
        .patch("/profiles/me")
        .set("Authorization", `Bearer ${julesToken}`)
        .attach("avatar", path.join(__dirname, "media", "test-image.png"))
        .expect(200);
      const avatarFile = path.join(process.cwd(), avatar.body.creator.avatarUrl as string);
      const comment = await request(app.getHttpServer())
        .post(`/recipes/${SAMPLE_RECIPE_IDS.misoNoodles}/comments`)
        .set("Authorization", `Bearer ${julesToken}`)
        .field("text", "Made it twice!")
        .attach("images", path.join(__dirname, "media", "test-image.png"))
        .expect(201);
      const commentFile = path.join(process.cwd(), comment.body.images[0].url as string);
      expect(fs.existsSync(avatarFile)).toBe(true);
      expect(fs.existsSync(commentFile)).toBe(true);

      await request(app.getHttpServer())
        .delete("/profiles/me")
        .set("Authorization", `Bearer ${julesToken}`)
        .send({ password: SAMPLE_PASSWORD })
        .expect(204);

      expect(fs.existsSync(avatarFile)).toBe(false);
      expect(fs.existsSync(commentFile)).toBe(false);
      await request(app.getHttpServer()).get("/profiles/julespark").expect(404);
      await request(app.getHttpServer())
        .get(`/recipes?authorId=${SAMPLE_USERS.jules.id}`)
        .expect(200)
        .expect((res) => expect(res.body).toEqual([]));
      await request(app.getHttpServer())
        .get(`/recipes/${SAMPLE_RECIPE_IDS.misoNoodles}`)
        .expect(200);
      await request(app.getHttpServer())
        .get("/profiles/me")
        .set("Authorization", `Bearer ${julesToken}`)
        .expect(401);
      await request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: SAMPLE_USERS.jules.email, password: SAMPLE_PASSWORD })
        .expect(401);
    });
  });
});
