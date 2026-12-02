/** Tùy chọn của người học, lưu trên trình duyệt, có đánh phiên bản. */
export interface Settings {
  furigana: boolean;
}

export const SETTINGS_KEY = "nmn.settings";
const VERSION = 1;
export const DEFAULT_SETTINGS: Settings = { furigana: true };

export function parseSettings(raw: string | null): Settings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const data: unknown = JSON.parse(raw);
    if (
      typeof data === "object" &&
      data !== null &&
      "v" in data &&
      data.v === VERSION &&
      "furigana" in data &&
      typeof data.furigana === "boolean"
    ) {
      return { furigana: data.furigana };
    }
  } catch {
    // Dữ liệu hỏng thì dùng mặc định.
  }
  return DEFAULT_SETTINGS;
}

export function serializeSettings(settings: Settings): string {
  return JSON.stringify({ v: VERSION, ...settings });
}
