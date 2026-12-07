import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

import { BadRequestException, Injectable, Logger } from "@nestjs/common";

export type MediaFolder = "recipes" | "avatars" | "comments";

const EXTENSIONS: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/heic": ".heic",
  "image/heif": ".heif",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

/** Stores uploaded images under `<cwd>/media/<folder>` and serves them at `/media/...`. */
@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private readonly root = path.join(process.cwd(), "media");

  async saveImage(folder: MediaFolder, file: Express.Multer.File): Promise<string> {
    const extension = EXTENSIONS[file.mimetype];
    if (extension === undefined) {
      throw new BadRequestException(
        "Unsupported image type. Use PNG, JPEG, HEIC, WebP or GIF.",
      );
    }
    const directory = path.join(this.root, folder);
    await fs.mkdir(directory, { recursive: true });
    const filename = `${randomUUID()}${extension}`;
    await fs.writeFile(path.join(directory, filename), file.buffer);
    return `/media/${folder}/${filename}`;
  }

  /** Removes a file saved by `saveImage`. Ignores URLs outside the media folder and missing files. */
  async deleteImage(url: string | null | undefined): Promise<void> {
    if (url === null || url === undefined || !url.startsWith("/media/")) {
      return;
    }
    const target = path.resolve(this.root, url.slice("/media/".length));
    if (!target.startsWith(this.root + path.sep)) {
      return;
    }
    try {
      await fs.unlink(target);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        this.logger.warn(`Could not delete ${url}: ${String(error)}`);
      }
    }
  }
}
