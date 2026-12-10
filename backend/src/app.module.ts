import path from "node:path";

import { Module } from "@nestjs/common";
import { ScheduleModule } from "@nestjs/schedule";
import { ServeStaticModule } from "@nestjs/serve-static";

import { AppConfigModule } from "./app-config/app-config.module";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { AuthTokenModule } from "./auth/auth-token.module";
import { AuthModule } from "./auth/auth.module";
import { CommentsModule } from "./comments/comments.module";
import { MediaModule } from "./media/media.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ProfilesModule } from "./profiles/profiles.module";
import { RecipesModule } from "./recipes/recipes.module";
import { UserModule } from "./user/user.module";

@Module({
  imports: [
    PrismaModule,
    AuthTokenModule,
    ScheduleModule.forRoot(),
    // Uploaded images live in <project>/media and are served at /media/...
    ServeStaticModule.forRoot({
      rootPath: path.join(process.cwd(), "media"),
      serveRoot: "/media",
    }),
    AuthModule,
    UserModule,
    MediaModule,
    RecipesModule,
    CommentsModule,
    ProfilesModule,
    AppConfigModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
