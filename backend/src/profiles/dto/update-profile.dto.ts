import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

import { ApiPropertyOptional } from "@nestjs/swagger";

import { toBoolean, trimString } from "../../common/transforms";
import { IsOptionalNonNull } from "../../common/validators";

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: "Mika Moon" })
  @IsOptionalNonNull()
  @Transform(trimString)
  @IsString()
  @MaxLength(40)
  name?: string;

  @ApiPropertyOptional({
    example: "mikamoon",
    description: "3-30 characters: lowercase letters, digits, dots and underscores",
  })
  @IsOptionalNonNull()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim().replace(/^@/u, "").toLowerCase() : value,
  )
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-z0-9._]+$/u, {
    message: "handle can only contain lowercase letters, digits, dots and underscores",
  })
  handle?: string;

  @ApiPropertyOptional({ example: "Soft heart. Spicy recipes." })
  @IsOptionalNonNull()
  @IsString()
  @MaxLength(300)
  bio?: string;

  @ApiPropertyOptional({ example: "Tokyo, JP" })
  @IsOptionalNonNull()
  @Transform(trimString)
  @IsString()
  @MaxLength(80)
  location?: string;

  @ApiPropertyOptional({
    example: true,
    description: "false hides bio, location and counts from others. Recipes and comments stay public.",
  })
  @IsOptionalNonNull()
  @Transform(toBoolean)
  @IsBoolean()
  isPublic?: boolean;

  @ApiPropertyOptional({ type: "string", format: "binary", description: "Avatar image" })
  @IsOptional()
  avatar?: unknown;
}
