import type { BetterAuthOptions } from "better-auth";
import { admin, anonymous } from "better-auth/plugins";
import { ac, roles } from "./permissions";

type LinkHook = NonNullable<NonNullable<Parameters<typeof anonymous>[0]>["onLinkAccount"]>;

/**
 * Phần cấu hình không phụ thuộc cơ sở dữ liệu. Lệnh sinh lược đồ gọi không có
 * hook; ứng dụng truyền hook gộp dữ liệu khách vào.
 */
export function buildAuthOptions(hooks: { onLinkAccount?: LinkHook } = {}) {
  return {
    plugins: [
      anonymous({
        onLinkAccount: hooks.onLinkAccount,
        // Tự xóa tài khoản khách sau khi liên kết sẽ xóa luôn dữ liệu học nếu
        // việc gộp lỗi. Vì vậy tắt cách xóa của thư viện: hook gộp tự xóa
        // trong cùng giao dịch với việc chuyển dữ liệu (xem auth.ts).
        disableDeleteAnonymousUser: true,
      }),
      admin({ ac, roles, defaultRole: "learner", adminRoles: ["admin"] }),
    ],
  } satisfies BetterAuthOptions;
}

export const authOptions = buildAuthOptions();
