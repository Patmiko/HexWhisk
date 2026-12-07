import request from "supertest";

import type { INestApplication } from "@nestjs/common";

import { cleanDatabase } from "./clean-database";
import { createTestApp, loginAs } from "./helpers";
import { SAMPLE_COMMENT_IDS, SAMPLE_RECIPE_IDS, SAMPLE_USERS, seedDatabase } from "./seed-database";

jest.setTimeout(20_000);

describe("Comments (e2e)", () => {
  let app: INestApplication;
  let mikaToken: string;
  let lunaToken: string;
  let julesToken: string;
  const recipeId = SAMPLE_RECIPE_IDS.misoNoodles;

  beforeAll(async () => {
    app = await createTestApp();
    await cleanDatabase();
    await seedDatabase();
    mikaToken = await loginAs(app, SAMPLE_USERS.mika.email);
    lunaToken = await loginAs(app, SAMPLE_USERS.luna.email);
    julesToken = await loginAs(app, SAMPLE_USERS.jules.email);
  });

  afterAll(async () => {
    await app.close();
  });

  it("lists comments with nested replies in the app's RecipeComment shape", async () => {
    const res = await request(app.getHttpServer())
      .get(`/recipes/${recipeId}/comments`)
      .set("Authorization", `Bearer ${mikaToken}`)
      .expect(200);

    expect(res.body).toHaveLength(1);
    const [thread] = res.body;
    expect(thread).toMatchObject({
      id: SAMPLE_COMMENT_IDS.lunaOnMiso,
      author: { handle: SAMPLE_USERS.luna.handle },
      likeCount: 2,
      isLiked: true,
      mentionedName: null,
      photoUrl: null,
    });
    expect(thread.replies.map((reply: { id: string }) => reply.id)).toEqual([
      SAMPLE_COMMENT_IDS.julesReply,
      SAMPLE_COMMENT_IDS.mikaReplyToJules,
    ]);
    expect(thread.replies[1].mentionedName).toBe("Jules Park");
  });

  it("returns 404 for comments on a missing recipe", async () => {
    await request(app.getHttpServer())
      .get("/recipes/00000000-0000-4000-8000-999999999999/comments")
      .expect(404);
  });

  it("posts a comment and threads a reply to a reply under the top-level comment", async () => {
    const top = await request(app.getHttpServer())
      .post(`/recipes/${recipeId}/comments`)
      .set("Authorization", `Bearer ${julesToken}`)
      .send({ text: "  Saving this for Friday  " })
      .expect(201);
    expect(top.body).toMatchObject({ text: "Saving this for Friday", parentId: null, replies: [] });

    const reply = await request(app.getHttpServer())
      .post(`/recipes/${recipeId}/comments`)
      .set("Authorization", `Bearer ${lunaToken}`)
      .send({ text: "Same!", parentId: top.body.id })
      .expect(201);
    expect(reply.body).toMatchObject({ parentId: top.body.id, mentionedName: null });

    const replyToReply = await request(app.getHttpServer())
      .post(`/recipes/${recipeId}/comments`)
      .set("Authorization", `Bearer ${mikaToken}`)
      .send({ text: "Tell me how it goes", parentId: reply.body.id })
      .expect(201);
    expect(replyToReply.body).toMatchObject({ parentId: top.body.id, mentionedName: "Luna Chen" });
  });

  it("validates comments", async () => {
    await request(app.getHttpServer())
      .post(`/recipes/${recipeId}/comments`)
      .set("Authorization", `Bearer ${lunaToken}`)
      .send({ text: "   " })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/recipes/${recipeId}/comments`)
      .send({ text: "Hi" })
      .expect(401);
  });

  it("likes and unlikes a comment", async () => {
    const liked = await request(app.getHttpServer())
      .post(`/comments/${SAMPLE_COMMENT_IDS.julesReply}/like`)
      .set("Authorization", `Bearer ${lunaToken}`)
      .expect(200);
    expect(liked.body).toEqual({ isLiked: true, likeCount: 1 });

    const unliked = await request(app.getHttpServer())
      .delete(`/comments/${SAMPLE_COMMENT_IDS.julesReply}/like`)
      .set("Authorization", `Bearer ${lunaToken}`)
      .expect(200);
    expect(unliked.body).toEqual({ isLiked: false, likeCount: 0 });
  });

  it("only lets the author delete, and deleting a thread removes its replies", async () => {
    await request(app.getHttpServer())
      .delete(`/comments/${SAMPLE_COMMENT_IDS.lunaOnMiso}`)
      .set("Authorization", `Bearer ${julesToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .delete(`/comments/${SAMPLE_COMMENT_IDS.lunaOnMiso}`)
      .set("Authorization", `Bearer ${lunaToken}`)
      .expect(204);

    const res = await request(app.getHttpServer()).get(`/recipes/${recipeId}/comments`).expect(200);
    const ids = res.body.flatMap((comment: { id: string; replies: { id: string }[] }) => [
      comment.id,
      ...comment.replies.map((reply) => reply.id),
    ]);
    expect(ids).not.toContain(SAMPLE_COMMENT_IDS.lunaOnMiso);
    expect(ids).not.toContain(SAMPLE_COMMENT_IDS.julesReply);
  });
});
