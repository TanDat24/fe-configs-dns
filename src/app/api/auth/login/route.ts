import { NextResponse } from "next/server";
import { applyAuthSessionCookies } from "@/lib/auth-cookie";
import type { LoginRequestDto, LoginResponseDto } from "@/lib/contracts/api";
import {
  createRequestId,
  enforceRateLimit,
  errorResponse,
  logApiError,
  sanitizeApiMessage,
  verifySameOriginCsrf,
} from "@/lib/server/request-security";
import { parseBodyOrThrow, loginSchema } from "@/lib/server/validators";
import { wpGraphqlLogin } from "@/lib/server/wp-login";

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
    namespace: "auth_login",
    max: 10,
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

  let payload: LoginRequestDto;
  try {
    payload = parseBodyOrThrow(loginSchema, body);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Dữ liệu không hợp lệ.", 400, requestId);
  }

  const result = await wpGraphqlLogin(endpoint, payload.username, payload.password);
  if (!result.ok) {
    logApiError(requestId, "/api/auth/login", result.message, { status: result.status });
    return errorResponse(sanitizeApiMessage(result.status, "Đăng nhập thất bại."), result.status, requestId);
  }

  // Security fix: JWT only in httpOnly cookies — not exposed in JSON response body.
  const responseBody: LoginResponseDto = { ok: true };
  const res = NextResponse.json(responseBody);
  applyAuthSessionCookies(res, { authToken: result.authToken, refreshToken: result.refreshToken }, request);
  return res;
}
