# 03. Nguồn dữ liệu

Khảo sát ngày 01/12/2026. "Đã đọc" nghĩa là đã mở trang gốc của nguồn đó. Đây không phải tư vấn pháp lý; trước khi thu phí nên nhờ người am hiểu rà lại.

## 1. Nguồn mở

| Nguồn | Dùng cho | Giấy phép | Kiểm tra |
|---|---|---|---|
| [JMdict](https://www.edrdg.org/edrdg/licence.html) | Từ vựng, cách đọc, từ loại | CC BY-SA 4.0 | Đã đọc |
| [KANJIDIC2](https://www.edrdg.org/edrdg/licence.html) | Âm On/Kun, số nét, bộ | CC BY-SA 4.0 | Đã đọc |
| [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) | Hai nguồn trên ở dạng JSON, phát hành hàng tuần | Theo nguồn gốc | Đã đọc |
| [KanjiVG](https://kanjivg.tagaini.net/) | Thứ tự nét (SVG) | CC BY-SA 3.0 | Đã đọc |
| [Tatoeba](https://tatoeba.org/en/downloads) | Câu ví dụ, một phần có bản Việt | CC BY 2.0 FR, một số CC0 | Đã đọc |
| [OpenJLPT](https://github.com/evanclan/OpenJLPT) | Bộ gộp từ, kanji, ngữ pháp theo cấp (tiếng Anh) | CC BY-SA 4.0 | Đã đọc |
| Danh sách cấp độ của Jonathan Waller | Gán cấp N5–N1 | CC BY theo các dự án dùng lại | **Chưa đọc được trang gốc** |

## 2. Nghĩa vụ phải đưa vào hệ thống

| Nghĩa vụ | Nguồn | Cách làm |
|---|---|---|
| Ghi công trên màn hình hiển thị từ | JMdict, KANJIDIC2 | Chân trang từ điển lấy `content_source.attribution` |
| Có quy trình cập nhật định kỳ | JMdict, KANJIDIC2 (trang từ điển web: ít nhất hàng tháng) | `refresh_every_days = 30`, tác vụ nhập hàng tháng |
| Âm thanh để trống giấy phép thì không dùng lại | Tatoeba | Bộ nhập bỏ qua |
| Chia sẻ tương tự (ShareAlike) | CC BY-SA | Dữ liệu dẫn xuất từ các nguồn này khi phân phối phải giữ cùng giấy phép; nội dung tự soạn để bản ghi riêng |
| Gỡ được dữ liệu của một nguồn | Tất cả | Mọi bản ghi có `source_id` |

Trang **Nguồn dữ liệu** liệt kê toàn bộ ghi công là hạng mục bắt buộc trước khi công bố.

## 3. Khoảng trống cần tự làm

### Nghĩa tiếng Việt
JMdict không có tiếng Việt (bản JSON chỉ có Anh, Đức, Nga, Hungary, Hà Lan, Tây Ban Nha, Pháp, Thụy Điển, Slovenia). Chưa tìm thấy từ điển Nhật–Việt mở có giấy phép rõ ràng; các tệp của [Open Vietnamese Dictionary Project](https://sourceforge.net/projects/ovdp/files/Stardict/Japanese/) chưa rõ giấy phép.

**Phương án:** AI dịch nháp từ nghĩa tiếng Anh, người duyệt. Bản ghi mang `origin = 'ai'`, `review_status = 'unreviewed'` và chỉ hiện sau khi duyệt. N5 khoảng 700 từ nên duyệt tay được.

### Âm Hán Việt

| Nguồn | Giấy phép | Vấn đề |
|---|---|---|
| Hán Việt tự điển của Thiều Chửu qua [catusf/tudien](https://github.com/catusf/tudien) | CC0 theo [OpenCidian](https://github.com/OpenCidian/opencidian-data) | Chưa xác minh tại gốc |
| [ph0ngp/hanviet-pinyin-wordlist](https://github.com/ph0ngp/hanviet-pinyin-wordlist) | MIT | Tổng hợp từ nhiều từ điển, có cuốn có thể còn bản quyền; chỉ gồm chữ phồn thể |
| Unihan `kVietnamese` | Unicode License | Thường là âm Nôm, không phải Hán Việt |

**Phương án:** Thiều Chửu làm nguồn chính, đối chiếu chữ Nhật giản thể (新字体) với chữ phồn thể, người duyệt cả bộ (khoảng 100 chữ ở N5).

### Câu hỏi, bài đọc, bài nghe, giải thích ngữ pháp
Tự soạn. **Không chép đề JLPT đã phát hành hoặc giáo trình.** Không dùng tên hoặc giao diện khiến người học nghĩ đây là trang của đơn vị tổ chức thi.

### Âm thanh
- Phần nghe: thu giọng người, giữ văn bản đồng ý của người thu.
- Phát âm từ đơn: có thể dùng [VOICEVOX](https://voicevox.hiroshiba.jp/term/) (cho phép thương mại, phải ghi công, mỗi giọng có điều khoản riêng cần đọc).

## 4. Lưu ý về cấp độ
JLPT không công bố danh sách từ và kanji chính thức từ năm 2010. Cấp độ trong hệ thống là ước đoán; giao diện nên ghi "tham khảo". Cột `level_source_id` lưu nguồn của việc gán cấp, tách khỏi nguồn của từ.

Quy tắc thời gian thi và điểm đỗ trong [shared/jlpt/levels.ts](../shared/jlpt/levels.ts) chưa đối chiếu được với jlpt.jp.

## 5. Đường đi của dữ liệu

```mermaid
flowchart LR
  A[Tải bản phát hành] --> B[Tạo import_run]
  B --> C{Kiểm tra định dạng}
  C -- lỗi --> X[Ghi lỗi, dừng, giữ dữ liệu cũ]
  C -- đạt --> D[Ghi theo source_id + external_id trong một giao dịch]
  D --> E[Mục mới: draft]
  D --> F[Mục nguồn đã bỏ: đánh dấu, không xóa]
  E --> G[Dịch nháp và gắn cấp]
  G --> H[Người duyệt]
  H --> I[Xuất bản]
```

Quy tắc: chạy lại cho cùng kết quả; không ghi đè trường do người sửa; mỗi nguồn một lần chạy tại một thời điểm.

**Trạng thái:** bộ nhập cho nguồn ngoài chưa viết. Đã có bảng `content_source`, `import_run` và script nạp nội dung tự soạn ([db/seed/](../db/seed/)).

## 6. Khối lượng N5 để lập kế hoạch
Theo số liệu của OpenJLPT: khoảng 674 từ, 84 kanji, 81 điểm ngữ pháp.
