import { Module } from "@nestjs/common";

import { MediaModule } from "../media/media.module";
import { PrismaModule } from "../prisma/prisma.module";
import { RecipesController } from "./recipes.controller";
import { RecipesService } from "./recipes.service";

@Module({
  imports: [PrismaModule, MediaModule],
  controllers: [RecipesController],
  providers: [RecipesService],
})
export class RecipesModule {}
