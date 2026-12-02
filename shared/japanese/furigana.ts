/**
 * Cú pháp đánh dấu trong nội dung tiếng Nhật:
 *   {漢字|かんじ}   chữ có furigana
 *   __ことば__      phần gạch chân (từ đang được hỏi)
 *   （　　）        chỗ trống
 */
export type Segment =
  | { kind: "text"; text: string }
  | { kind: "ruby"; base: string; reading: string }
  | { kind: "target"; children: Segment[] }
  | { kind: "blank" };

const TOKEN = /__(.+?)__|\{([^{}|]+)\|([^{}|]+)\}|（[ 　]*）/g;

export function parseMarkup(source: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;

  for (const match of source.matchAll(TOKEN)) {
    const [raw, target, base, reading] = match;
    if (match.index > last) {
      segments.push({ kind: "text", text: source.slice(last, match.index) });
    }
    if (target !== undefined) {
      segments.push({ kind: "target", children: parseMarkup(target) });
    } else if (base !== undefined) {
      segments.push({ kind: "ruby", base, reading });
    } else {
      segments.push({ kind: "blank" });
    }
    last = match.index + raw.length;
  }

  if (last < source.length) {
    segments.push({ kind: "text", text: source.slice(last) });
  }
  return segments;
}

/** Chữ hiển thị trên dòng chính, không kèm furigana. */
export function baseText(segments: Segment[]): string {
  return segments
    .map((segment) => {
      switch (segment.kind) {
        case "text":
          return segment.text;
        case "ruby":
          return segment.base;
        case "target":
          return baseText(segment.children);
        case "blank":
          return "（　　）";
      }
    })
    .join("");
}

const JAPANESE_RUN =
  /([　-ヿ㐀-䶿一-鿿＀-￯]+)/;

/**
 * Tách câu tiếng Việt có chèn tiếng Nhật, để gắn lang="ja" đúng chỗ.
 * Thiếu thuộc tính này, trình duyệt có thể vẽ chữ Hán theo nét tiếng Trung.
 */
export function splitJapanese(text: string): { text: string; ja: boolean }[] {
  return text
    .split(JAPANESE_RUN)
    .map((part, index) => ({ text: part, ja: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}
