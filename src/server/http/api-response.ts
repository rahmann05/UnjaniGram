import { NextResponse } from "next/server";
import type { ApiErrorBody, ApiSuccessBody } from "@/shared/types/api.types";

export function apiOk<T>(
  data: T,
  status = 200,
  meta?: Record<string, unknown>
): NextResponse<ApiSuccessBody<T>> {
  const body: ApiSuccessBody<T> = meta ? { data, meta } : { data };
  return NextResponse.json(body, { status });
}

export function apiError(
  code: string,
  message: string,
  status: number,
  details?: unknown
): NextResponse<ApiErrorBody> {
  const body: ApiErrorBody = {
    error: details !== undefined ? { code, message, details } : { code, message },
  };
  return NextResponse.json(body, { status });
}
