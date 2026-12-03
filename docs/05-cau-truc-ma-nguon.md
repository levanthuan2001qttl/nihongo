# 05. Cấu trúc mã nguồn

## Thư mục

```
app/                  Chỉ định tuyến và ghép trang
  (shell)/            Trang có menu
  (single)/           Trang một nhiệm vụ (/thu)
  api/health/         Kiểm tra sức khỏe
modules/              Nghiệp vụ, chia theo lĩnh vực
  assessment/         Câu hỏi, làm bài
    components/         Giao diện làm bài
    content-schema.ts   Quy tắc nội dung
    quiz.ts             Logic thuần
    queries.ts          Truy vấn (nhận db làm tham số)
    data.ts             Truy cập từ máy chủ, có bộ nhớ đệm
  identity/           Đăng nhập, vai trò, đọc phiên (session.ts)
  learner/            Hồ sơ học, gộp dữ liệu khách vào tài khoản (merge.ts)
shared/               Dùng chung, không biết nghiệp vụ
  jlpt/               Cấp độ, dạng câu, quy tắc điểm
  japanese/           Furigana
  settings/ shell/ ui/ config/
db/
  schema/             Lược đồ
  migrations/         SQL theo thứ tự
  seed/               Dữ liệu gốc
tests/unit/  tests/db/
infra/                Cấu hình máy chủ
scripts/              Công cụ phát triển
```

Module mới (`dictionary`, `srs`, `editorial`, `ai`) tạo khi bắt đầu làm tính năng, theo cùng mẫu với `assessment`.

## Hướng phụ thuộc

```mermaid
flowchart TD
  app --> modules
  app --> shared
  modules --> shared
  modules --> db
  db --> shared
```

| Quy tắc | ESLint chặn |
|---|---|
| `shared/` không import `app/`, `modules/`, `db/` | Có |
| `modules/` không import `app/` | Có |
| Component không import `db/`, `data`, `queries` | Có |
| `db/schema` chỉ lấy **kiểu** và hằng thuần từ `modules/`, `shared/` | Không, giữ bằng review |

## Luồng đọc dữ liệu

```
app/(single)/thu/page.tsx
  → connection()            đọc lúc có yêu cầu, build không cần cơ sở dữ liệu
  → modules/assessment/data.ts     "use cache", thẻ exam:<slug>
  → queries.ts → PostgreSQL
  → <Quiz questions={...}>  nhận dữ liệu qua props
```

- `data.ts` đánh dấu `server-only`; script và kiểm thử gọi thẳng `queries.ts`.
- Khi trang quản trị xuất bản nội dung, gọi `updateTag(examCacheTag(slug))`.
- Bộ nhớ đệm nằm trong tiến trình, đủ cho một máy chủ.

## Luồng ghi dữ liệu (quy ước cho tính năng mới)

Dùng Server Action. Mỗi action làm đủ bốn bước, theo thứ tự:

1. Lấy phiên đăng nhập ở máy chủ.
2. Kiểm tra dữ liệu vào bằng Zod.
3. Kiểm tra quyền và quyền sở hữu bản ghi.
4. Ghi trong giao dịch, trả về chỉ những gì giao diện cần.

Server Action gọi được trực tiếp từ bên ngoài, nên không dựa vào việc nút bị ẩn trên giao diện.

## Route API

| Route | Việc | Trạng thái |
|---|---|---|
| `GET /api/health` | 200 khi truy vấn được cơ sở dữ liệu, 503 khi không | Đã có |
| `/api/auth/[...all]` | Better Auth | Đã có |
| `POST /api/ai/chat` | Trả lời dạng luồng | Thiết kế |
| `GET /media/[key]` | Phục vụ audio, ảnh | Thiết kế |

## Bảo mật

| Điểm | Quy định |
|---|---|
| Phân quyền | Kiểm tra trong action và tầng dữ liệu; `proxy.ts` chỉ chuyển hướng sơ bộ |
| Chế độ thi | Kiểu dữ liệu riêng không có đáp án và lời giải |
| Bí mật | Chỉ ở biến môi trường máy chủ, không đặt tiền tố `NEXT_PUBLIC_` |
| Nội dung người dùng | Không chèn HTML thô; markdown phải lọc |
| Giới hạn tần suất | Cho đăng nhập, báo lỗi, AI |

Kiểu `Question` hiện tại có kèm đáp án, đúng cho làm thử và luyện tập. **Không dùng lại cho chế độ thi.**

## Quy tắc viết mã
- Logic tính toán tách khỏi React và cơ sở dữ liệu để kiểm thử được.
- Một sự thật một chỗ: quy tắc JLPT ở `shared/jlpt`, quy tắc nội dung ở `content-schema.ts`.
- Chuỗi tiếng Nhật hiển thị qua `JpText` để có `lang="ja"`.
- Không hiện số liệu viết cứng nếu đếm được từ dữ liệu. Ngoại lệ hiện tại: số câu làm thử ở `trial.ts`, có kiểm thử giữ khớp với dữ liệu gốc.
