import type { Comment } from "@prisma/client";

import { creatorSelect, displayName, toCreator } from "../common/creator";
import type { CreatorResponse, CreatorSource } from "../common/creator";

const NO_USER = "";

function commentFields(viewerId?: string) {
  return {
    author: { select: creatorSelect },
    mentionedUser: { select: creatorSelect },
    images: { orderBy: { position: "asc" }, select: { id: true, url: true } },
    _count: { select: { likes: true } },
    likes: { where: { userId: viewerId ?? NO_USER }, select: { userId: true } },
  } as const;
}

/** Top-level comment with its replies, oldest reply first. */
export function commentInclude(viewerId?: string) {
  return {
    ...commentFields(viewerId),
    replies: {
      orderBy: { createdAt: "asc" },
      include: commentFields(viewerId),
    },
  } as const;
}

/** A single comment without replies (used right after creating one). */
export function singleCommentInclude(viewerId?: string) {
  return commentFields(viewerId);
}

export interface CommentRecord extends Comment {
  author: CreatorSource;
  mentionedUser: CreatorSource | null;
  images: CommentImageResponse[];
  _count: { likes: number };
  likes: { userId: string }[];
  replies?: CommentRecord[];
}

export interface CommentImageResponse {
  id: string;
  url: string;
}

/** Matches the Swift `RecipeComment` model. */
export interface CommentResponse {
  id: string;
  parentId: string | null;
  author: CreatorResponse;
  text: string;
  createdAt: Date;
  likeCount: number;
  isLiked: boolean;
  images: CommentImageResponse[];
  mentionedName: string | null;
  replies: CommentResponse[];
}

export function toCommentResponse(comment: CommentRecord): CommentResponse {
  return {
    id: comment.id,
    parentId: comment.parentId,
    author: toCreator(comment.author),
    text: comment.text,
    createdAt: comment.createdAt,
    likeCount: comment._count.likes,
    isLiked: comment.likes.length > 0,
    images: comment.images.map((image) => ({ id: image.id, url: image.url })),
    mentionedName: comment.mentionedUser === null ? null : displayName(comment.mentionedUser),
    replies: (comment.replies ?? []).map((reply) => toCommentResponse(reply)),
  };
}
