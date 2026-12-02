# Phân tích UI TOEIC Master và bản thiết kế web luyện thi JLPT

> Dùng tài liệu này cho phần **giao diện**. Công nghệ, route, cấu trúc mã, dữ liệu và lộ trình ở mục 9.4–9.9 đã được thay bằng [bộ tài liệu kiến trúc](../README.md).

Khảo sát ngày 01/12/2026, với vai khách chưa đăng nhập và tài khoản khách, trên màn hình 1440×900 và 390×844.

**Chưa xem được:** màn hình sau đăng nhập Google, tính năng Pro, nhóm streak, lớp học, chat AI, màn kết quả sau khi nộp đề, chế độ tối (chỉ thấy trong CSS). Không có mã nguồn, nên phần kiến trúc bên trong là suy ra từ HTML, CSS, header và hành vi trình duyệt.

Chỉ nên học **cấu trúc và cách xử lý**. Không sao chép mã, nội dung, ảnh, linh vật hay thương hiệu. Ảnh trong `screenshots/` dùng để tham khảo riêng.

---

## 1. Công nghệ

| Hạng mục | Quan sát được | Cơ sở |
|---|---|---|
| Framework | Next.js App Router, build bằng Turbopack | đường dẫn `/_next/`, header `rsc` |
| Hosting | Vercel | header `Server` |
| CSS | CSS Modules + biến CSS | class kiểu `landing-module__…__navbar` |
| Font | Plus Jakarta Sans, tự host | file woff2 preload |
| Đăng nhập | Google, thêm tài khoản khách (có vẻ dùng NextAuth) | khóa `nextauth.message` |
| PWA | Có manifest và service worker | `manifest.json` |
| Lưu tiến độ | `localStorage`, tiền tố chủ yếu `toeic_` | xem mục 7 |

## 2. Cách xử lý page

### 2.1 Ba kiểu truy cập

| Kiểu | Ví dụ | Xử lý |
|---|---|---|
| Công khai, dựng sẵn (SSG) | `/`, `/bai-hoc`, `/bai-hoc/[slug]`, `/ngu-phap`, `/vocabulary`, `/tips`, `/pro`, `/tu-hom-nay` | Header `x-nextjs-prerender: 1`, cache CDN. Có canonical để SEO |
| Công khai, render theo request | `/try` | Không prerender |
| Cần phiên | `/study`, `/practice`, `/part1…7`, `/exam`, `/stats` | Server trả 307 về `/login?callbackUrl=…` |

### 2.2 Luồng người dùng

```
Landing ──► Thử 5 câu (/try, không cần tài khoản)
   │
   ├──► Trang học công khai (SEO) ──► banner "Bạn đang học thử" + nút Đăng nhập
   │
   └──► /login ──► Google ───────────────┐
              └──► "Vào học với tư cách khách" ──► /diagnostic ──► /  (Hôm nay)
```

Điểm đáng học:
- Người mới được dùng thử giá trị thật trước khi bị hỏi đăng nhập.
- Cùng một URL `/` hiển thị landing cho người lạ và dashboard "Hôm nay" cho người có phiên. Với phiên khách, `/` có lúc chuyển sang bài đo nhanh 5 câu.
- Người chưa có phiên thấy mục bị khóa (biểu tượng ổ khóa) trên menu, không bị ẩn.

### 2.3 Sơ đồ route

```
Hôm nay      /
Học          /study (flashcard) · /vocabulary (thư viện) · /bai-hoc · /ngu-phap
             /ngu-phap/checkpoint · /tips · /tips/tom-tat (in PDF) · /notebook
Luyện tập    /practice · /part1 … /part7 · /noi · /viet · /masterclass · /arena
             /dictation/noi-am · /part7/doan-kep
Đề thi       /practice?part=mock · /tests · /exam?test=<id> · /mini-test
Tiến độ      /stats · /study-plan · /leaderboard
Tài khoản    /profile · /pro
Cộng đồng    /streak-nhom · /theo-doi · /bang-vang
Công khai    /try · /von-tu · /tu-hom-nay · /cau-noi · /privacy · /terms
Onboarding   /diagnostic
```

## 3. Các khuôn bố cục

Hàng chục trang chỉ dùng khoảng 8 khuôn. Đây là phần quan trọng nhất để tái sử dụng.

