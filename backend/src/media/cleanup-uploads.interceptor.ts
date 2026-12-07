import type { Request } from "express";
import { finalize } from "rxjs";
import type { Observable } from "rxjs";

import { Injectable } from "@nestjs/common";
import type { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";

import { MediaService } from "./media.service";

export function uploadedFiles(request: Request): Express.Multer.File[] {
  const files: Express.Multer.File[] = [];
  if (request.file !== undefined) {
    files.push(request.file);
  }
  if (Array.isArray(request.files)) {
    files.push(...request.files);
  } else if (request.files !== undefined) {
    files.push(...Object.values(request.files).flat());
  }
  return files;
}

/**
 * Large uploads go to a temp folder first. Once the request ends, successfully or not,
 * this deletes any temp file that was not moved into `media/`.
 */
@Injectable()
export class CleanupUploadsInterceptor implements NestInterceptor {
  constructor(private readonly media: MediaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    return next.handle().pipe(
      finalize(() => {
        void this.media.discardUploads(uploadedFiles(request));
      }),
    );
  }
}
