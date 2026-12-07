import { RecipeTag } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import {
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from "class-validator";

import { ApiPropertyOptional } from "@nestjs/swagger";

import { toStringList, trimString } from "../../common/transforms";

/** Same options as the app's `RecipeSortOrder`. */
export const RECIPE_SORT_ORDERS = ["mostLoved", "quickest", "newest"] as const;
export type RecipeSortOrder = (typeof RECIPE_SORT_ORDERS)[number];

export class RecipeQueryDto {
  @ApiPropertyOptional({ description: "Matches the title, author name or handle, or an ingredient" })
  @IsOptional()
  @Transform(trimString)
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({
    enum: RecipeTag,
    isArray: true,
    description: "Recipes must have all of these tags. Comma-separated, e.g. quick,spicy",
  })
  @IsOptional()
  @Transform(toStringList)
  @IsArray()
  @IsEnum(RecipeTag, { each: true })
  tags?: RecipeTag[];

  @ApiPropertyOptional({ enum: [...RECIPE_SORT_ORDERS], default: "newest" })
  @IsOptional()
  @IsIn(RECIPE_SORT_ORDERS)
  sort?: RecipeSortOrder;

  @ApiPropertyOptional({ description: "Only recipes by this user id" })
  @IsOptional()
  @IsUUID()
  authorId?: string;

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}
