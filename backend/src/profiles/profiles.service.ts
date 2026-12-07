import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { creatorSelect, displayName, toCreator } from "../common/creator";
import { RESERVED_HANDLES } from "../common/handles";
import type { CreatorResponse } from "../common/creator";
import { MediaService } from "../media/media.service";
import { PrismaService } from "../prisma/prisma.service";
import type { UpdateProfileDto } from "./dto/update-profile.dto";


const profileSelect = {
  ...creatorSelect,
  email: true,
  bio: true,
  location: true,
  _count: { select: { recipes: true, followers: true, following: true } },
} as const;

/** Matches the Swift `CreatorProfile` model. `email` is only sent for your own profile. */
export interface ProfileResponse {
  creator: CreatorResponse;
  email?: string;
  location: string;
  bio: string;
  recipeCount: number;
  followerCount: number;
  followingCount: number;
  isFollowing?: boolean;
}

/** Matches the Swift `ProfileActivity` model. */
export interface ActivityResponse {
  id: string;
  message: string;
  createdAt: Date;
  recipeId: string | null;
}

export interface FollowState {
  isFollowing: boolean;
  followerCount: number;
}

@Injectable()
export class ProfilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  async findMine(userId: string): Promise<ProfileResponse> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: profileSelect });
    if (user === null) {
      throw new NotFoundException("Profile not found");
    }
    return { ...ProfilesService.toProfile(user), email: user.email };
  }

  async findByHandle(handle: string, viewerId?: string): Promise<ProfileResponse> {
    const user = await this.prisma.user.findUnique({
      where: { handle: handle.toLowerCase() },
      select: profileSelect,
    });
    if (user === null) {
      throw new NotFoundException(`No cook with handle @${handle}`);
    }
    const isFollowing =
      viewerId === undefined ? false : await this.isFollowing(viewerId, user.id);
    return { ...ProfilesService.toProfile(user), isFollowing };
  }

  async updateMine(
    userId: string,
    dto: UpdateProfileDto,
    avatar?: Express.Multer.File,
  ): Promise<ProfileResponse> {
    const current = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, avatarUrl: true },
    });
    if (current === null) {
      throw new NotFoundException("Profile not found");
    }
    if (dto.handle !== undefined) {
      await this.assertHandleAvailable(dto.handle, userId);
    }
    const avatarUrl =
      avatar === undefined ? undefined : await this.media.saveImage("avatars", avatar);

    try {
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          name: dto.name,
          handle: dto.handle,
          bio: dto.bio,
          location: dto.location,
          avatarUrl,
        },
      });
    } catch (error) {
      await this.media.deleteFile(avatarUrl);
      throw error;
    }
    if (avatarUrl !== undefined) {
      await this.media.deleteFile(current.avatarUrl);
    }
    return this.findMine(userId);
  }

  async removeAvatar(userId: string): Promise<ProfileResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarUrl: true },
    });
    if (user === null) {
      throw new NotFoundException("Profile not found");
    }
    if (user.avatarUrl !== null) {
      await this.prisma.user.update({ where: { id: userId }, data: { avatarUrl: null } });
      await this.media.deleteFile(user.avatarUrl);
    }
    return this.findMine(userId);
  }

  async follow(followerId: string, handle: string): Promise<FollowState> {
    const target = await this.findIdByHandle(handle);
    if (target === followerId) {
      throw new BadRequestException("You can't follow yourself");
    }
    await this.prisma.follow.upsert({
      where: { followerId_followingId: { followerId, followingId: target } },
      create: { followerId, followingId: target },
      update: {},
    });
    return { isFollowing: true, followerCount: await this.followerCount(target) };
  }

  async unfollow(followerId: string, handle: string): Promise<FollowState> {
    const target = await this.findIdByHandle(handle);
    await this.prisma.follow.deleteMany({ where: { followerId, followingId: target } });
    return { isFollowing: false, followerCount: await this.followerCount(target) };
  }

  /** Likes and comments on your recipes and new followers, newest first. Your own actions are left out. */
  async activity(userId: string, limit = 30): Promise<ActivityResponse[]> {
    const [likes, comments, follows] = await Promise.all([
      this.prisma.recipeLike.findMany({
        where: { recipe: { authorId: userId }, userId: { not: userId } },
        orderBy: { createdAt: "desc" },
        take: limit,
        include: { user: { select: creatorSelect }, recipe: { select: { id: true, title: true } } },
      }),
      this.prisma.comment.findMany({
        where: { recipe: { authorId: userId }, authorId: { not: userId } },
        orderBy: { createdAt: "desc" },
        take: limit,
        include: { author: { select: creatorSelect }, recipe: { select: { id: true, title: true } } },
      }),
      this.prisma.follow.findMany({
        where: { followingId: userId },
        orderBy: { createdAt: "desc" },
        take: limit,
        include: { follower: { select: creatorSelect } },
      }),
    ]);

    const items: ActivityResponse[] = [
      ...likes.map((like) => ({
        id: `like:${like.userId}:${like.recipeId}`,
        message: `${displayName(like.user)} liked your ${like.recipe.title}`,
        createdAt: like.createdAt,
        recipeId: like.recipe.id,
      })),
      ...comments.map((comment) => ({
        id: `comment:${comment.id}`,
        message: `${displayName(comment.author)} commented on your ${comment.recipe.title}`,
        createdAt: comment.createdAt,
        recipeId: comment.recipe.id,
      })),
      ...follows.map((follow) => ({
        id: `follow:${follow.followerId}`,
        message: `${displayName(follow.follower)} started following you`,
        createdAt: follow.createdAt,
        recipeId: null,
      })),
    ];
    return items
      .sort((first, second) => second.createdAt.getTime() - first.createdAt.getTime())
      .slice(0, limit);
  }

  private async assertHandleAvailable(handle: string, userId: string): Promise<void> {
    if (RESERVED_HANDLES.has(handle)) {
      throw new BadRequestException(`@${handle} is reserved`);
    }
    const owner = await this.prisma.user.findUnique({ where: { handle }, select: { id: true } });
    if (owner !== null && owner.id !== userId) {
      throw new ConflictException(`@${handle} is already taken`);
    }
  }

  private async findIdByHandle(handle: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { handle: handle.toLowerCase() },
      select: { id: true },
    });
    if (user === null) {
      throw new NotFoundException(`No cook with handle @${handle}`);
    }
    return user.id;
  }

  private async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    const follow = await this.prisma.follow.findUnique({
      where: { followerId_followingId: { followerId, followingId } },
    });
    return follow !== null;
  }

  private async followerCount(userId: string): Promise<number> {
    return this.prisma.follow.count({ where: { followingId: userId } });
  }

  private static toProfile(user: {
    id: string;
    name: string | null;
    handle: string | null;
    avatarUrl: string | null;
    bio: string | null;
    location: string | null;
    _count: { recipes: number; followers: number; following: number };
  }): ProfileResponse {
    return {
      creator: toCreator(user),
      location: user.location ?? "",
      bio: user.bio ?? "",
      recipeCount: user._count.recipes,
      followerCount: user._count.followers,
      followingCount: user._count.following,
    };
  }
}
