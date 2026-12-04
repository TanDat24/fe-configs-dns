import Link from "next/link";

export default function ServicePolicyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <article className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-semibold text-zinc-900">Chính sách dịch vụ</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Cập nhật lần cuối: {new Date().toLocaleDateString("vi-VN")}
        </p>

        <section className="mt-6 space-y-3 text-sm leading-6 text-zinc-700">
          <h2 className="text-base font-semibold text-zinc-900">1. Mục đích thu thập thông tin</h2>
          <p>
            Hệ thống có thể thu thập và xử lý thông tin tài khoản từ nhà cung cấp đăng nhập bên thứ ba (Google, Zalo)
            để xác thực danh tính, tạo hoặc liên kết tài khoản và hỗ trợ sử dụng dịch vụ quản lý tên miền.
          </p>
        </section>

        <section className="mt-5 space-y-3 text-sm leading-6 text-zinc-700">
          <h2 className="text-base font-semibold text-zinc-900">2. Phạm vi thông tin xử lý</h2>
          <p>
            Các thông tin có thể bao gồm: tên hiển thị, địa chỉ email, ảnh đại diện và định danh tài khoản từ nhà cung
            cấp đăng nhập bên thứ ba.
          </p>
        </section>

        <section className="mt-5 space-y-3 text-sm leading-6 text-zinc-700">
          <h2 className="text-base font-semibold text-zinc-900">3. Lưu trữ và bảo mật</h2>
          <p>
            Dữ liệu được lưu trữ trên hệ thống máy chủ của chúng tôi và áp dụng các biện pháp kỹ thuật phù hợp để bảo
            vệ thông tin cá nhân khỏi truy cập trái phép, mất mát hoặc sử dụng sai mục đích.
          </p>
        </section>

        <section className="mt-5 space-y-3 text-sm leading-6 text-zinc-700">
          <h2 className="text-base font-semibold text-zinc-900">4. Quyền của người dùng</h2>
          <p>
            Người dùng có quyền yêu cầu cập nhật, chỉnh sửa hoặc xóa thông tin theo quy định pháp luật hiện hành.
            Vui lòng liên hệ bộ phận hỗ trợ để được hướng dẫn.
          </p>
        </section>

        <section className="mt-5 space-y-3 text-sm leading-6 text-zinc-700">
          <h2 className="text-base font-semibold text-zinc-900">5. Liên hệ hỗ trợ</h2>
          <p>
            Nếu bạn có bất kỳ câu hỏi nào về chính sách này, vui lòng liên hệ qua email hỗ trợ của hệ thống.
          </p>
        </section>

        <div className="mt-8">
          <Link
            href="/logout"
            className="inline-flex h-10 items-center rounded-md border border-zinc-200 px-4 text-sm text-zinc-700 transition hover:bg-zinc-50"
          >
            Quay lại trang đăng nhập
          </Link>
        </div>
      </article>
    </main>
  );
}

