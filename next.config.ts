import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Chỉ bật khi build ảnh Docker: trên Windows, tạo bản standalone cần quyền riêng.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // Tạm thời: "/" sẽ là trang giới thiệu khi làm tới.
  async redirects() {
    return [{ source: "/", destination: "/hom-nay", permanent: false }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
