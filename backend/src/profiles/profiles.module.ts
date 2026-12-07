import { Module } from "@nestjs/common";

import { MediaModule } from "../media/media.module";
import { PrismaModule } from "../prisma/prisma.module";
import { ProfilesController } from "./profiles.controller";
import { ProfilesService } from "./profiles.service";

@Module({
  imports: [PrismaModule, MediaModule],
  controllers: [ProfilesController],
  providers: [ProfilesService],
})
export class ProfilesModule {}
