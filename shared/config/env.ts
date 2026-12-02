import { z } from "zod";

/**
 * Biến môi trường được kiểm tra khi dùng đến, không phải lúc nạp mô-đun,
 * để build được ảnh Docker mà không cần cơ sở dữ liệu hay khóa bí mật.
 */
const databaseSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

const authSchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
});

function read<T>(schema: z.ZodType<T>): T {
  const result = schema.safeParse(process.env);
  if (!result.success) {
    throw new Error(
      `Biến môi trường chưa đúng:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

export const databaseEnv = () => read(databaseSchema);
export const authEnv = () => read(authSchema);
