import { Prisma } from "@prisma/client";
import type { Response } from "express";

import {
  BadRequestException,
  Catch,
  ConflictException,
  HttpException,
  NotFoundException,
} from "@nestjs/common";
import type { ArgumentsHost } from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";

function fieldsOf(error: Prisma.PrismaClientKnownRequestError): string {
  const target = error.meta?.target;
  if (Array.isArray(target)) {
    return target.join(", ");
  }
  return typeof target === "string" ? target : "value";
}

/**
 * Turns database errors that come from bad or conflicting requests into 4xx responses
 * instead of 500. Everything else falls through to Nest's default handler (500, no details).
 */
export function toHttpException(
  error: Prisma.PrismaClientKnownRequestError,
): HttpException | undefined {
  switch (error.code) {
    case "P2002": {
      return new ConflictException(`This ${fieldsOf(error)} is already taken`);
    }
    case "P2025": {
      return new NotFoundException("The record was not found. It may have just been deleted.");
    }
    case "P2003": {
      return new BadRequestException("A related record does not exist");
    }
    default: {
      return undefined;
    }
  }
}

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(error: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost): void {
    const httpException = toHttpException(error);
    if (httpException === undefined) {
      super.catch(error, host);
      return;
    }
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(httpException.getStatus())
      .json(httpException.getResponse());
  }
}
