import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import { authEnv } from "@/shared/config/env";
import { authOptions } from "./auth-options";

/**
 * Cấu hình đăng nhập. Chưa gắn vào route nào: khi làm màn hình đăng nhập,
 * thêm app/api/auth/[...all]/route.ts gọi tới đây.
 */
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
    ...authOptions,
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    socialProviders: google ? { google } : {},
  });
}
