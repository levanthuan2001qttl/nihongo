import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { getDb } from "@/db/client";
import { type Auth, createAuth } from "./auth";

// Giữ một bản duy nhất, kể cả khi `next dev` nạp lại mô-đun.
const globalStore = globalThis as unknown as { jlptAuth?: Auth };

export function getAuth(): Auth {
  globalStore.jlptAuth ??= createAuth(getDb());
  return globalStore.jlptAuth;
}

/** Người đang dùng, chỉ gồm những gì giao diện cần. */
export interface Viewer {
  id: string;
  name: string;
  /** null với tài khoản khách: email của họ chỉ là giá trị giữ chỗ. */
  email: string | null;
  image: string | null;
  isGuest: boolean;
}

/**
 * Người dùng hiện tại, hoặc null nếu chưa có phiên. Đọc cookie nên chỉ gọi
 * được ở nơi đã nằm trong <Suspense> hoặc trong Server Action.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  // Đọc headers() TRƯỚC khi đụng tới cơ sở dữ liệu: lúc build, bước này dừng
  // việc dựng trang lại, nên build không cần biến môi trường.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const { user } = session;
  const isGuest = Boolean(user.isAnonymous);
  return {
    id: user.id,
    name: isGuest ? "Khách" : user.name,
    email: isGuest ? null : user.email,
    image: user.image ?? null,
    isGuest,
  };
});
