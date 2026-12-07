import path from "node:path";
import request from "supertest";

import type { INestApplication } from "@nestjs/common";

import { cleanDatabase } from "./clean-database";
import { createTestApp, loginAs } from "./helpers";
import { SAMPLE_RECIPE_IDS, SAMPLE_USERS, seedDatabase } from "./seed-database";

jest.setTimeout(20_000);

describe("Recipes (e2e)", () => {
  let app: INestApplication;
  let mikaToken: string;
  let lunaToken: string;
  let moderatorToken: string;
  let createdId: string;

  beforeAll(async () => {
    app = await createTestApp();
    await cleanDatabase();
    await seedDatabase();
    mikaToken = await loginAs(app, SAMPLE_USERS.mika.email);
    lunaToken = await loginAs(app, SAMPLE_USERS.luna.email);
    moderatorToken = await loginAs(app, SAMPLE_USERS.moderator.email);
  });

  afterAll(async () => {
    await app.close();
  });

  describe("GET /recipes", () => {
    it("lists recipes in the app's Recipe shape", async () => {
      const res = await request(app.getHttpServer()).get("/recipes").expect(200);

      expect(res.body).toHaveLength(5);
      const recipe = res.body[0];
      expect(recipe).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          title: expect.any(String),
          creator: expect.objectContaining({ id: expect.any(String), name: expect.any(String), handle: expect.any(String) }),
          cookTimeMinutes: expect.any(Number),
          difficulty: expect.any(String),
          servings: expect.any(Number),
          tags: expect.any(Array),
          nutritionPerServing: expect.objectContaining({ calories: expect.any(Number) }),
          ingredients: expect.any(Array),
          steps: expect.any(Array),
          likeCount: expect.any(Number),
          commentCount: expect.any(Number),
          isLiked: false,
          isSaved: false,
        }),
      );
      expect(recipe.creator).not.toHaveProperty("email");
    });

    it("sorts newest first by default", async () => {
      const res = await request(app.getHttpServer()).get("/recipes").expect(200);
      expect(res.body[0].id).toBe(SAMPLE_RECIPE_IDS.misoNoodles);
    });

    it("sorts by most loved and quickest", async () => {
      const loved = await request(app.getHttpServer()).get("/recipes?sort=mostLoved").expect(200);
      expect(loved.body[0].id).toBe(SAMPLE_RECIPE_IDS.misoNoodles);

      const quickest = await request(app.getHttpServer()).get("/recipes?sort=quickest").expect(200);
      expect(quickest.body[0].id).toBe(SAMPLE_RECIPE_IDS.strawberryToast);
    });

    it("searches title, author and ingredients", async () => {
      const byTitle = await request(app.getHttpServer()).get("/recipes?q=miso").expect(200);
      expect(byTitle.body.map((recipe: { id: string }) => recipe.id)).toContain(SAMPLE_RECIPE_IDS.misoNoodles);

      const byAuthor = await request(app.getHttpServer()).get("/recipes?q=jules").expect(200);
      expect(byAuthor.body).toHaveLength(3);

      const byIngredient = await request(app.getHttpServer()).get("/recipes?q=gochujang").expect(200);
      expect(byIngredient.body).toHaveLength(1);
    });

    it("requires every selected tag", async () => {
      const res = await request(app.getHttpServer()).get("/recipes?tags=quick,spicy").expect(200);
      expect(res.body.map((recipe: { id: string }) => recipe.id)).toEqual([SAMPLE_RECIPE_IDS.koreanNoodles]);
    });

    it("rejects unknown tags and sort orders", async () => {
      await request(app.getHttpServer()).get("/recipes?tags=crunchy").expect(400);
      await request(app.getHttpServer()).get("/recipes?sort=random").expect(400);
    });

    it("shows the viewer's like and save state when signed in", async () => {
      const res = await request(app.getHttpServer())
        .get(`/recipes/${SAMPLE_RECIPE_IDS.koreanNoodles}`)
        .set("Authorization", `Bearer ${mikaToken}`)
        .expect(200);
      expect(res.body.isLiked).toBe(true);
      expect(res.body.isSaved).toBe(true);
    });
  });

  describe("GET /recipes/:id", () => {
    it("returns 404 for a missing recipe and 400 for a bad id", async () => {
      await request(app.getHttpServer()).get("/recipes/00000000-0000-4000-8000-999999999999").expect(404);
      await request(app.getHttpServer()).get("/recipes/not-a-uuid").expect(400);
    });
  });

  describe("POST /recipes", () => {
    it("requires sign-in", async () => {
      await request(app.getHttpServer()).post("/recipes").send({}).expect(401);
    });

    it("creates a recipe from the share form with a photo", async () => {
      const res = await request(app.getHttpServer())
        .post("/recipes")
        .set("Authorization", `Bearer ${lunaToken}`)
        .field("title", "Sesame cucumber salad")
        .field("servings", "2")
        .field("cookTimeMinutes", "10")
        .field("tags", "vegetarian,quick")
        .field("ingredientsText", "2 cucumbers\n1 tbsp sesame oil\n1/2 tsp salt\nchili flakes to taste")
        .field("preparationText", "1. Smash the cucumbers.\n2. Toss with oil and salt.")
        .field("calories", "90")
        .attach("photo", path.join(__dirname, "media", "test-image.png"))
        .expect(201);

      createdId = res.body.id;
      expect(res.body).toMatchObject({
        title: "Sesame cucumber salad",
        creator: { handle: SAMPLE_USERS.luna.handle },
        difficulty: "easy",
        tags: ["vegetarian", "quick"],
        steps: ["Smash the cucumbers.", "Toss with oil and salt."],
        nutritionPerServing: { calories: 90, proteinGrams: 0, carbsGrams: 0, fatGrams: 0 },
        ingredients: [
          { amount: 2, unit: "piece", name: "cucumbers" },
          { amount: 1, unit: "tbsp", name: "sesame oil" },
          { amount: 0.5, unit: "tsp", name: "salt" },
          { amount: null, unit: "piece", name: "chili flakes to taste" },
        ],
        likeCount: 0,
      });
      expect(res.body.photoUrl).toMatch(/^\/media\/recipes\/.+\.png$/u);
    });

    it("validates the form", async () => {
      await request(app.getHttpServer())
        .post("/recipes")
        .set("Authorization", `Bearer ${lunaToken}`)
        .send({ title: "", servings: 0, cookTimeMinutes: 5, ingredientsText: "x", preparationText: "y" })
        .expect(400);
    });
  });

  describe("PATCH /recipes/:id", () => {
    it("lets the author edit", async () => {
      const res = await request(app.getHttpServer())
        .patch(`/recipes/${createdId}`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .send({ title: "Smashed cucumber salad", difficulty: "medium" })
        .expect(200);
      expect(res.body).toMatchObject({ title: "Smashed cucumber salad", difficulty: "medium" });
    });

    it("forbids other users", async () => {
      await request(app.getHttpServer())
        .patch(`/recipes/${createdId}`)
        .set("Authorization", `Bearer ${mikaToken}`)
        .send({ title: "Mine now" })
        .expect(403);
    });
  });

  describe("likes and saves", () => {
    it("likes and unlikes", async () => {
      const liked = await request(app.getHttpServer())
        .post(`/recipes/${createdId}/like`)
        .set("Authorization", `Bearer ${mikaToken}`)
        .expect(200);
      expect(liked.body).toEqual({ isLiked: true, likeCount: 1 });

      await request(app.getHttpServer())
        .post(`/recipes/${createdId}/like`)
        .set("Authorization", `Bearer ${mikaToken}`)
        .expect(200);

      const unliked = await request(app.getHttpServer())
        .delete(`/recipes/${createdId}/like`)
        .set("Authorization", `Bearer ${mikaToken}`)
        .expect(200);
      expect(unliked.body).toEqual({ isLiked: false, likeCount: 0 });
    });

    it("saves and lists saved recipes", async () => {
      await request(app.getHttpServer())
        .post(`/recipes/${createdId}/save`)
        .set("Authorization", `Bearer ${mikaToken}`)
        .expect(200);

      const saved = await request(app.getHttpServer())
        .get("/recipes/saved")
        .set("Authorization", `Bearer ${mikaToken}`)
        .expect(200);
      expect(saved.body[0].id).toBe(createdId);
      expect(saved.body).toHaveLength(3);

      await request(app.getHttpServer())
        .delete(`/recipes/${createdId}/save`)
        .set("Authorization", `Bearer ${mikaToken}`)
        .expect(200);
    });
  });

  describe("DELETE /recipes/:id", () => {
    it("forbids other users and lets a moderator delete", async () => {
      await request(app.getHttpServer())
        .delete(`/recipes/${createdId}`)
        .set("Authorization", `Bearer ${mikaToken}`)
        .expect(403);
      await request(app.getHttpServer())
        .delete(`/recipes/${createdId}`)
        .set("Authorization", `Bearer ${moderatorToken}`)
        .expect(204);
      await request(app.getHttpServer()).get(`/recipes/${createdId}`).expect(404);
    });
  });
});
