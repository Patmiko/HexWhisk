import { MAX_COMMENT_IMAGES, MAX_RECIPE_MEDIA } from "../common/image-upload";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "../media/media.service";
import { AppConfigController } from "./app-config.controller";

describe("AppConfigController", () => {
  it("returns the limits the server enforces", () => {
    const limits = new AppConfigController().uploadLimits();

    expect(limits).toEqual({
      maxRecipeMedia: MAX_RECIPE_MEDIA,
      maxCommentImages: MAX_COMMENT_IMAGES,
      maxImageBytes: MAX_IMAGE_BYTES,
      maxVideoBytes: MAX_VIDEO_BYTES,
      imageTypes: expect.arrayContaining([
        "image/jpeg",
        "image/heic",
      ]) as string[],
      videoTypes: ["video/mp4", "video/quicktime"],
    });
  });
});
