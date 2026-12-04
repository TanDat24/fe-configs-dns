import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { WP_AUTH_COOKIE_NAME } from "@/lib/auth-cookie";
import type { ChangePasswordRequestDto, ChangePasswordResponseDto } from "@/lib/contracts/api";
import {
  createRequestId,
  enforceRateLimit,
  errorResponse,
  logApiError,
  sanitizeApiMessage,
  verifySameOriginCsrf,
} from "@/lib/server/request-security";
import { changePasswordSchema, parseBodyOrThrow } from "@/lib/server/validators";
import { wpGraphqlChangePassword } from "@/lib/server/wp-change-password";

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
    namespace: "auth_change_password",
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

  const cookieStore = await cookies();
  const token = cookieStore.get(WP_AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return errorResponse("Bạn cần đăng nhập để tiếp tục.", 401, requestId);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Dữ liệu không hợp lệ.", 400, requestId);
  }

  let payload: ChangePasswordRequestDto;
  try {
    payload = parseBodyOrThrow(changePasswordSchema, body);
  } catch (err) {
    return errorResponse(err instanceof Error ? err.message : "Dữ liệu không hợp lệ.", 400, requestId);
  }

  const result = await wpGraphqlChangePassword(endpoint, token, {
    oldPassword: payload.oldPassword,
    newPassword: payload.newPassword,
    confirmPassword: payload.confirmPassword,
  });

  if (!result.ok) {
    logApiError(requestId, "/api/auth/change-password", result.message, { status: result.status });
    return errorResponse(sanitizeApiMessage(result.status, "Không thể đổi mật khẩu."), result.status, requestId);
  }

  const responseBody: ChangePasswordResponseDto = { message: result.message };
  return NextResponse.json(responseBody);
}
