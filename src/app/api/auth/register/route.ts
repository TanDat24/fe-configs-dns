import { NextResponse } from "next/server";
import { applyAuthSessionCookies } from "@/lib/auth-cookie";
import type { RegisterRequestDto, RegisterResponseDto } from "@/lib/contracts/api";
import {
  createRequestId,
  enforceRateLimit,
  errorResponse,
  logApiError,
  verifySameOriginCsrf,
} from "@/lib/server/request-security";
import { parseBodyOrThrow, registerSchema } from "@/lib/server/validators";
import { wpGraphqlLogin } from "@/lib/server/wp-login";
import { wpRegisterUser } from "@/lib/server/wp-register";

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
    namespace: "auth_register",
    max: 5,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { message: "Bạn thao tác quá nhanh. Vui lòng thử lại sau.", requestId, retryAfterSec: limit.retryAfterSec },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Dữ liệu không hợp lệ.", 400, requestId);
  }

  let payload: RegisterRequestDto;
  try {
    payload = parseBodyOrThrow(registerSchema, body);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Dữ liệu không hợp lệ.", 400, requestId);
  }

  const result = await wpRegisterUser(endpoint, payload.username, payload.email, payload.password);
  if (!result.ok) {
    logApiError(requestId, "/api/auth/register", result.message, { status: result.status });
    return errorResponse(result.message, result.status, requestId);
  }

  const loginResult = await wpGraphqlLogin(endpoint, payload.username, payload.password);
  if (!loginResult.ok) {
    const responseBody: RegisterResponseDto = { message: result.message };
    return NextResponse.json(responseBody);
  }

  const responseBody: RegisterResponseDto = { message: result.message, ok: true };
  const res = NextResponse.json(responseBody);
  applyAuthSessionCookies(
    res,
    { authToken: loginResult.authToken, refreshToken: loginResult.refreshToken },
    request,
  );
  return res;
}
