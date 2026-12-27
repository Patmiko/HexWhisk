import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";

import { MAX_COMMENT_IMAGES, MAX_RECIPE_MEDIA } from "../common/image-upload";
import {
  IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  VIDEO_MIME_TYPES,
} from "../media/media.service";
import { UploadLimitsDto } from "./upload-limits.dto";

/** Settings the app reads at launch, so limits live in one place: here. */
@ApiTags("Config")
@Controller("config")
export class AppConfigController {
  @Get("upload-limits")
  @ApiOperation({
    summary: "Upload limits for recipe media, comment images and avatars",
  })
  @ApiOkResponse({ type: UploadLimitsDto })
  uploadLimits(): UploadLimitsDto {
    return {
      maxRecipeMedia: MAX_RECIPE_MEDIA,
      maxCommentImages: MAX_COMMENT_IMAGES,
      maxImageBytes: MAX_IMAGE_BYTES,
      maxVideoBytes: MAX_VIDEO_BYTES,
      imageTypes: IMAGE_MIME_TYPES,
      videoTypes: VIDEO_MIME_TYPES,
    };
  }
}
