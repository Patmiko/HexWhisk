import request from "supertest";

import type { INestApplication } from "@nestjs/common";

import { cleanDatabase } from "./clean-database";
import { createTestApp } from "./helpers";
import { seedDatabase } from "./seed-database";

jest.setTimeout(60_000);

describe("Rate limiting (e2e)", () => {
  let app: INestApplication;
  const previous = process.env.RATE_LIMIT_DISABLED;

  beforeAll(async () => {
    process.env.RATE_LIMIT_DISABLED = "false";
    app = await createTestApp();
    await cleanDatabase();
    await seedDatabase();
  });

  afterAll(async () => {
    await app.close();
    if (previous === undefined) {
      delete process.env.RATE_LIMIT_DISABLED;
    } else {
      process.env.RATE_LIMIT_DISABLED = previous;
    }
  });

  it("answers 429 with Retry-After after 20 login attempts", async () => {
    for (let attempt = 0; attempt < 20; attempt++) {
      await request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: "nobody@hexwhisk.app", password: "wrong-password" })
        .expect(401);
    }
    const res = await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email: "nobody@hexwhisk.app", password: "wrong-password" })
      .expect(429);
    expect(Number(res.headers["retry-after"])).toBeGreaterThan(0);
  });

  it("limits each endpoint separately", async () => {
    await request(app.getHttpServer())
      .post("/auth/forgot-password")
      .send({ email: "nobody@hexwhisk.app" })
      .expect(200);
  });
});
