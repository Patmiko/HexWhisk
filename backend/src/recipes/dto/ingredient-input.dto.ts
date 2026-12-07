import { Transform } from "class-transformer";
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
} from "class-validator";

import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

import { trimString, trimToNull } from "../../common/transforms";

/** One ingredient row from the app's form. Stored exactly as sent. */
export class IngredientInputDto {
  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    example: 2,
    description: "Null for amounts like \"salt to taste\"",
  })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @IsPositive()
  @Max(100_000)
  amount?: number | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: "tbsp",
    description:
      "Any unit, or null for countable items like eggs. The app converts g, ml, tbsp and tsp and shows any other unit as written.",
  })
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(20)
  unit?: string | null;

  @ApiProperty({ example: "white miso" })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;
}
