import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";

import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { OptionalAuthGuard } from "../auth/optional-auth.guard";
import { imageUploadOptions } from "../common/image-upload";
import { HOUR, RateLimit } from "../common/rate-limit";
import type { UserMetadata } from "../user/dto/user-metadata";
import { DeleteAccountDto } from "./dto/delete-account.dto";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { ProfilesService } from "./profiles.service";

@ApiTags("Profiles")
@Controller("profiles")
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get("me")
  @ApiOperation({ summary: "Your profile with counts (Profile tab)" })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async findMine(@CurrentUser() user: UserMetadata) {
    return this.profilesService.findMine(user.id);
  }

  @Patch("me")
  @ApiOperation({
    summary: "Edit your name, handle, bio, location, visibility (`isPublic`) or avatar (`avatar` file)",
  })
  @ApiConsumes("multipart/form-data", "application/json")
  @ApiResponse({ status: 409, description: "Handle already taken." })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  @RateLimit(30, HOUR)
  @UseInterceptors(FileInterceptor("avatar", imageUploadOptions))
  async updateMine(
    @CurrentUser() user: UserMetadata,
    @Body() dto: UpdateProfileDto,
    @UploadedFile() avatar?: Express.Multer.File,
  ) {
    return this.profilesService.updateMine(user.id, dto, avatar);
  }

  @Delete("me")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete your account and everything you posted (asks for your password)" })
  @ApiResponse({ status: 204, description: "Account deleted." })
  @ApiResponse({ status: 403, description: "Password is incorrect." })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  @RateLimit(5, HOUR)
  async deleteMine(@CurrentUser() user: UserMetadata, @Body() dto: DeleteAccountDto) {
    await this.profilesService.deleteMine(user.id, dto.password);
  }

  @Delete("me/avatar")
  @ApiOperation({ summary: "Remove your profile picture" })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async removeAvatar(@CurrentUser() user: UserMetadata) {
    return this.profilesService.removeAvatar(user.id);
  }

  @Get("me/activity")
  @ApiOperation({ summary: "Recent likes, comments and follows on your content" })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async activity(@CurrentUser() user: UserMetadata) {
    return this.profilesService.activity(user.id);
  }

  @Get(":handle")
  @ApiOperation({
    summary:
      "A cook's profile. Private profiles show only `creator` and `isPublic` to others. Their recipes: GET /recipes?authorId=<creator.id>",
  })
  @ApiParam({ name: "handle", example: "mikamoon" })
  @ApiResponse({ status: 404, description: "No such handle." })
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth("access-token")
  async findByHandle(@Param("handle") handle: string, @CurrentUser() user?: UserMetadata) {
    return this.profilesService.findByHandle(handle, user);
  }

  @Post(":handle/follow")
  @ApiOperation({ summary: "Follow a cook" })
  @ApiResponse({ status: 403, description: "The profile is private." })
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async follow(@Param("handle") handle: string, @CurrentUser() user: UserMetadata) {
    return this.profilesService.follow(user.id, handle);
  }

  @Delete(":handle/follow")
  @ApiOperation({ summary: "Unfollow a cook" })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async unfollow(@Param("handle") handle: string, @CurrentUser() user: UserMetadata) {
    return this.profilesService.unfollow(user.id, handle);
  }
}
