import { promises as fs } from "node:fs";
import path from "node:path";

import { BadRequestException } from "@nestjs/common";

import { MediaService } from "./media.service";

jest.mock("node:crypto", () => ({ randomUUID: jest.fn(() => "mock-uuid") }));

describe("MediaService", () => {
  let service: MediaService;
  let mkdirSpy: jest.SpyInstance;
  let writeFileSpy: jest.SpyInstance;
  let unlinkSpy: jest.SpyInstance;

  beforeEach(() => {
    service = new MediaService();
    mkdirSpy = jest.spyOn(fs, "mkdir").mockResolvedValue(undefined);
    writeFileSpy = jest.spyOn(fs, "writeFile").mockResolvedValue(undefined);
    unlinkSpy = jest.spyOn(fs, "unlink").mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const file = (mimetype: string) =>
    ({ mimetype, buffer: Buffer.from("img") }) as Express.Multer.File;

  it("saves an image into its folder and returns its public URL", async () => {
    const url = await service.saveImage("recipes", file("image/jpeg"));

    expect(url).toBe("/media/recipes/mock-uuid.jpg");
    expect(mkdirSpy).toHaveBeenCalledWith(
      path.join(process.cwd(), "media", "recipes"),
      { recursive: true },
    );
    expect(writeFileSpy).toHaveBeenCalledWith(
      path.join(process.cwd(), "media", "recipes", "mock-uuid.jpg"),
      expect.any(Buffer),
    );
  });

  it("rejects files that are not images", async () => {
    await expect(
      service.saveImage("recipes", file("application/pdf")),
    ).rejects.toThrow(BadRequestException);
    expect(writeFileSpy).not.toHaveBeenCalled();
  });

  it("deletes a stored image", async () => {
    await service.deleteImage("/media/avatars/a.png");
    expect(unlinkSpy).toHaveBeenCalledWith(
      path.join(process.cwd(), "media", "avatars", "a.png"),
    );
  });

  it("ignores empty, external and path-traversal URLs", async () => {
    await service.deleteImage(null);
    await service.deleteImage("https://example.com/a.png");
    await service.deleteImage("/media/../package.json");
    expect(unlinkSpy).not.toHaveBeenCalled();
  });

  it("ignores files that are already gone", async () => {
    unlinkSpy.mockRejectedValue(Object.assign(new Error("gone"), { code: "ENOENT" }));
    await expect(service.deleteImage("/media/recipes/x.png")).resolves.toBeUndefined();
  });
});
