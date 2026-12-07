import request from "supertest";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";

import { AppModule } from "../src/app.module";
import { EmailService } from "../src/email/email.service";
import { configureApp } from "../src/setup-app";
import { SAMPLE_PASSWORD } from "./seed-database";

/** Fake email service: tests never send real mail or need SMTP settings. */
export function createEmailServiceMock() {
  return {
    sendVerificationMail: jest.fn().mockResolvedValue(undefined),
    sendPasswordResetMail: jest.fn().mockResolvedValue(undefined),
  };
}

/** Boots the app configured exactly like `main.ts`, with email replaced by a mock. */
export async function createTestApp(
  emailService: ReturnType<typeof createEmailServiceMock> = createEmailServiceMock(),
): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(EmailService)
    .useValue(emailService)
    .compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

/** Logs in a seeded user and returns their access token. */
export async function loginAs(app: INestApplication, email: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post("/auth/login")
    .send({ email, password: SAMPLE_PASSWORD })
    .expect(200);
  return response.body.access_token as string;
}
