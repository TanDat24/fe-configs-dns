import { NextResponse } from "next/server";
import type { ForgotPasswordRequestDto, ForgotPasswordResponseDto } from "@/lib/contracts/api";
import {
  createRequestId,
  enforceRateLimit,
  errorResponse,
  logApiError,
  sanitizeApiMessage,
  verifySameOriginCsrf,
} from "@/lib/server/request-security";
import { forgotPasswordSchema, parseBodyOrThrow } from "@/lib/server/validators";
import { wpGraphqlForgotPassword } from "@/lib/server/wp-forgot-password";

export async function POST(request: Request) {
  const requestId = createRequestId();
  const endpoint = process.env.WP_GRAPHQL_URL;
  if (!endpoint) {
    return errorResponse("Cấu hình hệ thống chưa đầy đủ.", 500, requestId);
  }

  if (!verifySameOriginCsrf(request)) {
    return errorResponse("Yêu cầu không hợp lệ.", 403, requestId);
  }

  const limit = enforceRateLimit({
    request,
    namespace: "auth_forgot_password",
    max: 5,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      {
        message: "Bạn thao tác quá nhanh. Vui lòng thử lại sau.",
        requestId,
        retryAfterSec: limit.retryAfterSec,
      },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Dữ liệu không hợp lệ.", 400, requestId);
  }

  let payload: ForgotPasswordRequestDto;
  try {
    payload = parseBodyOrThrow(forgotPasswordSchema, body);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Dữ liệu không hợp lệ.", 400, requestId);
  }

  const result = await wpGraphqlForgotPassword(endpoint, payload.email);
  if (!result.ok) {
    logApiError(requestId, "/api/auth/forgot-password", result.message, { status: result.status });
    return errorResponse(sanitizeApiMessage(result.status, "Không thể xử lý yêu cầu."), result.status, requestId);
  }

  const responseBody: ForgotPasswordResponseDto = {
    message: result.message,
    clientMutationId: result.clientMutationId ?? undefined,
  };

  return NextResponse.json(responseBody);
}
