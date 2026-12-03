# 08. Triển khai và vận hành

## Môi trường phát triển

Cần Node.js 26, Docker.

```bash
npm install
npm run setup:env    # tạo .env với mật khẩu ngẫu nhiên, một lần
npm run db:up        # PostgreSQL ở 127.0.0.1:5433
npm run db:migrate
npm run db:seed
npm run dev
```

## Chạy toàn bộ bằng Docker

```bash
docker compose --profile app up -d --build --wait web   # http://localhost:3100
docker compose --profile app logs -f web
docker compose --profile app stop                       # dừng, giữ dữ liệu
```

| Dịch vụ | Hồ sơ | Việc |
|---|---|---|
| `db` | luôn chạy | PostgreSQL, dữ liệu ở volume `jlpt_db-data` |
| `migrate` | `app` | Chạy migration và nạp dữ liệu gốc rồi thoát |
| `web` | `app` | Ứng dụng; chỉ khởi động khi `migrate` thành công |
| `caddy` | `proxy` | HTTPS ở cổng 80, 443 |
| `backup` | `ops` | Tạo một bản sao lưu |

`docker compose down -v` **xóa cả dữ liệu**.

## Biến môi trường

| Biến | Dùng cho |
|---|---|
| `POSTGRES_PASSWORD` | Cơ sở dữ liệu. Đặt trước lần chạy đầu; đổi sau phải đổi cả trong PostgreSQL |
| `DATABASE_URL` | Công cụ chạy ngoài Docker |
| `DB_PORT`, `WEB_PORT` | Cổng trên máy chủ |
| `SITE_ADDRESS` | Tên miền cho Caddy |
| `BETTER_AUTH_SECRET` | Ký phiên đăng nhập, từ 32 ký tự. Đổi thì mọi người bị đăng xuất |
| `BETTER_AUTH_URL` | Địa chỉ khi chạy `npm run dev` (`http://localhost:3000`) |
| `WEB_ORIGIN` | Địa chỉ khi chạy Docker; mặc định `http://localhost:<WEB_PORT>`, trên máy chủ thật là `https://<tên miền>` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Đăng nhập Google. Để trống thì nút đăng nhập Google tự ẩn |

Đăng nhập kiểm tra nguồn gốc của yêu cầu: truy cập bằng địa chỉ khác `BETTER_AUTH_URL` / `WEB_ORIGIN` (ví dụ `127.0.0.1` thay vì `localhost`) sẽ bị từ chối.

