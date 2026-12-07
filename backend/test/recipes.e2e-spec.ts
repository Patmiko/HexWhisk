import fs from "node:fs";
import path from "node:path";
import request from "supertest";

import type { INestApplication } from "@nestjs/common";

import { cleanDatabase } from "./clean-database";
import { createTestApp, expectUploadRejected, loginAs } from "./helpers";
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

    it("creates a recipe from the share form with a photo and a video", async () => {
      const res = await request(app.getHttpServer())
        .post("/recipes")
        .set("Authorization", `Bearer ${lunaToken}`)
        .field("title", "Sesame cucumber salad")
        .field("servings", "2")
        .field("cookTimeMinutes", "10")
        .field("tags", "vegetarian,quick")
        .field(
          "ingredients",
          JSON.stringify([
            { amount: 2, unit: null, name: "cucumbers" },
            { amount: 1, unit: "tbsp", name: "sesame oil" },
            { amount: 0.5, unit: "tsp", name: "salt" },
            { amount: 1, unit: "pinch", name: "sugar" },
            { amount: null, unit: null, name: "chili flakes to taste" },
          ]),
        )
        .field("steps", JSON.stringify(["Smash the cucumbers.", "Toss with oil and salt."]))
        .field("calories", "90")
        .attach("media", path.join(__dirname, "media", "test-image.png"))
        .attach("media", Buffer.from("fake video"), "clip.mp4")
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
          { amount: 2, unit: null, name: "cucumbers" },
          { amount: 1, unit: "tbsp", name: "sesame oil" },
          { amount: 0.5, unit: "tsp", name: "salt" },
          { amount: 1, unit: "pinch", name: "sugar" },
          { amount: null, unit: null, name: "chili flakes to taste" },
        ],
        likeCount: 0,
      });
      expect(res.body.photoUrl).toMatch(/^\/media\/recipes\/.+\.png$/u);
      expect(res.body.media).toEqual([
        { id: expect.any(String), type: "image", url: res.body.photoUrl, thumbnailUrl: null },
        {
          id: expect.any(String),
          type: "video",
          url: expect.stringMatching(/^\/media\/recipes\/.+\.mp4$/u),
          thumbnailUrl: null,
        },
      ]);
    });

    it("validates the form", async () => {
      await request(app.getHttpServer())
        .post("/recipes")
        .set("Authorization", `Bearer ${lunaToken}`)
        .send({
          title: "",
          servings: 0,
          cookTimeMinutes: 5,
          ingredients: [{ amount: 1, unit: null, name: "x" }],
          steps: ["y"],
        })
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

  describe("more cases", () => {
    const testImage = path.join(__dirname, "media", "test-image.png");
    const missingId = "00000000-0000-4000-8000-999999999999";
    const fileOf = (photoUrl: string) => path.join(process.cwd(), photoUrl);

    it("treats an invalid token as a visitor instead of failing", async () => {
      const res = await request(app.getHttpServer())
        .get("/recipes")
        .set("Authorization", "Bearer not-a-real-token")
        .expect(200);
      expect(res.body.length).toBeGreaterThan(0);
      expect(res.body.every((recipe: { isLiked: boolean }) => !recipe.isLiked)).toBe(true);
    });

    it("paginates with limit and offset", async () => {
      const first = await request(app.getHttpServer()).get("/recipes?sort=quickest&limit=2").expect(200);
      const second = await request(app.getHttpServer())
        .get("/recipes?sort=quickest&limit=2&offset=1")
        .expect(200);
      expect(first.body).toHaveLength(2);
      expect(second.body).toHaveLength(2);
      expect(second.body[0].id).toBe(first.body[1].id);
    });

    it("filters by author and validates the filter", async () => {
      const res = await request(app.getHttpServer())
        .get(`/recipes?authorId=${SAMPLE_USERS.jules.id}`)
        .expect(200);
      expect(res.body).toHaveLength(3);
      expect(res.body.every((recipe: { creator: { handle: string } }) => recipe.creator.handle === "julespark")).toBe(true);

      await request(app.getHttpServer()).get("/recipes?authorId=nope").expect(400);
      await request(app.getHttpServer()).get("/recipes?limit=101").expect(400);
    });

    it("needs sign-in and an existing recipe to like or save", async () => {
      await request(app.getHttpServer()).post(`/recipes/${SAMPLE_RECIPE_IDS.misoNoodles}/like`).expect(401);
      await request(app.getHttpServer()).get("/recipes/saved").expect(401);
      await request(app.getHttpServer())
        .post(`/recipes/${missingId}/like`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(404);
      await request(app.getHttpServer())
        .post(`/recipes/${missingId}/save`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(404);
    });

    it("replaces ingredients and steps on edit, and lets the author delete", async () => {
      const created = await request(app.getHttpServer())
        .post("/recipes")
        .set("Authorization", `Bearer ${lunaToken}`)
        .send({
          title: "Soft eggs",
          servings: 1,
          cookTimeMinutes: 6,
          ingredients: [{ amount: 2, unit: null, name: "eggs" }],
          steps: ["Boil."],
        })
        .expect(201);

      const edited = await request(app.getHttpServer())
        .patch(`/recipes/${created.body.id}`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .send({
          ingredients: [
            { amount: 3, unit: null, name: "eggs" },
            { amount: 1, unit: "tsp", name: "salt" },
          ],
          steps: ["Whisk.", "Fry."],
        })
        .expect(200);
      expect(edited.body.ingredients).toEqual([
        { amount: 3, unit: null, name: "eggs" },
        { amount: 1, unit: "tsp", name: "salt" },
      ]);
      expect(edited.body.steps).toEqual(["Whisk.", "Fry."]);

      await request(app.getHttpServer())
        .delete(`/recipes/${created.body.id}`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(204);
      await request(app.getHttpServer()).get(`/recipes/${created.body.id}`).expect(404);
    });

    const createWithPhoto = async (title: string) =>
      request(app.getHttpServer())
        .post("/recipes")
        .set("Authorization", `Bearer ${lunaToken}`)
        .field("title", title)
        .field("servings", "1")
        .field("cookTimeMinutes", "5")
        .field("ingredients", JSON.stringify([{ amount: 1, unit: null, name: "egg" }]))
        .field("steps", JSON.stringify(["Cook."]))
        .attach("media", testImage)
        .expect(201);

    it("manages the gallery: add a video with a thumbnail, reorder, remove, delete", async () => {
      const created = await createWithPhoto("Gallery test");
      const recipeId: string = created.body.id;
      const photo = created.body.media[0];
      expect(fs.existsSync(fileOf(photo.url))).toBe(true);

      const added = await request(app.getHttpServer())
        .post(`/recipes/${recipeId}/media`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .attach("file", Buffer.from("fake video"), "clip.mov")
        .attach("thumbnail", testImage)
        .expect(201);
      expect(added.body.media).toHaveLength(2);
      const video = added.body.media[1];
      expect(video).toMatchObject({
        type: "video",
        url: expect.stringMatching(/\.mov$/u),
        thumbnailUrl: expect.stringMatching(/\.png$/u),
      });
      expect(added.body.photoUrl).toBe(photo.url);
      expect(fs.existsSync(fileOf(video.url))).toBe(true);
      expect(fs.existsSync(fileOf(video.thumbnailUrl))).toBe(true);

      const reordered = await request(app.getHttpServer())
        .patch(`/recipes/${recipeId}/media`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .send({ mediaIds: [video.id, photo.id] })
        .expect(200);
      expect(reordered.body.media.map((item: { id: string }) => item.id)).toEqual([video.id, photo.id]);
      expect(reordered.body.photoUrl).toBe(video.thumbnailUrl);

      await request(app.getHttpServer())
        .patch(`/recipes/${recipeId}/media`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .send({ mediaIds: [video.id] })
        .expect(400);

      const removed = await request(app.getHttpServer())
        .delete(`/recipes/${recipeId}/media/${photo.id}`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(200);
      expect(removed.body.media).toEqual([video]);
      expect(fs.existsSync(fileOf(photo.url))).toBe(false);

      await request(app.getHttpServer())
        .delete(`/recipes/${recipeId}`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(204);
      expect(fs.existsSync(fileOf(video.url))).toBe(false);
      expect(fs.existsSync(fileOf(video.thumbnailUrl))).toBe(false);
    });

    it("only lets the author or staff change the gallery", async () => {
      const created = await createWithPhoto("Not yours");
      const recipeId: string = created.body.id;
      const photoId: string = created.body.media[0].id;

      await request(app.getHttpServer())
        .post(`/recipes/${recipeId}/media`)
        .set("Authorization", `Bearer ${mikaToken}`)
        .attach("file", testImage)
        .expect(403);
      await request(app.getHttpServer())
        .delete(`/recipes/${recipeId}/media/${photoId}`)
        .set("Authorization", `Bearer ${mikaToken}`)
        .expect(403);
      await request(app.getHttpServer()).post(`/recipes/${recipeId}/media`).expect(401);

      await request(app.getHttpServer())
        .post(`/recipes/${recipeId}/media`)
        .set("Authorization", `Bearer ${moderatorToken}`)
        .attach("file", testImage)
        .expect(201);

      await request(app.getHttpServer())
        .delete(`/recipes/${recipeId}`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(204);
    });

    it("validates gallery requests", async () => {
      const created = await createWithPhoto("Validation test");
      const recipeId: string = created.body.id;

      await request(app.getHttpServer())
        .post(`/recipes/${recipeId}/media`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .field("caption", "no file")
        .expect(400);
      await request(app.getHttpServer())
        .post(`/recipes/${recipeId}/media`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .attach("file", testImage)
        .attach("thumbnail", testImage)
        .expect(400);
      await request(app.getHttpServer())
        .delete(`/recipes/${recipeId}/media/${missingId}`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(404);
      await request(app.getHttpServer())
        .post(`/recipes/${missingId}/media`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .attach("file", testImage)
        .expect(404);

      await request(app.getHttpServer())
        .delete(`/recipes/${recipeId}`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(204);
    });

    it("rejects a file that is not a photo or video", async () => {
      await request(app.getHttpServer())
        .post("/recipes")
        .set("Authorization", `Bearer ${lunaToken}`)
        .field("title", "Bad file")
        .field("servings", "1")
        .field("cookTimeMinutes", "5")
        .field("ingredients", JSON.stringify([{ amount: 1, unit: null, name: "egg" }]))
        .field("steps", JSON.stringify(["Cook."]))
        .attach("media", Buffer.from("not an image"), "notes.txt")
        .expect(400);
    });

    it("rejects more than 10 files", async () => {
      let upload = request(app.getHttpServer())
        .post("/recipes")
        .set("Authorization", `Bearer ${lunaToken}`)
        .field("title", "Too many photos")
        .field("servings", "1")
        .field("cookTimeMinutes", "5")
        .field("ingredients", JSON.stringify([{ amount: 1, unit: null, name: "egg" }]))
        .field("steps", JSON.stringify(["Cook."]));
      for (let index = 0; index < 11; index++) {
        upload = upload.attach("media", testImage);
      }
      await expectUploadRejected(upload, 400);
    });
  });

  describe("form validation", () => {
    const validRecipe = {
      title: "Plain rice",
      servings: 2,
      cookTimeMinutes: 15,
      ingredients: [{ amount: 200, unit: "g", name: "rice" }],
      steps: ["Cook the rice."],
    };

    it("stores any unit as written, and no unit for countable items", async () => {
      const res = await request(app.getHttpServer())
        .post("/recipes")
        .set("Authorization", `Bearer ${lunaToken}`)
        .send({
          ...validRecipe,
          ingredients: [
            { amount: 1, unit: "heaped tablespoon", name: "sugar" },
            { amount: 3, unit: null, name: "eggs" },
            { amount: null, unit: null, name: "salt to taste" },
          ],
        })
        .expect(201);
      expect(res.body.ingredients).toEqual([
        { amount: 1, unit: "heaped tablespoon", name: "sugar" },
        { amount: 3, unit: null, name: "eggs" },
        { amount: null, unit: null, name: "salt to taste" },
      ]);

      await request(app.getHttpServer())
        .delete(`/recipes/${res.body.id}`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(204);
    });

    it("rejects ingredients sent as plain text in a form", async () => {
      await request(app.getHttpServer())
        .post("/recipes")
        .set("Authorization", `Bearer ${lunaToken}`)
        .field("title", "Plain text")
        .field("servings", "1")
        .field("cookTimeMinutes", "5")
        .field("ingredients", "200 g rice")
        .field("steps", JSON.stringify(["Cook."]))
        .expect(400);
    });

    it("accepts a valid difficulty", async () => {
      const res = await request(app.getHttpServer())
        .post("/recipes")
        .set("Authorization", `Bearer ${lunaToken}`)
        .send({ ...validRecipe, difficulty: "hard" })
        .expect(201);
      expect(res.body.difficulty).toBe("hard");

      await request(app.getHttpServer())
        .delete(`/recipes/${res.body.id}`)
        .set("Authorization", `Bearer ${lunaToken}`)
        .expect(204);
    });

    it.each([
      ["an unknown difficulty", { difficulty: "extreme" }],
      ["an unknown tag", { tags: ["crunchy"] }],
      ["too many servings", { servings: 51 }],
      ["a cook time over a day", { cookTimeMinutes: 1441 }],
      ["negative calories", { calories: -1 }],
      ["an unknown field", { rating: 5 }],
      ["the old text fields", { ingredientsText: "200 g rice" }],
      ["no ingredients", { ingredients: [] }],
      ["an ingredient without a name", { ingredients: [{ amount: 1, unit: "g" }] }],
      ["a negative amount", { ingredients: [{ amount: -1, unit: "g", name: "rice" }] }],
      ["an empty step", { steps: ["  "] }],
    ])("rejects %s", async (_case, override) => {
      await request(app.getHttpServer())
        .post("/recipes")
        .set("Authorization", `Bearer ${lunaToken}`)
        .send({ ...validRecipe, ...override })
        .expect(400);
    });

    it.each([
      ["title", { title: null }],
      ["servings", { servings: null }],
      ["tags", { tags: null }],
      ["ingredients", { ingredients: null }],
      ["steps", { steps: null }],
      ["difficulty", { difficulty: null }],
    ])("rejects a null %s on edit", async (_field, body) => {
      await request(app.getHttpServer())
        .patch(`/recipes/${SAMPLE_RECIPE_IDS.misoNoodles}`)
        .set("Authorization", `Bearer ${mikaToken}`)
        .send(body)
        .expect(400);
    });

    it("rejects an invalid difficulty on edit", async () => {
      await request(app.getHttpServer())
        .patch(`/recipes/${SAMPLE_RECIPE_IDS.misoNoodles}`)
        .set("Authorization", `Bearer ${mikaToken}`)
        .send({ difficulty: "extreme" })
        .expect(400);
    });
  });
});
