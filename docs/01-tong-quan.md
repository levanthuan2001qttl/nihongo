# 01. Tổng quan

## Mục tiêu
Giúp người Việt tự học và luyện thi JLPT N5 đến N1: học kiến thức, luyện theo dạng câu, thi thử, ôn đúng lúc và biết mình yếu ở đâu. Bắt đầu với **N5**.

## Người dùng

| Vai trò | Việc chính |
|---|---|
| Khách | Làm thử không cần đăng nhập |
| Người học (`learner`) | Học, luyện, thi, ôn thẻ, xem tiến độ |
| Biên tập (`editor`) | Soạn nội dung, gửi duyệt |
| Duyệt bài (`reviewer`) | Duyệt, xuất bản, xử lý báo lỗi |
| Quản trị (`admin`) | Người dùng, nhập dữ liệu, chi phí AI |

## Các khối chức năng

| Khối | Nội dung | Trạng thái |
|---|---|---|
| Làm thử | 5 câu N5, furigana, lời giải | Đã có |
| Khung giao diện | Sidebar, tab đáy | Đã có |
| Tài khoản | Google, khách, vai trò | Khách và hồ sơ học chạy được; Google chờ khóa (xem tài liệu 08); vai trò mới có cấu hình |
| Từ điển | Từ vựng, kanji, ngữ pháp, ví dụ | Có lược đồ |
| Bài học | Bài theo chủ đề, tiến độ | Có lược đồ |
| Luyện tập và thi | Ngân hàng câu hỏi, đề, bài làm, sổ câu sai | Có lược đồ; mới dùng cho bài làm thử |
| Ôn tập | Thẻ FSRS | Có lược đồ |
| Quản trị nội dung | Soạn, duyệt, nhập dữ liệu, báo lỗi | Có lược đồ |
| AI hỗ trợ | Lời giải soạn trước, hỏi đáp, giới hạn lượt | Có lược đồ |

**Chưa tính trong thiết kế này:** gói trả phí và thanh toán, lớp học và nhóm, thi Nói và Viết (JLPT không thi), ứng dụng di động riêng.

## Kiến trúc hệ thống

Một ứng dụng Next.js (monolith chia module), một PostgreSQL, tự chạy bằng Docker.

```mermaid
flowchart LR
  U[Trình duyệt] -->|HTTPS| C[Caddy]
  C --> W[Next.js: giao diện, API, tác vụ máy chủ]
  W --> D[(PostgreSQL 18)]
  W --> F[(Kho tệp: audio, ảnh)]
  W -.->|thiết kế| A[Claude API]
  J[Tác vụ định kỳ: nhập dữ liệu, sao lưu] -.-> D
  S[Nguồn mở: JMdict, KANJIDIC2, KanjiVG, Tatoeba] -.-> J
```

Nét đứt là phần mới thiết kế. Bản sao lưu hiện chạy bằng lệnh tay.

## Yêu cầu phi chức năng

| Yêu cầu | Cách đáp ứng |
|---|---|
| Dùng tốt trên điện thoại | Thiết kế từ màn 320px |
| Tải nhanh, lên được Google | Khung trang dựng sẵn, dữ liệu truyền dần |
| Kết quả thi đáng tin | Chấm và giữ giờ ở máy chủ; phiên bản câu hỏi bất biến |
| Đúng giấy phép | Mọi bản ghi nội dung gắn với một nguồn |
| Không mất dữ liệu học | Ràng buộc ở cơ sở dữ liệu, sao lưu có thử khôi phục |
| Chi phí kiểm soát được | Giới hạn lượt AI, ghi lại từng lần gọi |
| Quy mô ban đầu | Một máy chủ; điểm cần đổi khi mở rộng ghi ở [tài liệu 08](08-trien-khai-van-hanh.md) |

## Quyết định chính

| # | Quyết định | Lý do | Đánh đổi |
|---|---|---|---|
| 1 | Next.js cho cả web và API | Một ngôn ngữ, một mã nguồn, ít vận hành | App di động sau này cần mở thêm API |
| 2 | Tự host bằng Docker | Chi phí cố định, chuyển máy dễ | Tự lo sao lưu, cập nhật, bảo mật |
| 3 | PostgreSQL là nơi lưu duy nhất | Ít thành phần; đủ cho dữ liệu quan hệ, JSON, hàng đợi | Tìm kiếm tiếng Nhật cần thử nghiệm thêm |
| 4 | Nội dung tách thành định danh và phiên bản | Sửa câu hỏi không làm sai lịch sử làm bài | Truy vấn thêm một phép nối |
| 5 | Nội dung phải qua người duyệt | Sai tiếng Nhật là mất niềm tin | Tốn công biên tập |