### K1. Landing — [ảnh](screenshots/01-landing.png), [mobile](screenshots/02-landing-mobile.png)
Navbar dính → hero 2 cột (lời hứa + **máy tính lộ trình** kéo thanh trượt) → dải số liệu → tab giới thiệu tính năng → 3 bước → số lượng học liệu → 6 công cụ thử ngay → bảng giá → FAQ dạng accordion → CTA cuối → footer.

### K2. Đăng nhập chia đôi — [ảnh](screenshots/03-dang-nhap.png)
Trái: giá trị + ví dụ lộ trình hôm nay. Phải: nút Google, nút khách, giải thích "đăng nhập để làm gì".

### K3. Một nhiệm vụ — [ảnh](screenshots/04-thu-5-cau-giai-thich.png)
Navbar tối giản, một thẻ ở giữa. Dùng cho `/try`, `/tu-hom-nay`.

### K4. Trang danh mục (hub) — [ảnh](screenshots/05-hub-bai-hoc.png), [mobile](screenshots/06-hub-bai-hoc-mobile.png)
```
┌──────────┬────────────────────────────────────────────┐
│ Sidebar  │ Banner trạng thái tài khoản                │
│ 260px    │ [Tab khu vực: Từ vựng|Bài học|Ngữ pháp|…]  │
│          │ H1 + mô tả                                 │
│          │ [chip lọc]  [ô tìm]     ┌────────────────┐ │
│          │ Nhóm P1  0/3            │ Rail tiến độ   │ │
│          │   ▸ bài 1               │ (sticky)       │ │
│          │   ▸ bài 2               │ "Học tiếp" CTA │ │
│          │ Nhóm P2 …               └────────────────┘ │
└──────────┴────────────────────────────────────────────┘
```
Trên mobile, rail tiến độ chuyển **lên trên** danh sách; chip và tab cuộn ngang.
Biến thể: [thư viện từ vựng](screenshots/10-thu-vien-tu-vung.png) (lưới thẻ 3 cột), [mẹo thi](screenshots/09-meo-thi.png) (2 tầng chip lọc + ô tìm không dấu).

### K5. Chi tiết bài học — [bài theo Part](screenshots/07-chi-tiet-bai-hoc.png), [ngữ pháp](screenshots/08-bai-ngu-phap.png)
- Thanh bước kèm tiến độ: Chiến lược → Bẫy → Thực hành.
- Cột trái dính: mục tiêu bài + mục lục.
- Nội dung: chuyển "Từng bước" / "Đọc liền mạch".
- Cặp thẻ xanh "nên làm" và đỏ "bẫy".
- Phải trả lời câu kiểm tra mới tính là đã nắm.

### K6. Trình luyện câu (focus mode) — dùng lại nhiều nhất
```
┌ ← Thoát   Part 7  147–148 · ⏱ 0:03/2p      [Chế độ][Học cùng bạn][Hiện menu] ┐
├──────────────── thanh tiến độ ────────────────────────────────────────────────┤
│  Ngữ liệu (ảnh/audio/bài đọc)       │  Câu hỏi + đáp án                       │
│                                     │  [ Nộp đoạn này (0/2) ]                 │
├─────────────────────────────────────┴─────────────────────────────────────────┤
│  ‹ [147][148] | [149][150] | …  ›      dải điều hướng câu                      │
└───────────────────────────────────────────────────────────────────────────────┘
```
- Sidebar ẩn hoàn toàn.
- [Nghe + ảnh](screenshots/14-player-nghe-anh.png): tốc độ 0.75–1.5×, ±5 giây, lặp A-B; tab Làm bài / Chép chính tả / Lời thoại.
- [Câu đơn](screenshots/15-player-cau-don.png): hỏi "chỗ trống cần loại từ gì?" trước khi chọn, có nút gợi ý.
- [Đọc hiểu](screenshots/16-player-doc-hieu.png): A−/A+, nền "giấy ấm", tô vàng, nút "Bằng chứng".
- [Đọc hiểu mobile](screenshots/17-player-doc-hieu-mobile.png): **chia trên/dưới, kéo được thanh ngăn**.
- Trước khi bắt đầu có màn chọn chế độ: "Học kỹ" hoặc "Tốc độ 20 giây".

