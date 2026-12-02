# 06. Quản trị nội dung

Trạng thái: **thiết kế**. Đã có bảng, vai trò ([modules/identity/permissions.ts](../modules/identity/permissions.ts)) và bộ quy tắc câu hỏi ([content-schema.ts](../modules/assessment/content-schema.ts)).

## Quyền

| Quyền | learner | editor | reviewer | admin |
|---|:-:|:-:|:-:|:-:|
| Tạo, sửa, gửi duyệt | | ✓ | ✓ | ✓ |
| Duyệt, xuất bản, lưu trữ | | | ✓ | ✓ |
| Xử lý báo lỗi | | | ✓ | ✓ |
| Yêu cầu AI soạn nháp | | ✓ | ✓ | ✓ |
| Chạy nhập dữ liệu | | | | ✓ |
| Xem chi phí AI, quản lý người dùng | | | | ✓ |

Người duyệt không được duyệt bài do chính mình soạn.

## Vòng đời

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> in_review: gửi duyệt
  in_review --> draft: yêu cầu sửa
  in_review --> published: duyệt
  published --> published: phiên bản mới được duyệt
  published --> archived: gỡ
  archived --> in_review: khôi phục
```

**Sửa câu đang xuất bản:** tạo phiên bản mới; người học vẫn thấy bản cũ tới khi bản mới được duyệt; khi đó `published_revision_id` trỏ sang bản mới.

Đề thi ghim phiên bản trong `exam_item`. Sau khi sửa câu, người duyệt chọn "cập nhật vào đề" cho từng đề; bài đã làm không đổi.

Trạng thái "chờ duyệt" của một phiên bản mới trên câu đã xuất bản được suy ra từ phiên bản mới nhất và `content_review`; khi làm tính năng có thể thêm cột `question.pending_revision_id` nếu truy vấn hàng đợi phức tạp.

## Màn hình

| Đường dẫn | Việc |
|---|---|
| `/quan-tri` | Hàng đợi chờ duyệt, báo lỗi mở, lần nhập gần nhất |
| `/quan-tri/cau-hoi` | Lọc theo cấp, dạng, trạng thái |
| `/quan-tri/cau-hoi/[id]` | Soạn, **xem trước đúng như người học thấy**, so sánh phiên bản |
| `/quan-tri/de-thi` | Ghép đề, đặt thời gian từng phần |
| `/quan-tri/tu-dien` | Duyệt nghĩa Việt và âm Hán Việt hàng loạt |
| `/quan-tri/bao-loi` | Xử lý báo lỗi |
| `/quan-tri/nhap-du-lieu` | Nhập tệp, xem lịch sử nhập |
| `/quan-tri/nguoi-dung` | Gán vai trò, khóa tài khoản |

## Kiểm tra tự động trước khi gửi duyệt

Đã có trong mã:
- 3–4 lựa chọn, không trùng, đáp án hợp lệ.
- Cú pháp furigana đúng.
- Câu đọc chữ Hán không lộ cách đọc; câu viết chữ Hán không lộ chữ cần chọn.

Nên thêm:
- Câu sắp xếp ★: đủ thứ tự đúng trong `extra`.
- Phần nghe: bắt buộc có audio và lời thoại.
- Cảnh báo từ hoặc chữ vượt cấp.
- Cảnh báo câu gần giống câu đã có.

## Nhập hàng loạt
Định dạng JSON giống [n5-try.json](../db/seed/data/n5-try.json). Quy trình: tải tệp → kiểm tra toàn bộ, báo lỗi theo từng dòng → xem trước → ghi thành `draft`. Khác với `db:seed` (tự xuất bản), nhập qua trang quản trị **không bao giờ tự xuất bản**.

Mọi thao tác ghi thêm một dòng `audit_log`.
