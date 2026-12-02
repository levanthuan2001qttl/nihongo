"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  parseSettings,
  serializeSettings,
} from "./settings";

const listeners = new Set<() => void>();
// Giữ giá trị trong bộ nhớ khi trình duyệt chặn localStorage.
let fallback: string | null = null;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(SETTINGS_KEY) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeRaw(value: string) {
  fallback = value;
  try {
    window.localStorage.setItem(SETTINGS_KEY, value);
  } catch {
    // Không lưu được thì chỉ áp dụng trong phiên này.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useFurigana(): [boolean, (value: boolean) => void] {
  const furigana = useSyncExternalStore(
    subscribe,
    () => parseSettings(readRaw()).furigana,
    () => DEFAULT_SETTINGS.furigana,
  );
  const setFurigana = (value: boolean) =>
    writeRaw(
      serializeSettings({ ...parseSettings(readRaw()), furigana: value }),
    );
  return [furigana, setFurigana];
}
