# 02. Công nghệ

## Đang dùng

| Lớp | Công nghệ | Phiên bản | Vai trò |
|---|---|---|---|
| Ngôn ngữ | TypeScript | 5 | Toàn bộ mã |
| Chạy mã | Node.js | 26 | Máy chủ và công cụ |
| Web | Next.js (App Router, Cache Components) | 16.4 | Giao diện, API |
| Giao diện | React, Tailwind CSS, Lucide | 19.3, 4.3 | |
| Cơ sở dữ liệu | PostgreSQL | 18 | Lưu trữ |
| Truy cập dữ liệu | Drizzle ORM, drizzle-kit, `pg` | 0.45, 0.31, 8 | Lược đồ, migration, truy vấn |
| Đăng nhập | Better Auth (khách, vai trò) | 1.7 | Đã có: khách, Google, hồ sơ học |
| Kiểm tra dữ liệu | Zod | 4 | Biến môi trường, nội dung |
| Ôn tập | ts-fsrs | 6 | Đã cài, dùng khi làm flashcard |
| Kiểm thử | Vitest | 5 | Đơn vị và cơ sở dữ liệu |
| Đóng gói | Docker Compose | | Chạy và triển khai |
| Reverse proxy | Caddy | 2 | HTTPS (hồ sơ `proxy`) |

## Sẽ thêm khi cần (thiết kế)

| Nhu cầu | Chọn | Thời điểm |
|---|---|---|
| Gọi AI | `@anthropic-ai/sdk` | Giai đoạn AI |
| Tác vụ nền, lịch chạy | pg-boss (hàng đợi trên PostgreSQL) | Khi nhập dữ liệu tự động |
| Tìm kiếm | `unaccent`, `pg_trgm`; thử PGroonga cho tiếng Nhật | Khi làm tra cứu |
| Kiểm thử trình duyệt | Playwright trong dự án | Khi có luồng đăng nhập |
| CI | Chạy `typecheck`, `lint`, `test`, `test:db`, build ảnh | Ngay khi đưa lên git |
| Theo dõi lỗi | Nhật ký có cấu trúc, công cụ tự host | Trước khi mở cho người dùng |

## Đã cân nhắc và không chọn

| Phương án | Lý do |
|---|---|
| Backend riêng (Go, NestJS) | Hai mã nguồn trong khi chưa có app thứ hai dùng API |
| PostgreSQL 19 | Mới ra bản 19.0; dùng 18 đã qua nhiều bản vá, nâng sau |
| Drizzle 1.0 | Còn ở bản rc; chuyển khi ổn định |
| Auth.js (`next-auth`) | Better Auth có sẵn tài khoản khách và phân quyền |
| MinIO | [Kho mã đã lưu trữ ngày 25/04/2026](https://github.com/minio/minio), không còn bảo trì |
| Redis | Chưa có nhu cầu mà PostgreSQL không đáp ứng |
| Microservice | Quá mức so với quy mô và số người phát triển |

## Lưu tệp media
Giai đoạn đầu: thư mục trên ổ đĩa (volume Docker), phục vụ qua ứng dụng hoặc Caddy. Bảng `media_asset` chỉ giữ `storage_key`, nên đổi sang kho tương thích S3 sau này không phải sửa dữ liệu nội dung. **Chưa cài đặt.**

## Lưu ý phiên bản
Next.js 16 khác nhiều bản cũ (ví dụ `middleware` đổi thành `proxy`, `error.tsx` nhận `retry`). Đọc tài liệu đi kèm trong `node_modules/next/dist/docs/` trước khi viết mã mới; xem [AGENTS.md](../AGENTS.md).
