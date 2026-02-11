import { ERROR_CODES, type ErrorCode } from "./constants.js";

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details: Record<string, unknown>;

  constructor(code: ErrorCode, message: string, statusCode: number, details: Record<string, unknown> = {}) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }

  static badRequest(message: string, details: Record<string, unknown> = {}): AppError {
    return new AppError(ERROR_CODES.VALIDATION_ERROR, message, 400, details);
  }

  static unauthorized(message = "Authentication required"): AppError {
    return new AppError(ERROR_CODES.UNAUTHORIZED, message, 401);
  }

  static forbidden(message = "Insufficient permissions"): AppError {
    return new AppError(ERROR_CODES.FORBIDDEN, message, 403);
  }

  static notFound(resource = "Resource"): AppError {
    return new AppError(ERROR_CODES.NOT_FOUND, `${resource} not found`, 404);
  }

  static conflict(message: string, details: Record<string, unknown> = {}): AppError {
    return new AppError(ERROR_CODES.CONFLICT, message, 409, details);
  }

  static unprocessable(message: string, details: Record<string, unknown> = {}): AppError {
    return new AppError(ERROR_CODES.UNPROCESSABLE, message, 422, details);
  }

  static rateLimited(message = "Too many requests"): AppError {
    return new AppError(ERROR_CODES.RATE_LIMITED, message, 429);
  }

  static internal(message = "Internal server error"): AppError {
    return new AppError(ERROR_CODES.INTERNAL_ERROR, message, 500);
  }
}
