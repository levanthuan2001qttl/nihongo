# 04. Cơ sở dữ liệu

PostgreSQL 18, 43 bảng. Định nghĩa gốc ở [db/schema/](../db/schema/); tài liệu này giải thích ý đồ. Trạng thái: **đã tạo bằng migration và có kiểm thử ràng buộc**.

## Nhóm bảng

| Nhóm | Tệp | Bảng |
|---|---|---|
| Nguồn và tệp | `sources.ts` | content_source, import_run, media_asset |
| Đăng nhập | `auth.ts` (sinh tự động) | user, session, account, verification |
| Từ điển và bài học | `dictionary.ts` | vocabulary, vocabulary_form, vocabulary_sense, vocabulary_kanji, vocabulary_example, kanji, grammar_point, grammar_example, example_sentence, lesson, lesson_item |
| Câu hỏi và thi | `assessment.ts` | question, question_revision, question_target, passage, exam, exam_section, exam_item, attempt, attempt_section, attempt_answer |
| Học tập | `learning.ts` | learner_profile, srs_card, srs_review, mistake, bookmark, lesson_progress, study_day |
| Biên tập | `editorial.ts` | content_review, audit_log, content_report |
| AI | `ai.ts` | ai_explanation, ai_conversation, ai_message, ai_usage, ai_daily_quota |

## Quan hệ: câu hỏi và bài làm

```mermaid
erDiagram
  content_source ||--o{ question : "nguồn"
  question ||--|{ question_revision : "các phiên bản"
  question |o--o| question_revision : "đang xuất bản"
  passage |o--o{ question_revision : "bài đọc chung"
  exam ||--|{ exam_section : "gồm"
  exam_section ||--|{ exam_item : "gồm"
  question_revision ||--o{ exam_item : "được ghim"
  user ||--o{ attempt : "làm"
  exam |o--o{ attempt : "theo đề"
  attempt ||--o{ attempt_section : "giờ từng phần"
  attempt ||--o{ attempt_answer : "câu trả lời"
  question_revision ||--o{ attempt_answer : "đúng nội dung đã làm"
```

## Quan hệ: từ điển và ôn tập

```mermaid
erDiagram
  content_source ||--o{ vocabulary : "nguồn"
  vocabulary ||--o{ vocabulary_form : "cách viết"
  vocabulary ||--o{ vocabulary_sense : "nghĩa vi, en"
  vocabulary ||--o{ vocabulary_kanji : "gồm chữ"
  kanji ||--o{ vocabulary_kanji : ""
  vocabulary ||--o{ vocabulary_example : ""
  example_sentence ||--o{ vocabulary_example : ""
  user ||--o{ srs_card : "ôn"
  vocabulary |o--o{ srs_card : ""
  kanji |o--o{ srs_card : ""
  grammar_point |o--o{ srs_card : ""
  srs_card ||--o{ srs_review : "nhật ký"
```

## Quy ước

| Hạng mục | Quy ước |
|---|---|
| Tên | Số ít, `snake_case` |
| Khóa chính | UUIDv7; ngoại lệ: `kanji.literal`, bảng nối, bảng của Better Auth (text) |
| Thời gian | `timestamptz`; bảng đăng nhập giữ kiểu do Better Auth sinh |
| Ngày học | `date` theo múi giờ trong `learner_profile.timezone` |
| Trạng thái nội dung | `draft` → `in_review` → `published` → `archived` |
| Nguồn gốc nội dung | `imported`, `ai`, `human` |
| Xóa | Nội dung thì lưu trữ, không xóa. Xóa người dùng thì xóa dữ liệu học của họ |
| JSON | Chỉ cho dữ liệu đi cùng nhau, không cần nối bảng: lựa chọn, lời giải, khối bài học |

## Quy tắc được cơ sở dữ liệu cưỡng chế

| Quy tắc | Cơ chế |
|---|---|
| Phiên bản câu hỏi không sửa, không xóa | Trigger `question_revision_immutable` |
| 3–4 lựa chọn, đáp án nằm trong phạm vi | `check` trên JSON |
| Câu đã xuất bản phải có phiên bản | `check` |
| Phiên bản xuất bản phải thuộc đúng câu đó | Khóa ngoại kép |
| Thẻ ôn, đánh dấu, mục bài học trỏ đúng một đối tượng | `num_nonnulls(...) = 1` |
| Mỗi người một thẻ cho mỗi đối tượng | Chỉ mục duy nhất có điều kiện |
| Mỗi người một bài đang làm cho mỗi đề | Chỉ mục duy nhất có điều kiện |
| Mỗi nguồn một lần nhập đang chạy | Chỉ mục duy nhất có điều kiện |
| Không xóa nguồn khi còn dữ liệu | `on delete restrict` |

## Quy tắc do tầng nghiệp vụ đảm nhận (chưa viết)
- Người duyệt khác người soạn.
- Chế độ thi: không gửi đáp án xuống trình duyệt; chấm và kiểm tra hạn giờ ở máy chủ.
- `srs_review.id` do trình duyệt tạo để gửi lại không ghi trùng.
- Tăng `ai_daily_quota` bằng một câu lệnh có điều kiện giới hạn (xem [tài liệu 07](07-ai-ho-tro-hoc.md)).

## Tìm kiếm (thiết kế)
Tiếng Việt: cột không dấu với `unaccent` và `pg_trgm`. Tiếng Nhật: bắt đầu bằng so khớp tiền tố trên `vocabulary_form.text` và `vocabulary.reading`; thử `pg_trgm` và PGroonga trên dữ liệu thật trước khi chọn, vì truy vấn tiếng Nhật thường chỉ 1–2 ký tự.

## Đổi lược đồ

```bash
# 1. sửa db/schema/*.ts
npm run db:generate     # tạo tệp SQL trong db/migrations
# 2. đọc lại tệp SQL vừa tạo
npm run db:migrate
npm run test:db
```

- Không sửa migration đã chạy ở máy thật; thêm migration mới.
- Đổi tên hoặc xóa cột làm theo hai lần phát hành: thêm cái mới, chuyển dữ liệu, rồi mới bỏ cái cũ.
- Trigger, hàm, extension viết tay bằng `npx drizzle-kit generate --custom`.
- Đổi cấu hình đăng nhập: `npm run auth:generate` rồi `npm run db:generate`.

## Dữ liệu gốc
`npm run db:seed` nạp bảng nguồn và bài làm thử N5. Chạy lại không tạo bản trùng; nội dung đổi thì thêm phiên bản; bản do người biên tập sửa được giữ nguyên.