### K7. Phòng thi — [ảnh](screenshots/19-phong-thi.png)
- Hộp thoại hướng dẫn trước khi tính giờ.
- Thanh trên: Thoát, tên đề, đồng hồ + Tạm dừng, toàn màn hình, số câu đã làm, Phiếu trả lời, **Nộp bài** màu đỏ.
- Trái: câu hỏi, cờ "xem lại", nút "Loại" để gạch phương án.
- Phải: lưới số câu, lọc Tất cả / Nghe / Đọc, chú thích đã làm, chưa làm, cờ.
- Đề đang tải được cache ở máy (khóa `toeic_exam_questions_cache_*`).

### K8. Dashboard
| Trang | Khối chính |
|---|---|
| [Hôm nay](screenshots/25-hom-nay-mobile.png) | 3 bước, khoảng 40 phút; chỉ bước hiện tại có nút lớn |
| [Từ vựng hôm nay](screenshots/11-tu-vung-hom-nay.png) | CTA "Bắt đầu học", thẻ cần ôn/từ mới, vòng mục tiêu |
| [Luyện tập](screenshots/13-luyen-tap.png) | 1 gợi ý + bản đồ kỹ năng 2 cột Nghe/Đọc, 4 trạng thái màu |
| [Danh sách đề](screenshots/18-danh-sach-de.png) | Banner, chế độ thi nhanh, kết quả gần đây, lọc đề |
| [Tiến độ](screenshots/20-tien-do.png) | Điểm dự đoán, streak, lịch nhiệt, tiến độ từ vựng |
| [Lộ trình](screenshots/21-lo-trinh.png) | Ngày x/30, danh sách việc hôm nay có ô đánh dấu |
| [Tài khoản](screenshots/22-tai-khoan.png) | Hồ sơ + tab Mục tiêu / Thành tích / Cài đặt / Dữ liệu |

## 4. Điều hướng

| Cấp | Desktop | Mobile |
|---|---|---|
| Chính | Sidebar trái 260px, thu gọn được | Thanh tab đáy |
| 6 mục | Hôm nay · Học · Luyện tập · Đề thi · Tiến độ · Tài khoản | giữ cả 6 |
| Cấp 2 | Dải tab đầu trang (Học: 5 tab; Luyện tập: Gợi ý/Nghe/Nói/Đọc/Viết; Tiến độ: 3 tab) | cuộn ngang + nút tìm |
| Tìm nhanh | [Ctrl/⌘ K](screenshots/24-tim-nhanh.png): chuyên đề, đề, từ, công cụ | nút kính lúp |
| Khi làm bài | Ẩn hết, có "Thoát" và "Hiện menu" | như desktop |

## 5. Mẫu tương tác

1. **Trả lời → phản hồi ngay:** đáp án đúng viền xanh, các đáp án khác mờ đi, rồi đến Dịch nghĩa → Phân tích → Mẹo → nút "Câu tiếp theo".
2. **Flashcard:** [xem thẻ](screenshots/12-flashcard.png) (từ, loại, phiên âm, nghĩa, ví dụ, họ từ) → bấm Space → trắc nghiệm chọn nghĩa. Có "Đã biết từ này".
3. **Phím tắt:** A–D hoặc 1–4 chọn; Space phát/dừng; J/L tua; R nghe lại; ←→ chuyển câu; F gắn cờ; H hỏi AI.
4. **Trạng thái trống có lối đi tiếp:** [Sổ tay](screenshots/23-so-tay-trong.png) giải thích dữ liệu sẽ đến từ đâu và có nút hành động.
5. **Tự gom câu sai** vào Sổ tay để ôn theo lịch.
6. **Giữ chân:** streak, khiên bảo vệ chuỗi, XP 7 ngày, bảng xếp hạng tuần, linh vật nói chuyện.
7. **Bán Pro đúng ngữ cảnh:** hộp nhỏ trong rail hoặc cuối trang tiến độ, không chặn việc học.
8. **Bản in:** trang học liệu có CSS `print` khổ A4.

## 6. Hệ thống thiết kế

### 6.1 Token đọc từ CSS

| Token | Sáng | Tối |
|---|---|---|
| primary | `#0f766e` | `#71d8c5` |
| background | `#f4f7f6` | `#101b1b` |
| surface | `#ffffff` | `#182726` |
| chữ chính | `#172b2a` | `#edf5f2` |
| viền | `#dce6e1` | `#2e443e` |
| success / warning / danger | `#10b981` / `#f59e0b` / `#ef4444` | `#34d399` / `#fbbf24` / `#f87171` |

