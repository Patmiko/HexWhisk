import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";

import { AuthGuard } from "../auth/auth.guard";
import { CurrentUser } from "../auth/current-user.decorator";
import { OptionalAuthGuard } from "../auth/optional-auth.guard";
import type { UserMetadata } from "../user/dto/user-metadata";
import { CommentsService } from "./comments.service";
import { CreateCommentDto } from "./dto/create-comment.dto";

@ApiTags("Comments")
@Controller()
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get("recipes/:recipeId/comments")
  @ApiOperation({ summary: "Comments on a recipe, newest first, with replies" })
  @ApiParam({ name: "recipeId", format: "uuid" })
  @ApiResponse({ status: 404, description: "Recipe not found." })
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth("access-token")
  async findForRecipe(
    @Param("recipeId", ParseUUIDPipe) recipeId: string,
    @CurrentUser() user?: UserMetadata,
  ) {
    return this.commentsService.findForRecipe(recipeId, user?.id);
  }

  @Post("recipes/:recipeId/comments")
  @ApiOperation({ summary: "Comment on a recipe or reply to a comment" })
  @ApiParam({ name: "recipeId", format: "uuid" })
  @ApiResponse({ status: 201, description: "Comment created." })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async create(
    @Param("recipeId", ParseUUIDPipe) recipeId: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() user: UserMetadata,
  ) {
    return this.commentsService.create(recipeId, dto, user.id);
  }

  @Delete("comments/:id")
  @ApiOperation({ summary: "Delete a comment (author, moderator or admin)" })
  @ApiParam({ name: "id", format: "uuid" })
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async remove(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: UserMetadata) {
    await this.commentsService.remove(id, user);
  }

  @Post("comments/:id/like")
  @ApiOperation({ summary: "Like a comment" })
  @ApiParam({ name: "id", format: "uuid" })
  @HttpCode(HttpStatus.OK)
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async like(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: UserMetadata) {
    return this.commentsService.like(id, user.id);
  }

  @Delete("comments/:id/like")
  @ApiOperation({ summary: "Remove your like from a comment" })
  @ApiParam({ name: "id", format: "uuid" })
  @UseGuards(AuthGuard)
  @ApiBearerAuth("access-token")
  async unlike(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: UserMetadata) {
    return this.commentsService.unlike(id, user.id);
  }
}
