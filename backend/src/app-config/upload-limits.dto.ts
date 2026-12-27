import { ApiProperty } from "@nestjs/swagger";

/** Upload rules the app checks before sending files. The server enforces the same values. */
export class UploadLimitsDto {
  @ApiProperty({ example: 10, description: "Photos and videos per recipe" })
  maxRecipeMedia: number;

  @ApiProperty({ example: 4, description: "Images per comment" })
  maxCommentImages: number;

  @ApiProperty({ example: 10_485_760, description: "Largest photo, in bytes" })
  maxImageBytes: number;

  @ApiProperty({ example: 209_715_200, description: "Largest video, in bytes" })
  maxVideoBytes: number;

  @ApiProperty({
    isArray: true,
    type: String,
    example: ["image/png", "image/jpeg"],
    description: "Accepted photo MIME types",
  })
  imageTypes: string[];

  @ApiProperty({
    isArray: true,
    type: String,
    example: ["video/mp4", "video/quicktime"],
    description: "Accepted video MIME types",
  })
  videoTypes: string[];
}
