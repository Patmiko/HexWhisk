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
import type { UserMetadata } from "../user/dto/user-metadata";
import { CreateRecipeDto } from "./dto/create-recipe.dto";
import { RecipeQueryDto } from "./dto/recipe-query.dto";
import { UpdateRecipeDto } from "./dto/update-recipe.dto";
import { RecipesService } from "./recipes.service";

@ApiTags("Recipes")
@Controller("recipes")
export class RecipesController {
  constructor(private readonly recipesService: RecipesService) {}

  @Post()
  @ApiOperation({ summary: "Share a new recipe (optional cover photo in `photo`)" })
  @ApiConsumes("multipart/form-data", "application/json")
  @ApiResponse({ status: 201, description: "Recipe created." })
  @ApiResponse({ status: 400, description: "Invalid input." })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  @UseInterceptors(FileInterceptor("photo", imageUploadOptions))
  async create(
    @Body() dto: CreateRecipeDto,
    @CurrentUser() user: UserMetadata,
    @UploadedFile() photo?: Express.Multer.File,
  ) {
    return this.recipesService.create(dto, user.id, photo);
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
  @ApiOperation({ summary: "Edit a recipe (author, moderator or admin)" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiConsumes("multipart/form-data", "application/json")
  @ApiResponse({ status: 403, description: "Not your recipe." })
  @ApiResponse({ status: 404, description: "Recipe not found." })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  @UseInterceptors(FileInterceptor("photo", imageUploadOptions))
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateRecipeDto,
    @CurrentUser() user: UserMetadata,
    @UploadedFile() photo?: Express.Multer.File,
  ) {
    return this.recipesService.update(id, dto, user, photo);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete a recipe (author, moderator or admin)" })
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
