// Vitest không chạy được trên Windows khi chữ ổ đĩa viết thường (d:\...),
// như trong terminal của VS Code. Chạy lại từ đường dẫn đúng như trên đĩa.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { join } from "node:path";

const root = realpathSync.native(process.cwd());
const vitest = join(root, "node_modules", "vitest", "vitest.mjs");
const result = spawnSync(
  process.execPath,
  [vitest, "run", ...process.argv.slice(2)],
  { cwd: root, stdio: "inherit" },
);

process.exit(result.status ?? 1);
