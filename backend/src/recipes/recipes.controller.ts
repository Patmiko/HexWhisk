import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileFieldsInterceptor, FilesInterceptor } from "@nestjs/platform-express";
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";

import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { OptionalAuthGuard } from "../auth/optional-auth.guard";
import { MAX_RECIPE_MEDIA, mediaUploadOptions } from "../common/image-upload";
import { HOUR, RateLimit } from "../common/rate-limit";
import { CleanupUploadsInterceptor } from "../media/cleanup-uploads.interceptor";
import type { UserMetadata } from "../user/dto/user-metadata";
import { AddRecipeMediaDto } from "./dto/add-recipe-media.dto";
import { CreateRecipeDto } from "./dto/create-recipe.dto";
import { RecipeQueryDto } from "./dto/recipe-query.dto";
import { ReorderRecipeMediaDto } from "./dto/reorder-recipe-media.dto";
import { UpdateRecipeDto } from "./dto/update-recipe.dto";
import { RecipesService } from "./recipes.service";

@ApiTags("Recipes")
@Controller("recipes")
export class RecipesController {
  constructor(private readonly recipesService: RecipesService) {}

  @Post()
  @ApiOperation({ summary: "Share a new recipe with up to 10 photos or videos in `media`" })
  @ApiConsumes("multipart/form-data", "application/json")
  @ApiResponse({ status: 201, description: "Recipe created." })
  @ApiResponse({ status: 400, description: "Invalid input." })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  @RateLimit(30, HOUR)
  @UseInterceptors(
    FilesInterceptor("media", MAX_RECIPE_MEDIA, mediaUploadOptions),
    CleanupUploadsInterceptor,
  )
  async create(
    @Body() dto: CreateRecipeDto,
    @CurrentUser() user: UserMetadata,
    @UploadedFiles() media?: Express.Multer.File[],
  ) {
    return this.recipesService.create(dto, user.id, media ?? []);
  }

  @Get()
  @ApiOperation({ summary: "List recipes with search, tag filter and sort (Discover, Search)" })
  @ApiResponse({ status: 200, description: "List of recipes." })
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth("access-token")
  async findAll(@Query() query: RecipeQueryDto, @CurrentUser() user?: UserMetadata) {
    return this.recipesService.findAll(query, user?.id);
  }

  @Get("saved")
  @ApiOperation({ summary: "Recipes the signed-in user saved, newest first" })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async findSaved(@CurrentUser() user: UserMetadata) {
    return this.recipesService.findSaved(user.id);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get one recipe" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiResponse({ status: 404, description: "Recipe not found." })
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth("access-token")
  async findOne(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user?: UserMetadata,
  ) {
    return this.recipesService.findOne(id, user?.id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Edit a recipe's text fields (author, moderator or admin)" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiResponse({ status: 403, description: "Not your recipe." })
  @ApiResponse({ status: 404, description: "Recipe not found." })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateRecipeDto,
    @CurrentUser() user: UserMetadata,
  ) {
    return this.recipesService.update(id, dto, user);
  }

  @Post(":id/media")
  @ApiOperation({ summary: "Add a photo or video to the end of the gallery (author or staff)" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({ type: AddRecipeMediaDto })
  @ApiResponse({ status: 201, description: "The updated recipe." })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  @RateLimit(60, HOUR)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: "file", maxCount: 1 },
        { name: "thumbnail", maxCount: 1 },
      ],
      mediaUploadOptions,
    ),
    CleanupUploadsInterceptor,
  )
  async addMedia(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: UserMetadata,
    @UploadedFiles()
    files?: { file?: Express.Multer.File[]; thumbnail?: Express.Multer.File[] },
  ) {
    return this.recipesService.addMedia(id, user, files?.file?.[0], files?.thumbnail?.[0]);
  }

  @Patch(":id/media")
  @ApiOperation({ summary: "Reorder the gallery; the first item becomes the cover" })
  @ApiParam({ name: "id", format: "uuid" })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async reorderMedia(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: ReorderRecipeMediaDto,
    @CurrentUser() user: UserMetadata,
  ) {
    return this.recipesService.reorderMedia(id, dto.mediaIds, user);
  }

  @Delete(":id/media/:mediaId")
  @ApiOperation({ summary: "Remove a photo or video from the gallery" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiParam({ name: "mediaId", format: "uuid" })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async removeMedia(
    @Param("id", ParseUUIDPipe) id: string,
    @Param("mediaId", ParseUUIDPipe) mediaId: string,
    @CurrentUser() user: UserMetadata,
  ) {
    return this.recipesService.removeMedia(id, mediaId, user);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete a recipe with its photos and videos (author, moderator or admin)" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiResponse({ status: 204, description: "Recipe deleted." })
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async remove(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: UserMetadata) {
    await this.recipesService.remove(id, user);
  }

  @Post(":id/like")
  @ApiOperation({ summary: "Like a recipe" })
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async like(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: UserMetadata) {
    return this.recipesService.like(id, user.id);
  }

  @Delete(":id/like")
  @ApiOperation({ summary: "Remove your like" })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async unlike(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: UserMetadata) {
    return this.recipesService.unlike(id, user.id);
  }

  @Post(":id/save")
  @ApiOperation({ summary: "Save a recipe to your Saved list" })
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async save(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: UserMetadata) {
    return this.recipesService.save(id, user.id);
  }

  @Delete(":id/save")
  @ApiOperation({ summary: "Remove a recipe from your Saved list" })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async unsave(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: UserMetadata) {
    return this.recipesService.unsave(id, user.id);
  }
}
