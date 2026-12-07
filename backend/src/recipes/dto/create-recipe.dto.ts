import { Difficulty, RecipeTag } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";

import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

import { toStringList, trimString } from "../../common/transforms";

/**
 * Mirrors the app's `RecipeDraft`: ingredients and preparation are free text, one item per line.
 * Sent as multipart/form-data so a cover photo can be attached in the `photo` field.
 */
export class CreateRecipeDto {
  @ApiProperty({ example: "Midnight miso noodles" })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title: string;

  @ApiProperty({ example: 2, minimum: 1, maximum: 50 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  servings: number;

  @ApiProperty({ example: 20, minimum: 1, maximum: 1440 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1440)
  cookTimeMinutes: number;

  @ApiPropertyOptional({ enum: Difficulty, default: Difficulty.easy })
  @IsOptional()
  @IsEnum(Difficulty)
  difficulty?: Difficulty;

  @ApiPropertyOptional({
    enum: RecipeTag,
    isArray: true,
    description: "Array or comma-separated list, e.g. quick,dinner",
    example: ["vegetarian", "quick"],
  })
  @IsOptional()
  @Transform(toStringList)
  @IsArray()
  @IsEnum(RecipeTag, { each: true })
  tags?: RecipeTag[];

  @ApiProperty({
    description: "One ingredient per line, e.g. \"200 g udon\", \"2 eggs\", \"salt to taste\"",
    example: "400 g cooked udon\n240 g firm tofu\n2 tbsp white miso",
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  ingredientsText: string;

  @ApiProperty({
    description: "One step per line; numbering like \"1.\" is removed",
    example: "1. Crisp the tofu.\n2. Stir up the sauce.\n3. Toss & top.",
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10_000)
  preparationText: string;

  @ApiPropertyOptional({ description: "Per serving", example: 480 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  calories?: number;

  @ApiPropertyOptional({ description: "Per serving, grams", example: 24 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  proteinGrams?: number;

  @ApiPropertyOptional({ description: "Per serving, grams", example: 60 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  carbsGrams?: number;

  @ApiPropertyOptional({ description: "Per serving, grams", example: 16 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  fatGrams?: number;

  @ApiPropertyOptional({ type: "string", format: "binary", description: "Cover photo" })
  @IsOptional()
  photo?: unknown;
}
