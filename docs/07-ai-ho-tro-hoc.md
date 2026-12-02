# 07. AI hỗ trợ học

Trạng thái: **thiết kế**, đã có bảng. Chưa có mã gọi AI.

## Dùng vào đâu

| Tính năng | Cách chạy | Người duyệt |
|---|---|---|
| Lời giải câu hỏi | Soạn trước theo lô, lưu `ai_explanation` | **Bắt buộc** trước khi hiện |
| Dịch nháp nghĩa Việt, câu ví dụ | Theo lô | **Bắt buộc** |
| Hỏi đáp về câu đang làm | Trực tiếp, trả lời dạng luồng | Không; có nút báo sai và nhãn "AI có thể sai" |

Không dùng AI để chấm trắc nghiệm hoặc tự xuất bản nội dung. Chế độ thi tắt hỏi đáp.

## Luồng

```mermaid
flowchart LR
  subgraph Soạn trước
    Q[Câu chưa có lời giải] --> B[Message Batches API] --> D[ai_explanation: unreviewed] --> R[Người duyệt] --> P[Phiên bản câu mới]
  end
  subgraph Hỏi đáp
    U[Người học] --> L{Còn lượt?} -- hết --> N[Báo hết lượt]
    L -- còn --> S[POST /api/ai/chat] --> C[Claude API, streaming] --> S
    S --> H[Lưu ai_message, ai_usage]
  end
```

Lời giải được duyệt trở thành phiên bản câu hỏi mới, nên người học không cần gọi AI khi xem.

## Cấu hình gọi mô hình

| Mục | Đề xuất |
|---|---|
| Mô hình | Biến `AI_MODEL`, mặc định `claude-opus-5-5` |
| Độ sâu suy luận | Đặt rõ `output_config.effort` (mặc định của Opus 5.5 là `medium`) |
| Tham số không gửi | `thinking.budget_tokens`, `temperature`; không ép `tool_choice` |
| Lời giải theo lô | `output_config.format` theo lược đồ `{translation, analysis, tip}`, kiểm tra lại bằng Zod |
| Bộ nhớ đệm lời nhắc | Phần ổn định (vai trò, quy tắc, ngữ cảnh câu hỏi) đặt trước `cache_control`; theo dõi `cache_read_input_tokens` |
| Từ chối trả lời | Kiểm tra `stop_reason === "refusal"` trước khi đọc nội dung; với hỏi đáp bật `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`). Batches API không nhận tham số này |
| Lịch sử hội thoại | Lưu và gửi lại nguyên các khối nội dung, chỉ nối thêm. Cắt ngắn thì mở hội thoại mới |
| Khóa API | `ANTHROPIC_API_KEY` chỉ ở máy chủ |

Lời nhắc có phiên bản (`prompt_version`) để so sánh chất lượng và soạn lại có chọn lọc. Trước khi đổi lời nhắc hoặc mô hình, chạy bộ mẫu khoảng 50 câu do người dạy chấm.

## Giới hạn lượt
Tăng bộ đếm bằng một câu lệnh; không có dòng trả về nghĩa là hết lượt:

```sql
insert into ai_daily_quota (user_id, day, feature, used)
values ($1, $2, 'chat', 1)
on conflict (user_id, day, feature)
do update set used = ai_daily_quota.used + 1
where ai_daily_quota.used < $3
returning used;
```

Đề xuất ban đầu: người đăng nhập 5 lượt/ngày, khách không dùng. Thêm giới hạn độ dài câu hỏi, số lượt mỗi hội thoại, và **trần chi tiêu toàn hệ thống mỗi ngày**.

## Chi phí ước tính

Giá mỗi triệu token (bảng giá lưu ngày 03/11/2026, kiểm tra lại khi triển khai):

| Mô hình | Vào | Ra | Đọc đệm |
|---|---|---|---|
| `claude-opus-5-5` | $4 | $20 | $0.20 |
| `claude-sonnet-5-5` | $2 | $10 | $0.10 |
| `claude-haiku-5-5` (lời nhắc ≤100K) | $0.10 | $0.50 | — |

Xử lý theo lô giảm 50%.

Giả định: một lời giải 1.500 token vào, 1.200 token ra (gồm suy luận). Một lượt hỏi đáp 2.000 token đọc đệm, 800 vào, 1.000 ra; với Haiku tính cả 2.800 token vào ở giá thường. Chưa tính phí ghi đệm.

| Khối lượng | Opus 5.5 | Sonnet 5.5 | Haiku 5.5 |
|---|---|---|---|
| Soạn 1.000 lời giải (theo lô) | ~$15 | ~$7.5 | ~$0.40 |
| 1.000 lượt hỏi đáp | ~$24 | ~$12 | ~$0.80 |
| 1.000 người × 5 lượt × 30 ngày | ~$3.500 | ~$1.800 | ~$120 |

Hỏi đáp là khoản lớn. **Chọn mô hình là quyết định của chủ dự án**: đo chất lượng tiếng Nhật và tiếng Việt trên bộ mẫu rồi mới chọn; có thể dùng mô hình khác nhau cho soạn trước và hỏi đáp. Vì miễn phí, trần chi tiêu phải có trước khi mở tính năng.

## Riêng tư
Nội dung người học gõ vào được gửi tới Anthropic. Ghi rõ trong chính sách quyền riêng tư, không gửi tên hay email trong lời nhắc, có thời hạn xóa hội thoại.
