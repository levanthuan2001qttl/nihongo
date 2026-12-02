import type { BetterAuthOptions } from "better-auth";
import { admin, anonymous } from "better-auth/plugins";
import { ac, roles } from "./permissions";

/** Phần cấu hình không phụ thuộc cơ sở dữ liệu, dùng chung cho cả lệnh sinh lược đồ. */
export const authOptions = {
  plugins: [
    anonymous({
      // Giữ tài khoản khách sau khi liên kết, vì chưa viết phần chuyển dữ liệu
      // học sang tài khoản mới. Xóa tài khoản khách sẽ xóa luôn tiến độ.
      disableDeleteAnonymousUser: true,
    }),
    admin({ ac, roles, defaultRole: "learner", adminRoles: ["admin"] }),
  ],
} satisfies BetterAuthOptions;
