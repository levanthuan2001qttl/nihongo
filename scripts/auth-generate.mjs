// Sinh lại db/schema/auth.ts từ cấu hình đăng nhập.
// Sau đó chạy `npm run db:generate` để tạo migration.
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const output = "db/schema/auth.ts";
execSync(
  `npx --yes auth@1.7.29 generate --config modules/identity/auth.cli.ts --adapter drizzle --dialect postgresql --output ${output} --yes`,
  { stdio: "inherit" },
);
writeFileSync(
  output,
  "// Tệp sinh tự động bởi `npm run auth:generate`, không sửa tay.\n" +
    readFileSync(output, "utf8"),
);
