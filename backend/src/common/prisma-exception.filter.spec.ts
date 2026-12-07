import { Prisma } from "@prisma/client";

import { BadRequestException, ConflictException, NotFoundException } from "@nestjs/common";
import type { ArgumentsHost } from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";

import { PrismaExceptionFilter, toHttpException } from "./prisma-exception.filter";

const prismaError = (code: string, meta?: Record<string, unknown>) =>
  new Prisma.PrismaClientKnownRequestError("database error", { code, clientVersion: "6", meta });

describe("toHttpException", () => {
  it("turns a unique constraint violation into 409 naming the field", () => {
    const error = toHttpException(prismaError("P2002", { target: ["handle"] }));
    expect(error).toBeInstanceOf(ConflictException);
    expect(error?.message).toBe("This handle is already taken");
  });

  it("turns a missing record into 404", () => {
    expect(toHttpException(prismaError("P2025"))).toBeInstanceOf(NotFoundException);
  });

  it("turns a broken relation into 400", () => {
    expect(toHttpException(prismaError("P2003"))).toBeInstanceOf(BadRequestException);
  });

  it("leaves other database errors alone", () => {
    expect(toHttpException(prismaError("P1001"))).toBeUndefined();
  });
});

describe("PrismaExceptionFilter", () => {
  const json = jest.fn();
  const status = jest.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it("responds with the mapped status and Nest's usual error body", () => {
    new PrismaExceptionFilter().catch(prismaError("P2002", { target: ["email"] }), host);
    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      statusCode: 409,
      message: "This email is already taken",
      error: "Conflict",
    });
  });

  it("hands unknown errors to the default handler", () => {
    const fallback = jest.spyOn(BaseExceptionFilter.prototype, "catch").mockImplementation(() => undefined);
    const error = prismaError("P1001");
    new PrismaExceptionFilter().catch(error, host);
    expect(fallback).toHaveBeenCalledWith(error, host);
    expect(status).not.toHaveBeenCalled();
  });
});
