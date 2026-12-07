import { Difficulty, RecipeTag } from "@prisma/client";
import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from "class-validator";

import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

import {
  toJsonObjectList,
  toJsonStringList,
  toStringList,
  trimString,
} from "../../common/transforms";
import { IsOptionalNonNull } from "../../common/validators";
import { IngredientInputDto } from "./ingredient-input.dto";

/**
 * A new recipe. Sent as multipart/form-data so photos and videos can be attached in the `media` field;
 * `ingredients`, `steps` and `tags` are then JSON strings. Plain JSON bodies work too.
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
  @IsOptionalNonNull()
  @IsEnum(Difficulty)
  difficulty?: Difficulty;

  @ApiPropertyOptional({
    enum: RecipeTag,
    isArray: true,
    description: "Array or comma-separated list, e.g. quick,dinner",
    example: ["vegetarian", "quick"],
  })
  @IsOptionalNonNull()
  @Transform(toStringList)
  @IsArray()
  @IsEnum(RecipeTag, { each: true })
  tags?: RecipeTag[];

  @ApiProperty({
    type: [IngredientInputDto],
    description: "Ingredients in display order. In multipart requests send this field as a JSON string.",
    example: [
      { amount: 400, unit: "g", name: "cooked udon" },
      { amount: 2, unit: null, name: "spring onions" },
      { amount: null, unit: null, name: "salt to taste" },
    ],
  })
  @Transform(toJsonObjectList(IngredientInputDto))
  @IsArray()
  @ArrayMinSize(1, { message: "Add at least one ingredient" })
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  ingredients: IngredientInputDto[];

  @ApiProperty({
    type: [String],
    description: "Preparation steps in order. In multipart requests send this field as a JSON string.",
    example: ["Crisp the tofu.", "Stir up the sauce.", "Toss & top."],
  })
  @Transform(toJsonStringList)
  @IsArray()
  @ArrayMinSize(1, { message: "Add at least one preparation step" })
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(2000, { each: true })
  steps: string[];

  @ApiPropertyOptional({ description: "Per serving", example: 480 })
  @IsOptionalNonNull()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  calories?: number;

  @ApiPropertyOptional({ description: "Per serving, grams", example: 24 })
  @IsOptionalNonNull()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  proteinGrams?: number;

  @ApiPropertyOptional({ description: "Per serving, grams", example: 60 })
  @IsOptionalNonNull()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  carbsGrams?: number;

  @ApiPropertyOptional({ description: "Per serving, grams", example: 16 })
  @IsOptionalNonNull()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  fatGrams?: number;

  @ApiPropertyOptional({
    type: "array",
    items: { type: "string", format: "binary" },
    description: "Up to 10 photos (max 10 MB) or videos (MP4/MOV, max 200 MB), in display order. The first is the cover.",
  })
  @IsOptional()
  media?: unknown;
}
