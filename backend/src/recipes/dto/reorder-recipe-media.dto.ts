import { ArrayMaxSize, IsArray, IsUUID } from "class-validator";

import { ApiProperty } from "@nestjs/swagger";

export class ReorderRecipeMediaDto {
  @ApiProperty({
    type: [String],
    description: "Every media id of the recipe, in the new order. The first becomes the cover.",
  })
  @IsArray()
  @ArrayMaxSize(10)
  @IsUUID("all", { each: true })
  mediaIds: string[];
}
