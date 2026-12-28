import { NextResponse, type NextRequest } from "next/server";
import { MongoServerError } from "mongodb";
import { ZodError } from "zod";
import { TransactionNotSupportedError } from "@/server/db/transaction";
import { apiError } from "./api-response";
import { AppError } from "./errors";

type RouteHandlerFn<TContext> = (
  request: NextRequest,
  context: TContext
) => Promise<NextResponse>;

/**
 * Centralized Route Handler wrapper (Transport Adapter).
 * Menerjemahkan error validasi Zod, Domain AppError, Transaction error, dan MongoDB duplicate key
 * ke dalam amplop HTTP JSON yang seragam.
 */
export function createRouteHandler<TContext = unknown>(
  handler: RouteHandlerFn<TContext>
): RouteHandlerFn<TContext> {
  return async (request: NextRequest, context: TContext) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof ZodError) {
        return apiError("VALIDATION_ERROR", "Input tidak valid.", 422, {
          issues: error.issues,
        });
      }

      if (error instanceof SyntaxError) {
        return apiError(
          "INVALID_JSON",
          "Format JSON pada body request tidak valid.",
          400
        );
      }

      if (error instanceof TransactionNotSupportedError) {
        return apiError("TRANSACTIONS_NOT_SUPPORTED", error.message, 503);
      }

      if (error instanceof AppError) {
        return apiError(
          error.code,
          error.message,
          error.statusCode,
          error.details
        );
      }

      if (error instanceof MongoServerError && error.code === 11000) {
        return apiError(
          "DUPLICATE_RESOURCE",
          "Data sudah ada dan melanggar batasan unik (unique index).",
          409,
          error.keyPattern
        );
      }

      console.error("[API_UNHANDLED_ERROR]", error);
      return apiError(
        "INTERNAL_ERROR",
        "Terjadi kesalahan internal pada server.",
        500
      );
    }
  };
}
