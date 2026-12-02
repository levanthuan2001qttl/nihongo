// Chỉ dùng cho `npm run auth:generate`, ứng dụng không nạp tệp này.
import { betterAuth } from "better-auth";
import { authOptions } from "./auth-options";

export const auth = betterAuth(authOptions);
