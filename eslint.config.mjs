import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** Cấm một nhóm tệp import từ những đường dẫn nhất định. */
function boundary(files, group, message) {
  return {
    files,
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ group, message }] }],
    },
  };
}

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Ranh giới giữa các tầng, xem docs/05-cau-truc-ma-nguon.md
  boundary(["shared/**"], ["@/app/*", "@/modules/*", "@/db/*"],
    "shared/ không được phụ thuộc app/, modules/ hay db/."),
  boundary(["modules/**"], ["@/app/*"], "modules/ không được phụ thuộc app/."),
  boundary(["modules/**/components/**"], ["@/app/*", "@/db/*", "../data", "../queries"],
    "Component không truy cập cơ sở dữ liệu, hãy nhận dữ liệu qua props."),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
