import { promises as fs } from "node:fs";
import path from "node:path";

import { BadRequestException } from "@nestjs/common";

import { MAX_IMAGE_BYTES, MediaService } from "./media.service";

jest.mock("node:crypto", () => ({ randomUUID: jest.fn(() => "mock-uuid") }));

describe("MediaService", () => {
  let service: MediaService;
  let mkdirSpy: jest.SpyInstance;
  let writeFileSpy: jest.SpyInstance;
  let renameSpy: jest.SpyInstance;
  let unlinkSpy: jest.SpyInstance;

  const mediaRoot = path.join(process.cwd(), "media");

  const memoryFile = (mimetype: string, size = 100) =>
    ({ mimetype, size, buffer: Buffer.from("x"), originalname: "upload" }) as Express.Multer.File;

  const diskFile = (mimetype: string, size = 100) =>
    ({ mimetype, size, path: "/tmp/hexwhisk-upload-1", originalname: "upload" }) as Express.Multer.File;

  beforeEach(() => {
    service = new MediaService();
    mkdirSpy = jest.spyOn(fs, "mkdir").mockResolvedValue(undefined);
    writeFileSpy = jest.spyOn(fs, "writeFile").mockResolvedValue(undefined);
    renameSpy = jest.spyOn(fs, "rename").mockResolvedValue(undefined);
    unlinkSpy = jest.spyOn(fs, "unlink").mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("saveImage", () => {
    it("writes an in-memory image into its folder and returns its public URL", async () => {
      await expect(service.saveImage("avatars", memoryFile("image/jpeg"))).resolves.toBe(
        "/media/avatars/mock-uuid.jpg",
      );
      expect(mkdirSpy).toHaveBeenCalledWith(path.join(mediaRoot, "avatars"), { recursive: true });
      expect(writeFileSpy).toHaveBeenCalledWith(
        path.join(mediaRoot, "avatars", "mock-uuid.jpg"),
        expect.any(Buffer),
      );
    });

    it("moves an image multer wrote to disk", async () => {
      await service.saveImage("recipes", diskFile("image/png"));
      expect(renameSpy).toHaveBeenCalledWith(
        "/tmp/hexwhisk-upload-1",
        path.join(mediaRoot, "recipes", "mock-uuid.png"),
      );
      expect(writeFileSpy).not.toHaveBeenCalled();
    });

    it("copies across drives when a rename is not possible", async () => {
      renameSpy.mockRejectedValue(Object.assign(new Error("cross-device"), { code: "EXDEV" }));
      const copySpy = jest.spyOn(fs, "copyFile").mockResolvedValue(undefined);

      await service.saveImage("recipes", diskFile("image/png"));

      expect(copySpy).toHaveBeenCalledWith(
        "/tmp/hexwhisk-upload-1",
        path.join(mediaRoot, "recipes", "mock-uuid.png"),
      );
      expect(unlinkSpy).toHaveBeenCalledWith("/tmp/hexwhisk-upload-1");
    });

    it("rejects videos and other files", async () => {
      await expect(service.saveImage("avatars", memoryFile("video/mp4"))).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.saveImage("avatars", memoryFile("application/pdf"))).rejects.toThrow(
        BadRequestException,
      );
      expect(writeFileSpy).not.toHaveBeenCalled();
    });

    it("rejects images over 10 MB", async () => {
      await expect(
        service.saveImage("avatars", memoryFile("image/png", MAX_IMAGE_BYTES + 1)),
      ).rejects.toThrow(new BadRequestException("Images can be at most 10 MB"));
    });
  });

  describe("saveMedia", () => {
    it.each([
      ["image/heic", "image", ".heic"],
      ["video/mp4", "video", ".mp4"],
      ["video/quicktime", "video", ".mov"],
    ])("stores %s as %s", async (mimetype, type, extension) => {
      await expect(service.saveMedia("recipes", diskFile(mimetype))).resolves.toEqual({
        type,
        url: `/media/recipes/mock-uuid${extension}`,
      });
    });

    it("lets videos be larger than images", async () => {
      await expect(
        service.saveMedia("recipes", diskFile("video/mp4", 150 * 1024 * 1024)),
      ).resolves.toMatchObject({ type: "video" });
    });

    it("rejects videos over 200 MB", async () => {
      await expect(
        service.saveMedia("recipes", diskFile("video/mp4", 201 * 1024 * 1024)),
      ).rejects.toThrow(new BadRequestException("Videos can be at most 200 MB"));
    });

    it("rejects unsupported files", async () => {
      await expect(service.saveMedia("recipes", diskFile("video/x-msvideo"))).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe("saveAll", () => {
    it("saves every file in order", async () => {
      const urls = await service.saveAllImages("comments", [
        memoryFile("image/png"),
        memoryFile("image/jpeg"),
      ]);
      expect(urls).toEqual(["/media/comments/mock-uuid.png", "/media/comments/mock-uuid.jpg"]);
    });

    it("removes the files already saved when a later one fails", async () => {
      await expect(
        service.saveAllMedia("recipes", [diskFile("image/png"), diskFile("application/zip")]),
      ).rejects.toThrow(BadRequestException);
      expect(unlinkSpy).toHaveBeenCalledWith(path.join(mediaRoot, "recipes", "mock-uuid.png"));
    });
  });

  describe("deleteFile", () => {
    it("deletes a stored file", async () => {
      await service.deleteFile("/media/avatars/a.png");
      expect(unlinkSpy).toHaveBeenCalledWith(path.join(mediaRoot, "avatars", "a.png"));
    });

    it("ignores empty, external and path-traversal URLs", async () => {
      await service.deleteFiles([null, undefined, "https://example.com/a.png", "/media/../package.json"]);
      expect(unlinkSpy).not.toHaveBeenCalled();
    });

    it("ignores files that are already gone", async () => {
      unlinkSpy.mockRejectedValue(Object.assign(new Error("gone"), { code: "ENOENT" }));
      await expect(service.deleteFile("/media/recipes/x.png")).resolves.toBeUndefined();
    });
  });

  describe("discardUploads", () => {
    it("deletes leftover temp files and skips in-memory uploads", async () => {
      await service.discardUploads([diskFile("video/mp4"), memoryFile("image/png")]);
      expect(unlinkSpy).toHaveBeenCalledTimes(1);
      expect(unlinkSpy).toHaveBeenCalledWith("/tmp/hexwhisk-upload-1");
    });
  });
});