- Bo góc: 8 / 12 / 16 / 24 / 32px.
- Bề rộng: sidebar 260, nội dung 1040, cột đọc 760.
- Chữ: caption 13px, thân 15px, tiêu đề trang `clamp(28px … 38px)`; line-height thân 1.65.
- 5 màu mức thuộc từ (`--box-1…5`): đỏ → cam → vàng → xanh lá nhạt → xanh lá.
- Theme đặt bằng thuộc tính trên `<html>`: `data-theme`, `data-reading-paper`, `data-focus-mode`, `data-study-bg` (nền trang trí).

### 6.2 Responsive và trợ năng
- Mốc thấy nhiều nhất: 640/600px; 859–860px.
- Có `prefers-reduced-motion`, `(hover: hover)`, `(pointer: coarse)`, `safe-area-inset-bottom`.

## 7. Trạng thái và dữ liệu

| Nhóm | Khóa `localStorage` tiêu biểu |
|---|---|
| Phiên làm bài dở | `toeic_p1sess_<đề>`, `toeic_p5sess_…`, `toeic_p7sess_…` |
| Lịch sử | `toeic_exam_history`, `toeic_part5_attempt_history`, `toeic_skill_stats` |
| Ôn tập | `leitner_progress`, `mistake_notebook`, `user_vocabulary` |
| Bài học | `toeic_part_lessons_done`, `toeic_grammar_lessons`, `toeic_tips_progress_v2` |
| Mục tiêu | `toeic_target_score`, `toeic_adaptive_study_plan`, `toeic_daily_minutes` |
| Định danh, đo lường | `toeic_anon_id`, `toeic_evt_day_pv_*` |

API thấy được khi duyệt: `/api/auth/session`, `/api/plan`, `/api/grammar/checkpoint`, `/api/hall-of-fame`, `/api/prediction-accuracy`, `/api/referral/capture`.

Trang lộ trình ghi dùng thuật toán FSRS, trong khi có khóa tên `leitner_progress`.

## 8. Lỗi nên tránh

| Quan sát | Cách làm cho web của bạn |
|---|---|
| Số đề lệch: landing ghi 38, trang Đề thi ghi 37 | Tính số liệu từ một nguồn dữ liệu |
| Trang Tiến độ ghi cả "2106 chưa học" và "kho 2130 từ" khi chưa học từ nào | Như trên |
| `/study` và `/vocabulary` cùng nằm dưới "Từ vựng" | Một mục, một URL, có tab con |
| Thanh đáy 6 mục | Tối đa 5, đưa Tài khoản lên góc trên |
| Nhiều lớp tab, chip, banner trước nội dung | Mỗi màn một việc chính |
| Đề gắn nhãn ETS; nơi ghi Pro có 8 đề ETS 2022, nơi ghi bộ đề thật 2020–2026 | Chỉ dùng đề tự soạn hoặc có giấy phép |
| Khóa `localStorage` đặt tên không đều | Một lớp lưu trữ có schema và phiên bản |

---

## 9. Thiết kế bản JLPT

### 9.1 Dữ kiện kỳ thi

