/** Multer options shared by every endpoint that accepts an image (kept in memory, max 10 MB). */
export const imageUploadOptions = {
  limits: { fileSize: 10 * 1024 * 1024 },
};
