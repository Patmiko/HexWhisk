import { Module } from "@nestjs/common";

import { MediaModule } from "../media/media.module";
import { PrismaModule } from "../prisma/prisma.module";
import { CommentsController } from "./comments.controller";
import { CommentsService } from "./comments.service";

@Module({
  imports: [PrismaModule, MediaModule],
  controllers: [CommentsController],
  providers: [CommentsService],
})
export class CommentsModule {}
