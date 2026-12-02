import { describe, expect, it } from "vitest";
import { baseText, parseMarkup, splitJapanese } from "@/shared/japanese/furigana";

describe("parseMarkup", () => {
  it("tách furigana, chỗ trống và chữ thường", () => {
    expect(parseMarkup("バス（　　）{学校|がっこう}へ")).toEqual([
      { kind: "text", text: "バス" },
      { kind: "blank" },
      { kind: "ruby", base: "学校", reading: "がっこう" },
      { kind: "text", text: "へ" },
    ]);
  });

  it("cho phép furigana nằm trong phần gạch chân", () => {
    expect(parseMarkup("__{行|い}きます__。")).toEqual([
      {
        kind: "target",
        children: [
          { kind: "ruby", base: "行", reading: "い" },
          { kind: "text", text: "きます" },
        ],
      },
      { kind: "text", text: "。" },
    ]);
  });

  it("giữ nguyên cú pháp viết thiếu", () => {
    expect(parseMarkup("{学校}")).toEqual([
      { kind: "text", text: "{学校}" },
    ]);
  });

  it("bỏ furigana khi lấy chữ chính", () => {
    expect(baseText(parseMarkup("{毎朝|まいあさ}、__よみます__"))).toBe(
      "毎朝、よみます",
    );
  });
});

describe("splitJapanese", () => {
  it("đánh dấu đoạn tiếng Nhật trong câu tiếng Việt", () => {
    expect(splitJapanese("天気 là thời tiết")).toEqual([
      { text: "天気", ja: true },
      { text: " là thời tiết", ja: false },
    ]);
  });

  it("không coi chữ tiếng Việt có dấu là tiếng Nhật", () => {
    expect(splitJapanese("Đọc, viết, nghĩa")).toEqual([
      { text: "Đọc, viết, nghĩa", ja: false },
    ]);
  });
});
