import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";

import { assertCanModify } from "../auth/permissions";
import { MAX_COMMENT_IMAGES } from "../common/image-upload";
import { MediaService } from "../media/media.service";
import { PrismaService } from "../prisma/prisma.service";
import type { UserMetadata } from "../user/dto/user-metadata";
import type { CommentResponse } from "./comment.mapper";
import { commentInclude, singleCommentInclude, toCommentResponse } from "./comment.mapper";
import type { CreateCommentDto } from "./dto/create-comment.dto";

export interface CommentLikeState {
  isLiked: boolean;
  likeCount: number;
}

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  /** Top-level comments, newest first, each with its replies (oldest first). */
  async findForRecipe(recipeId: string, viewerId?: string): Promise<CommentResponse[]> {
    await this.ensureRecipeExists(recipeId);
    const comments = await this.prisma.comment.findMany({
      where: { recipeId, parentId: null },
      orderBy: { createdAt: "desc" },
      include: commentInclude(viewerId),
    });
    return comments.map((comment) => toCommentResponse(comment));
  }

  async create(
    recipeId: string,
    dto: CreateCommentDto,
    authorId: string,
    images: Express.Multer.File[] = [],
  ): Promise<CommentResponse> {
    if (images.length > MAX_COMMENT_IMAGES) {
      throw new BadRequestException(
        `A comment can have at most ${String(MAX_COMMENT_IMAGES)} images`,
      );
    }
    await this.ensureRecipeExists(recipeId);

    let parentId: string | null = null;
    let mentionedUserId: string | null = null;
    if (dto.parentId !== undefined) {
      const parent = await this.prisma.comment.findUnique({
        where: { id: dto.parentId },
        select: { id: true, recipeId: true, parentId: true, authorId: true },
      });
      if (parent === null) {
        throw new NotFoundException(`Comment ${dto.parentId} not found`);
      }
      if (parent.recipeId !== recipeId) {
        throw new BadRequestException("You can only reply to comments on the same recipe");
      }
      // Threads are one level deep: a reply to a reply joins the thread and mentions that reply's author.
      parentId = parent.parentId ?? parent.id;
      if (parent.parentId !== null && parent.authorId !== authorId) {
        mentionedUserId = parent.authorId;
      }
    }

    const urls = await this.media.saveAllImages("comments", images);
    try {
      const comment = await this.prisma.comment.create({
        data: {
          text: dto.text,
          recipeId,
          authorId,
          parentId,
          mentionedUserId,
          images: { create: urls.map((url, position) => ({ url, position })) },
        },
        include: singleCommentInclude(authorId),
      });
      return toCommentResponse(comment);
    } catch (error) {
      await this.media.deleteFiles(urls);
      throw error;
    }
  }

  /** Deleting a top-level comment also deletes its replies and every image in the thread. */
  async remove(id: string, user: UserMetadata): Promise<void> {
    const comment = await this.prisma.comment.findUnique({
      where: { id },
      select: {
        authorId: true,
        images: { select: { url: true } },
        replies: { select: { images: { select: { url: true } } } },
      },
    });
    if (comment === null) {
      throw new NotFoundException(`Comment ${id} not found`);
    }
    assertCanModify(user, comment.authorId, "comments");
    await this.prisma.comment.delete({ where: { id } });
    await this.media.deleteFiles([
      ...comment.images.map((image) => image.url),
      ...comment.replies.flatMap((reply) => reply.images.map((image) => image.url)),
    ]);
  }

  async like(commentId: string, userId: string): Promise<CommentLikeState> {
    await this.findOrFail(commentId);
    await this.prisma.commentLike.upsert({
      where: { userId_commentId: { userId, commentId } },
      create: { userId, commentId },
      update: {},
    });
    return { isLiked: true, likeCount: await this.likeCount(commentId) };
  }

  async unlike(commentId: string, userId: string): Promise<CommentLikeState> {
    await this.findOrFail(commentId);
    await this.prisma.commentLike.deleteMany({ where: { userId, commentId } });
    return { isLiked: false, likeCount: await this.likeCount(commentId) };
  }

  private async ensureRecipeExists(recipeId: string): Promise<void> {
    const recipe = await this.prisma.recipe.findUnique({
      where: { id: recipeId },
      select: { id: true },
    });
    if (recipe === null) {
      throw new NotFoundException(`Recipe ${recipeId} not found`);
    }
  }

  private async findOrFail(id: string) {
    const comment = await this.prisma.comment.findUnique({
      where: { id },
      select: { id: true, authorId: true },
    });
    if (comment === null) {
      throw new NotFoundException(`Comment ${id} not found`);
    }
    return comment;
  }

  private async likeCount(commentId: string): Promise<number> {
    return this.prisma.commentLike.count({ where: { commentId } });
  }
}
