import { Transform } from "class-transformer";
import { IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

import { trimString } from "../../common/transforms";
import { IsOptionalNonNull } from "../../common/validators";

export class CreateCommentDto {
  @ApiProperty({ example: "Made this tonight, the chili crisp tofu is unreal!" })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  text: string;

  @ApiPropertyOptional({
    format: "uuid",
    description: "Comment being replied to. Replies to a reply are attached to its thread and @mention its author.",
  })
  @IsOptionalNonNull()
  @IsUUID()
  parentId?: string;

  @ApiPropertyOptional({
    type: "array",
    items: { type: "string", format: "binary" },
    description: "Up to 4 images, max 10 MB each",
  })
  @IsOptional()
  images?: unknown;
}
