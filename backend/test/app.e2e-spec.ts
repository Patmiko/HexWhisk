import request from "supertest";

import type { INestApplication } from "@nestjs/common";

import { createTestApp } from "./helpers";

jest.setTimeout(20_000);

describe("AppController (e2e)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET / answers with the API title (and status 418, on purpose)", async () => {
    const res = await request(app.getHttpServer()).get("/").expect(418);
    expect(res.body).toMatchObject({ title: "HexWhisk API" });
  });

  it("publishes the upload limits the server enforces", async () => {
    const res = await request(app.getHttpServer()).get("/config/upload-limits").expect(200);
    expect(res.body).toEqual({
      maxRecipeMedia: 10,
      maxCommentImages: 4,
      maxImageBytes: 10 * 1024 * 1024,
      maxVideoBytes: 200 * 1024 * 1024,
      imageTypes: expect.arrayContaining(["image/png", "image/jpeg", "image/heic"]),
      videoTypes: ["video/mp4", "video/quicktime"],
    });
  });

  it("serves the Swagger docs at /api", async () => {
    await request(app.getHttpServer()).get("/api").expect(200);
  });
});
