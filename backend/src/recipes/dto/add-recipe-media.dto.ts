import { IsOptional } from "class-validator";

import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class AddRecipeMediaDto {
  @ApiProperty({
    type: "string",
    format: "binary",
    description: "A photo (max 10 MB) or a video (MP4/MOV, max 200 MB)",
  })
  @IsOptional()
  file?: unknown;

  @ApiPropertyOptional({
    type: "string",
    format: "binary",
    description: "Still image shown before the video plays. Videos only.",
  })
  @IsOptional()
  thumbnail?: unknown;
}
