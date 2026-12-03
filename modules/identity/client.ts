"use client";

import { anonymousClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/** Cùng nguồn gốc với trang nên không cần khai báo baseURL. */
export const authClient = createAuthClient({ plugins: [anonymousClient()] });
