import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/modules/identity/session";

// Tạo đối tượng đăng nhập khi có yêu cầu đầu tiên, để build không cần biến môi trường.
export const { GET, POST } = toNextJsHandler((request) =>
  getAuth().handler(request),
);
