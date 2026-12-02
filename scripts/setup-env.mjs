// Tạo tệp .env cho máy phát triển với mật khẩu ngẫu nhiên. Không ghi đè tệp đã có.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.log(".env đã có, giữ nguyên.");
  process.exit(0);
}

const password = randomBytes(18).toString("hex");
const secret = randomBytes(32).toString("hex");
const env = readFileSync(".env.example", "utf8")
  .replaceAll("__DB_PASSWORD__", password)
  .replace("__AUTH_SECRET__", secret);

writeFileSync(".env", env, { flag: "wx" });
console.log("Đã tạo .env.");
