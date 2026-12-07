import type { Request } from "express";
import { lastValueFrom, of, throwError } from "rxjs";

import type { CallHandler, ExecutionContext } from "@nestjs/common";

import { CleanupUploadsInterceptor, uploadedFiles } from "./cleanup-uploads.interceptor";
import type { MediaService } from "./media.service";

const file = (name: string) => ({ originalname: name, path: `/tmp/${name}` }) as Express.Multer.File;

describe("uploadedFiles", () => {
  it("collects single, array and field uploads", () => {
    expect(uploadedFiles({ file: file("a") } as Request)).toEqual([file("a")]);
    expect(uploadedFiles({ files: [file("a"), file("b")] } as unknown as Request)).toEqual([
      file("a"),
      file("b"),
    ]);
    expect(
      uploadedFiles({ files: { file: [file("a")], thumbnail: [file("b")] } } as unknown as Request),
    ).toEqual([file("a"), file("b")]);
    expect(uploadedFiles({} as Request)).toEqual([]);
  });
});

describe("CleanupUploadsInterceptor", () => {
  const media = { discardUploads: jest.fn().mockResolvedValue(undefined) };
  const interceptor = new CleanupUploadsInterceptor(media as unknown as MediaService);
  const request = { files: [file("clip.mp4")] };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("discards temp files after a successful request", async () => {
    const next: CallHandler = { handle: () => of({ ok: true }) };
    await expect(lastValueFrom(interceptor.intercept(context, next))).resolves.toEqual({ ok: true });
    expect(media.discardUploads).toHaveBeenCalledWith([file("clip.mp4")]);
  });

  it("discards temp files after a failed request", async () => {
    const next: CallHandler = { handle: () => throwError(() => new Error("invalid")) };
    await expect(lastValueFrom(interceptor.intercept(context, next))).rejects.toThrow("invalid");
    expect(media.discardUploads).toHaveBeenCalledWith([file("clip.mp4")]);
  });
});