Trang jlpt.jp không truy cập được khi khảo sát. Số liệu thời gian và điểm đỗ lấy từ kết quả tìm kiếm tóm tắt lại; **cần đối chiếu [trang chính thức](https://www.jlpt.jp/e/guideline/testsections.html) trước khi đưa vào sản phẩm.**

| Cấp | Phần thi (phút) | Đỗ (/180) |
|---|---|---|
| N5 | Từ vựng 20 · Ngữ pháp–Đọc 40 · Nghe 30 | 80 |
| N4 | Từ vựng 25 · Ngữ pháp–Đọc 55 · Nghe 35 | 90 |
| N3 | Từ vựng 30 · Ngữ pháp–Đọc 70 · Nghe 40 | 95 |
| N2 | Kiến thức–Đọc 105 · Nghe 50 | 90 |
| N1 | Kiến thức–Đọc 110 · Nghe 55 | 100 |

- Điểm liệt: 19/60 mỗi phần; N4–N5 phần gộp Kiến thức + Đọc là 38/120.
- Đỗ khi đạt **cả** điểm tổng và mọi điểm phần.
- Kỳ gần nhất: 06/12/2026. Năm 2027 dự đoán 04/07 và 05/12, chưa thấy công bố chính thức.

Dạng câu (theo hiểu biết chung, chưa đối chiếu nguồn chính thức; mỗi cấp chỉ có một phần):

| Phần | Dạng | UI cần có |
|---|---|---|
| 文字・語彙 | 漢字読み, 表記, 語形成, 文脈規定, 言い換え類義, 用法 | gạch chân từ; đáp án dài cho 用法 |
| 文法 | 文法形式の判断 | câu đơn |
| 文法 | 文の組み立て (★) | **component 4 ô trống có dấu ★** |
| 文法 | 文章の文法 | đoạn văn có nhiều ô đánh số |
| 読解 | 内容理解, 統合理解, 主張理解 | khuôn đọc hiểu chia đôi, 2 văn bản |
| 読解 | 情報検索 | bảng hoặc tờ rơi phóng to được |
| 聴解 | 課題理解, ポイント理解, 概要理解 | audio, đáp án chữ hoặc tranh |
| 聴解 | 発話表現, 即時応答 | chỉ hiện nút 1–2–3 |
| 聴解 | 統合理解 | 1 audio, nhiều câu |

### 9.2 Chuyển đổi từ TOEIC sang JLPT

| TOEIC Master | Bản JLPT |
|---|---|
| Mục tiêu điểm 450–900 | Chọn cấp N5–N1; **bộ chuyển cấp** ở đầu sidebar |
| 7 Part | 4 nhóm: Chữ–Từ vựng, Ngữ pháp, Đọc, Nghe |
| Bản đồ kỹ năng 2 cột | Lưới theo dạng câu của cấp đang chọn |
| Đáp án A–D | Đáp án **1–4** (nghe có dạng 1–3), phím số |
| Điểm ước lượng 990 | 2 hoặc 3 thanh điểm có vạch điểm liệt, kết luận Đỗ/Trượt **ước tính** |
| Thi một mạch 120 phút | Các phần tính giờ riêng, có nghỉ, không quay lại phần trước |
| Audio tua tùy ý | Chế độ thi: nghe **một lần**; chế độ luyện: tua, lặp, chậm |
| Phiên âm IPA | Furigana, romaji tùy chọn cho N5, cao độ |
| Không có | Trang **Kanji**: âm On/Kun, **âm Hán Việt**, bộ thủ, thứ tự nét, tập viết |
| Nói và Viết AI | Bỏ ở giai đoạn đầu vì JLPT không thi |

Âm Hán Việt và so sánh bẫy phát âm là lợi thế riêng cho người Việt.

### 9.3 Yêu cầu riêng cho tiếng Nhật
- Gắn `lang="ja"` cho mọi chuỗi tiếng Nhật, nếu không chữ Hán có thể hiện theo nét tiếng Trung.
- Font: Noto Sans JP cho tiếng Nhật, một font hỗ trợ tốt tiếng Việt cho giao diện.
- Furigana dùng `<ruby><rt>`. Lưu dạng `{漢字|かんじ}`, bật/tắt toàn cục. Trong phòng thi giữ đúng như đề.
- Cỡ chữ Nhật 18–20px, line-height 1.9–2.0 để furigana không đè dòng.
- Xuống dòng: thử `line-break: strict` và `word-break: auto-phrase` (kiểm tra trình duyệt hỗ trợ).
- Tìm kiếm chấp nhận kanji, kana, romaji, tiếng Việt không dấu, Hán Việt.

### 9.4 Route đề xuất

```
Công khai (SSG, SEO)
  /                         landing + công cụ "còn bao nhiêu ngày, cần học gì"
  /thu                      5 câu không cần đăng nhập
  /tu-vung/[cap]            /kanji/[cap]      /kanji/chu/[ky-tu]
  /ngu-phap/[cap]/[slug]    /meo-thi          /privacy  /terms
Ứng dụng (cần phiên, có tài khoản khách)
  /hom-nay                  /on-the                 (flashcard)
  /luyen-tap                /luyen-tap/[dang]       (trình luyện câu)
  /de-thi                   /thi/[deId]             /thi/[deId]/ket-qua
  /so-tay                   /tien-do                /tai-khoan
  /chan-doan
```
Menu 5 mục: **Hôm nay · Học · Luyện tập · Đề thi · Tiến độ**.

### 9.5 Công nghệ đề xuất

| Lớp | Chọn |
|---|---|
| Web | Next.js (App Router) + TypeScript |
| Giao diện | Tailwind CSS, token bằng biến CSS; icon Lucide |
| Đăng nhập | Auth.js: Google + khách |
| Dữ liệu | PostgreSQL + Drizzle |
| Ôn tập | thư viện `ts-fsrs` |
| Nội dung bài học | MDX/JSON trong repo |
| Ảnh, audio | Object storage + CDN (ví dụ Cloudflare R2) |
| Lưu tạm | IndexedDB cho phiên làm bài, đồng bộ khi đăng nhập |

### 9.6 Cấu trúc thư mục

```
app/
  (marketing)/page.tsx            K1
  (auth)/dang-nhap/               K2
  (single)/thu/                   K3
  (shell)/layout.tsx              sidebar + tab đáy
     hom-nay/  luyen-tap/  de-thi/  tien-do/     K8
     tu-vung/  kanji/  ngu-phap/                 K4, K5
  (focus)/layout.tsx              không menu
     luyen-tap/[dang]/            K6
     thi/[deId]/                  K7
components/
  ui/        Button, Card, Chip, Tabs, ProgressRing, Dialog, EmptyState
  shell/     Sidebar, BottomNav, AreaTabs, CommandPalette
  quiz/      QuestionCard, ChoiceList, Explanation, QuestionNav, Timer,
             AnswerSheet, AudioPlayer, SplitPane, StarOrderQuestion
  jp/        Ruby, FuriganaToggle, KanjiStroke, SpeakButton
lib/         srs, scoring, storage, auth
content/     n5/ n4/ …
```

`QuestionCard` nhận `type` (dạng câu) và `mode` (`learn` | `speed` | `exam`). Một bộ component phục vụ cả K3, K6 và K7.

### 9.7 Dữ liệu cốt lõi

```
user(id, is_guest, level, exam_date, daily_minutes)
vocab(id, level, word, kana, han_viet, meaning_vi, example, audio)
kanji(char, level, on, kun, han_viet, meaning_vi, strokes)
grammar(id, level, pattern, meaning_vi, body)
passage(id, text, media)            audio(id, url, transcript)
question(id, level, section, type, stem, choices[], answer,
         explanation_vi, passage_id?, audio_id?)
test(id, level)   test_section(test_id, order, minutes, question_ids[])
attempt(id, user_id, test_id?, mode, started_at, section_scores)
attempt_answer(attempt_id, question_id, choice, correct, ms, flagged)
srs_card(user_id, item_type, item_id, fsrs_state, due)
```

### 9.8 Token màu gợi ý (khác thương hiệu gốc)

```css
:root {
  --primary:#3949ab; --primary-light:#e8eaf6;
  --background:#f7f7fb; --surface:#fff; --foreground:#1c1d2b;
  --border:#e1e2ec; --success:#0f9d6e; --warning:#d97706; --danger:#d64545;
  --radius-sm:8px; --radius-md:12px; --radius-xl:24px;
  --sidebar-width:248px; --content-width:1040px; --reading-width:720px;
}
```

### 9.9 Lộ trình xây dựng (chỉ N5 trước)

| Giai đoạn | Làm gì | Xong khi |
|---|---|---|
| 1 | Token, 2 layout (shell, focus), UI cơ bản, Ruby | Xem được trên desktop và mobile |
| 2 | Trình luyện câu cho 漢字読み, 文脈規定, 文法形式; giải thích; lưu cục bộ | `/thu` chạy trọn vẹn |
| 3 | Từ vựng, kanji, flashcard FSRS, sổ câu sai | Ôn được hằng ngày |
| 4 | Nghe, đọc hiểu, ★, phòng thi, chấm điểm theo phần | Làm trọn 1 đề N5 |
| 5 | Đăng nhập, đồng bộ, trang Hôm nay, streak, SEO, PWA | Mở cho người dùng thử |
| 6 | Thêm N4, N3; trả phí; AI giải thích | Theo nhu cầu thật |

### 9.10 Nội dung và bản quyền
Đây thường là phần tốn công nhất.
- Không chép đề thi JLPT đã phát hành hoặc giáo trình. Tự soạn hoặc mua quyền.
- JLPT không công bố danh sách từ vựng, kanji chính thức theo cấp; các danh sách trên mạng là ước đoán.
- Nguồn mở có thể dùng: JMdict và KANJIDIC2 (EDRDG), KanjiVG (thứ tự nét). Đọc kỹ giấy phép Creative Commons, ghi công đúng yêu cầu; nghĩa tiếng Việt cần tự biên soạn.
- Âm thanh phần nghe nên thu giọng người; giọng máy chỉ hợp cho phát âm từ đơn.
- Không dùng tên hoặc giao diện khiến người học nghĩ đây là trang của đơn vị tổ chức JLPT.
