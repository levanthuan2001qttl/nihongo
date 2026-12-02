/** Dạng câu (問題) của đề JLPT. Mỗi cấp chỉ dùng một phần trong danh sách. */
export const SECTIONS = ["moji_goi", "bunpou", "dokkai", "choukai"] as const;
export type Section = (typeof SECTIONS)[number];

export const QUESTION_TYPES = {
  kanji_reading: { section: "moji_goi", ja: "漢字読み", vi: "Cách đọc chữ Hán" },
  orthography: { section: "moji_goi", ja: "表記", vi: "Cách viết" },
  word_formation: { section: "moji_goi", ja: "語形成", vi: "Cấu tạo từ" },
  context: { section: "moji_goi", ja: "文脈規定", vi: "Từ theo ngữ cảnh" },
  paraphrase: { section: "moji_goi", ja: "言い換え類義", vi: "Câu đồng nghĩa" },
  usage: { section: "moji_goi", ja: "用法", vi: "Cách dùng từ" },
  grammar_form: { section: "bunpou", ja: "文法形式の判断", vi: "Chọn ngữ pháp" },
  sentence_composition: { section: "bunpou", ja: "文の組み立て", vi: "Sắp xếp câu ★" },
  text_grammar: { section: "bunpou", ja: "文章の文法", vi: "Ngữ pháp đoạn văn" },
  reading_short: { section: "dokkai", ja: "内容理解（短文）", vi: "Đọc đoạn ngắn" },
  reading_medium: { section: "dokkai", ja: "内容理解（中文）", vi: "Đọc đoạn vừa" },
  reading_long: { section: "dokkai", ja: "内容理解（長文）", vi: "Đọc đoạn dài" },
  reading_integrated: { section: "dokkai", ja: "統合理解", vi: "Đọc tổng hợp" },
  reading_thematic: { section: "dokkai", ja: "主張理解", vi: "Hiểu quan điểm" },
  info_retrieval: { section: "dokkai", ja: "情報検索", vi: "Tìm thông tin" },
  listening_task: { section: "choukai", ja: "課題理解", vi: "Nghe hiểu việc cần làm" },
  listening_point: { section: "choukai", ja: "ポイント理解", vi: "Nghe hiểu điểm chính" },
  listening_outline: { section: "choukai", ja: "概要理解", vi: "Nghe hiểu khái quát" },
  listening_expression: { section: "choukai", ja: "発話表現", vi: "Chọn lời nói" },
  listening_response: { section: "choukai", ja: "即時応答", vi: "Đáp lại ngay" },
  listening_integrated: { section: "choukai", ja: "統合理解（聴解）", vi: "Nghe tổng hợp" },
} as const satisfies Record<string, { section: Section; ja: string; vi: string }>;

export type QuestionType = keyof typeof QUESTION_TYPES;
export const QUESTION_TYPE_CODES = Object.keys(QUESTION_TYPES) as [
  QuestionType,
  ...QuestionType[],
];
