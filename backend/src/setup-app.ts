import { ValidationPipe } from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

/** Global validation and Swagger docs. Shared by `main.ts` and the e2e tests so both behave the same. */
export function configureApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidUnknownValues: true,
      forbidNonWhitelisted: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle("HexWhisk API")
    .setDescription("Backend for the HexWhisk iOS recipe app")
    .setVersion("1.0")
    .addBearerAuth({ type: "http", scheme: "bearer", bearerFormat: "JWT" }, "access-token")
    .build();
  SwaggerModule.setup("api", app, SwaggerModule.createDocument(app, config));
}
