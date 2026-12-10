import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

import type { MediaType } from "@prisma/client";

import { BadRequestException, Injectable, Logger } from "@nestjs/common";

export type MediaFolder = "recipes" | "avatars" | "comments";

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 200 * 1024 * 1024;

const EXTENSIONS: Record<MediaType, Record<string, string>> = {
  image: {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/heic": ".heic",
    "image/heif": ".heif",
    "image/webp": ".webp",
    "image/gif": ".gif",
  },
  video: {
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
  },
};

/** MIME types accepted for photos and videos, as clients should send them in each part's Content-Type. */
export const IMAGE_MIME_TYPES = Object.keys(EXTENSIONS.image);
export const VIDEO_MIME_TYPES = Object.keys(EXTENSIONS.video);

const MAX_BYTES: Record<MediaType, number> = {
  image: MAX_IMAGE_BYTES,
  video: MAX_VIDEO_BYTES,
};

const TOO_LARGE: Record<MediaType, string> = {
  image: "Images can be at most 10 MB",
  video: "Videos can be at most 200 MB",
};

export interface StoredMedia {
  type: MediaType;
  url: string;
}

/**
 * Stores uploaded photos and videos under `<cwd>/media/<folder>` and serves them at `/media/...`.
 * Accepts files kept in memory (`buffer`) and files multer already wrote to a temp folder (`path`).
 */
@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private readonly root = path.join(process.cwd(), "media");

  mediaTypeOf(file: Express.Multer.File): MediaType {
    if (file.mimetype in EXTENSIONS.image) {
      return "image";
    }
    if (file.mimetype in EXTENSIONS.video) {
      return "video";
    }
    throw new BadRequestException(
      "Unsupported file type. Use PNG, JPEG, HEIC, WebP or GIF images, or MP4 or MOV videos.",
    );
  }

  async saveImage(folder: MediaFolder, file: Express.Multer.File): Promise<string> {
    if (!(file.mimetype in EXTENSIONS.image)) {
      throw new BadRequestException("Unsupported image type. Use PNG, JPEG, HEIC, WebP or GIF.");
    }
    return this.store(folder, file, "image");
  }

  async saveMedia(folder: MediaFolder, file: Express.Multer.File): Promise<StoredMedia> {
    const type = this.mediaTypeOf(file);
    return { type, url: await this.store(folder, file, type) };
  }

  /** Saves every image, or none: if one fails, the ones already saved are removed. */
  async saveAllImages(folder: MediaFolder, files: Express.Multer.File[]): Promise<string[]> {
    return this.saveAll(files, async (file) => this.saveImage(folder, file), (url) => url);
  }

  /** Saves every photo or video, or none: if one fails, the ones already saved are removed. */
  async saveAllMedia(folder: MediaFolder, files: Express.Multer.File[]): Promise<StoredMedia[]> {
    return this.saveAll(files, async (file) => this.saveMedia(folder, file), (item) => item.url);
  }

  /** Removes a file saved here. Ignores empty values, URLs outside the media folder and missing files. */
  async deleteFile(url: string | null | undefined): Promise<void> {
    if (url === null || url === undefined || !url.startsWith("/media/")) {
      return;
    }
    const target = path.resolve(this.root, url.slice("/media/".length));
    if (!target.startsWith(this.root + path.sep)) {
      return;
    }
    await this.unlinkQuietly(target, url);
  }

  async deleteFiles(urls: (string | null | undefined)[]): Promise<void> {
    await Promise.all(urls.map(async (url) => this.deleteFile(url)));
  }

  /** Removes temp files multer wrote to disk that were not saved (for example after a validation error). */
  async discardUploads(files: Express.Multer.File[]): Promise<void> {
    await Promise.all(
      files
        .filter((file) => typeof file.path === "string" && file.path.length > 0)
        .map(async (file) => this.unlinkQuietly(file.path, file.originalname)),
    );
  }

  private async saveAll<T>(
    files: Express.Multer.File[],
    save: (file: Express.Multer.File) => Promise<T>,
    urlOf: (saved: T) => string,
  ): Promise<T[]> {
    const saved: T[] = [];
    try {
      for (const file of files) {
        saved.push(await save(file));
      }
    } catch (error) {
      await this.deleteFiles(saved.map(urlOf));
      throw error;
    }
    return saved;
  }

  private async store(
    folder: MediaFolder,
    file: Express.Multer.File,
    type: MediaType,
  ): Promise<string> {
    if (file.size > MAX_BYTES[type]) {
      throw new BadRequestException(TOO_LARGE[type]);
    }
    const directory = path.join(this.root, folder);
    await fs.mkdir(directory, { recursive: true });
    const filename = `${randomUUID()}${EXTENSIONS[type][file.mimetype]}`;
    const target = path.join(directory, filename);
    if (file.buffer === undefined) {
      await this.move(file.path, target);
    } else {
      await fs.writeFile(target, file.buffer);
    }
    return `/media/${folder}/${filename}`;
  }

  private async move(source: string, target: string): Promise<void> {
    try {
      await fs.rename(source, target);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EXDEV") {
        throw error;
      }
      await fs.copyFile(source, target);
      await fs.unlink(source);
    }
  }

  private async unlinkQuietly(target: string, label: string): Promise<void> {
    try {
      await fs.unlink(target);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        this.logger.warn(`Could not delete ${label}: ${String(error)}`);
      }
    }
  }
}