## Bật đăng nhập Google
1. Vào [Google Cloud Console](https://console.cloud.google.com/apis/credentials), tạo **OAuth client ID** loại *Web application* (lần đầu phải cấu hình màn hình đồng ý OAuth).
2. Thêm **Authorized redirect URI**: `<địa chỉ trang>/api/auth/callback/google`, ví dụ `http://localhost:3000/api/auth/callback/google` khi phát triển, `https://<tên miền>/api/auth/callback/google` trên máy chủ. Mỗi địa chỉ một dòng.
3. Điền `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` vào `.env`, khởi động lại (`docker compose --profile app up -d --build --wait web` nếu chạy Docker).
4. Mở `/tai-khoan`, nút **Đăng nhập bằng Google** xuất hiện.

Chỉ xin quyền cơ bản (tên, email, ảnh). Màn hình đồng ý ở chế độ *Testing* chỉ cho các email đã thêm vào danh sách người thử.

## Tài khoản khách và đăng nhập
- Khách là một tài khoản thật trong cơ sở dữ liệu (`user.is_anonymous`), tạo khi người dùng bấm **Tiếp tục với tư cách khách**. Mỗi IP tạo tối đa 10 khách mỗi giờ (chỉ áp dụng khi chạy `production`).
- Khách đăng nhập Google thì dữ liệu học được chuyển sang tài khoản và tài khoản khách bị xóa, trong một giao dịch (`modules/learner/merge.ts`). Gộp lỗi thì không mất gì và việc đăng nhập vẫn thành công: tìm dòng log `Không gộp được dữ liệu của tài khoản khách`, dữ liệu khách còn nguyên trong bảng.
- Khi hai bên cùng có dữ liệu cho một đối tượng: ngày học và lượt dùng AI được **cộng dồn**, còn lại **giữ bản của tài khoản đăng nhập**.
- Thêm bảng dữ liệu học mới (có khóa ngoại tới `user`) thì phải khai báo trong `modules/learner/merge.ts`; kiểm thử trên PostgreSQL sẽ đỏ nếu quên.

## Đưa lên máy chủ
1. Cài Docker, lấy mã nguồn.
2. Tạo `.env` bằng giá trị mới, đặt `SITE_ADDRESS` là tên miền đã trỏ DNS.
3. `docker compose --profile app --profile proxy up -d --build`
4. Mở tường lửa chỉ cho 80, 443 và SSH. Cổng cơ sở dữ liệu và web chỉ nghe ở `127.0.0.1`.

Phần HTTPS qua Caddy mới kiểm tra cú pháp cấu hình, **chưa chạy với tên miền thật**.

## Cập nhật phiên bản

```bash
docker compose --profile ops run --rm backup
git pull
docker compose --profile app up -d --build --wait web
```

Build tải font từ Google Fonts nên cần mạng. Lệnh trên có vài giây gián đoạn.

`migrate` chạy cả `db:seed`. Seed không ghi đè bản do người biên tập sửa; khi đã có trang quản trị nên bỏ seed khỏi dịch vụ này.

## Sao lưu và khôi phục

```bash
# Sao lưu vào thư mục backups/
docker compose --profile ops run --rm backup

# Khôi phục (ghi đè dữ liệu hiện tại)
docker compose --profile app stop web
docker compose --profile ops run --rm backup pg_restore -h db -U jlpt -d jlpt --clean --if-exists --single-transaction /backups/TEN_TEP.dump
docker compose --profile app up -d --wait web
```

Cả hai lệnh đã chạy thử trên dữ liệu mẫu.

Việc cần làm trước khi có người dùng thật:
- Lịch sao lưu hàng ngày (cron trên máy chủ).
- **Chép bản sao ra ngoài máy chủ**, giữ 7 bản ngày và 4 bản tuần.
- Diễn tập khôi phục hàng tháng.
- Sao lưu thư mục media khi có.

## Giám sát
- `GET /api/health`; Docker tự đánh dấu container không khỏe.
- Công cụ giám sát bên ngoài gọi đường dẫn này và báo khi lỗi.
- Giới hạn kích thước nhật ký Docker, theo dõi dung lượng đĩa.

## Khi mất cơ sở dữ liệu
Trang "Hôm nay" vẫn mở; trang làm bài hiện thông báo và nút thử lại. Câu hỏi đã nằm trong bộ nhớ đệm có thể còn hiện vài phút.

## Khi cần nhiều hơn một máy
- Bộ nhớ đệm chuyển sang `cacheHandlers` dùng kho chung.
- Đặt `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` giống nhau giữa các bản.
- Media chuyển sang kho S3.
- Xem `node_modules/next/dist/docs/01-app/02-guides/self-hosting.md`.

## Danh sách trước khi công bố
- [ ] Trang quyền riêng tư (Nghị định 13/2023/NĐ-CP), điều khoản, nguồn dữ liệu
- [ ] Nội dung tiếng Nhật đã được người dạy duyệt
- [ ] Quy tắc thi đã đối chiếu jlpt.jp
- [ ] Sao lưu tự động ra ngoài máy chủ
- [ ] Giới hạn tần suất đăng nhập. Mới xong một phần: tạo tài khoản khách bị chặn từ lần thứ 11 trong giờ (đã thử trên bản `production`). Còn lại: đăng nhập Google dùng mặc định của thư viện, và **chưa kiểm tra sau Caddy** (cần xác nhận `X-Forwarded-For` mang IP người dùng, không phải IP của Caddy, nếu không mọi người dùng chung một bộ đếm)
- [ ] Trần chi tiêu AI
- [ ] Cách xóa tài khoản và dữ liệu
