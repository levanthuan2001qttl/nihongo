# Nihongo Mỗi Ngày (tên tạm)

Web tự học thi JLPT bằng tiếng Việt: Next.js, PostgreSQL, chạy bằng Docker.

Kiến trúc, nguồn dữ liệu, cơ sở dữ liệu và lộ trình: [docs/](docs/README.md).

## Chạy khi phát triển

```bash
npm install
npm run setup:env    # một lần
npm run db:up        # cần Docker
npm run db:migrate
npm run db:seed
npm run dev
```

## Chạy toàn bộ bằng Docker

```bash
npm run setup:env    # một lần
docker compose --profile app up -d --build --wait web
```

Mở http://localhost:3100.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run test` | Kiểm thử đơn vị |
| `npm run test:db` | Kiểm thử trên PostgreSQL thật, dùng cơ sở dữ liệu tạm `jlpt_test` |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run lint` | Quy ước mã và ranh giới giữa các tầng |
| `npm run db:generate` | Tạo migration từ thay đổi lược đồ |
| `npm run db:studio` | Xem dữ liệu trên trình duyệt |

## Hiện có
- `/thu`: 5 câu N5 đọc từ cơ sở dữ liệu, furigana, lời giải.
- Khung menu; các mục ngoài "Hôm nay" là trang chờ.
- Lược đồ cho từ điển, thi, ôn tập, quản trị và AI (chưa có tính năng).

## Nội dung câu hỏi
Dữ liệu gốc ở [db/seed/data/n5-try.json](db/seed/data/n5-try.json), sửa xong chạy `npm run db:seed`.

| Viết | Hiện ra |
|---|---|
| `{学校\|がっこう}` | chữ có furigana |
| `__天気__` | gạch chân từ đang hỏi |
| `（　　）` | chỗ trống |

Câu hỏi hiện tại chưa được người dạy tiếng Nhật hiệu đính.
