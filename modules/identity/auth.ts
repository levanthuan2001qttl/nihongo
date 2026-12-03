import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import { absorbGuestAccount } from "@/modules/learner/merge";
import { authEnv } from "@/shared/config/env";
import { buildAuthOptions } from "./auth-options";

/** Đăng nhập Google chỉ bật khi đã cấu hình khóa. */
export function googleConfigured(): boolean {
  const env = authEnv();
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

export function createAuth(db: Db) {
  const env = authEnv();
  const google =
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? {
          clientId: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
        }
      : undefined;

  return betterAuth({
    ...buildAuthOptions({
      // Chạy khi người đang dùng tài khoản khách đăng nhập vào tài khoản thật.
      // Gộp lỗi thì dữ liệu khách còn nguyên trong cơ sở dữ liệu (giao dịch
      // hoàn tác). Không ném lỗi ra ngoài để việc đăng nhập vẫn thành công.
      async onLinkAccount({ anonymousUser, newUser }) {
        const fromId = anonymousUser.user.id;
        const toId = newUser.user.id;
        if (fromId === toId || newUser.user.isAnonymous) return;
        try {
          await absorbGuestAccount(db, fromId, toId);
        } catch (error) {
          console.error("Không gộp được dữ liệu của tài khoản khách", {
            fromId,
            toId,
            error,
          });
        }
      },
    }),
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    socialProviders: google ? { google } : {},
    // Mỗi lần tạo tài khoản khách là một dòng trong cơ sở dữ liệu, nên chặn
    // tạo hàng loạt. Mặc định của thư viện chỉ bật ở môi trường production.
    rateLimit: {
      customRules: {
        "/sign-in/anonymous": { window: 3600, max: 10 },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
