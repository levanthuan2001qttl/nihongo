import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Noto_Sans_JP } from "next/font/google";
import { SITE_DESCRIPTION, SITE_NAME } from "@/shared/config/site";
import "./globals.css";

const uiFont = Be_Vietnam_Pro({
  variable: "--font-ui",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

// Font tiếng Nhật chia thành nhiều mảnh, trình duyệt chỉ tải mảnh cần dùng.
const japaneseFont = Noto_Sans_JP({
  variable: "--font-jp",
  preload: false,
});

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
};

export const viewport: Viewport = { themeColor: "#f7f7fb" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${uiFont.variable} ${japaneseFont.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
