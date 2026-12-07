import { randomUUID } from "node:crypto";
import os from "node:os";

import { diskStorage, memoryStorage } from "multer";

import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "../media/media.service";

export const MAX_RECIPE_MEDIA = 10;
export const MAX_COMMENT_IMAGES = 4;

/** Images only (avatars, comment images): small enough to keep in memory. */
export const imageUploadOptions = {
  storage: memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
};

/** Photos and videos (recipes): written to a temp folder so large videos never sit in memory. */
export const mediaUploadOptions = {
  storage: diskStorage({
    destination: os.tmpdir(),
    filename: (_request, _file, callback) => {
      callback(null, `hexwhisk-upload-${randomUUID()}`);
    },
  }),
  limits: { fileSize: MAX_VIDEO_BYTES },
};
