/** Domain assignment is performed by administrators in WordPress. */
export async function POST() {
  return Response.json({
    code: "ADMIN_ASSIGNMENT_REQUIRED",
    message: "Tên miền cần được quản trị viên gán cho tài khoản. Vui lòng liên hệ hỗ trợ.",
  }, { status: 403 });
}
