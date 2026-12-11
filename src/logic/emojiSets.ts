export interface EmojiType {
  id: string; // ổn định, dùng làm key và tên file trong src/assets/emoji
  char: string; // ký tự emoji, dùng khi ảnh tĩnh lỗi (Fallback_Glyph)
  label: string; // tên tiếng Việt cho aria-label
  code: string; // codepoint Noto, chỉ để tra cứu nguồn (xem src/assets/emoji/NOTICE.md)
  still: string; // URL file ảnh tĩnh (cùng origin); "" nếu thiếu file
}

// Ảnh tĩnh Noto Emoji được tách thành file riêng (không nhúng vào bundle JS),
// rồi tải ngầm bằng preloadStillImages() để vẫn dùng được khi offline.
const STILL_URLS = import.meta.glob("../assets/emoji/*.svg", {
  eager: true,
  query: "?no-inline",
  import: "default",
}) as Record<string, string>;

let stillsPreloaded = false;

/** Tải ngầm mọi ảnh tĩnh vào cache trình duyệt. Gọi nhiều lần chỉ tải một lần. */
export function preloadStillImages(): void {
  if (stillsPreloaded) return;
  stillsPreloaded = true;
  for (const url of Object.values(STILL_URLS)) {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
  }
}

function stillFor(id: string): string {
  const key = Object.keys(STILL_URLS).find((path) => path.endsWith(`/${id}.svg`));
  return key ? STILL_URLS[key] : "";
}

const BASE: ReadonlyArray<Omit<EmojiType, "still">> = [
  { id: "apple", char: "🍎", label: "quả táo", code: "1f34e" },
  { id: "star", char: "⭐", label: "ngôi sao", code: "2b50" },
  { id: "turtle", char: "🐢", label: "con rùa", code: "1f422" },
  { id: "balloon", char: "🎈", label: "quả bóng bay", code: "1f388" },
  { id: "chick", char: "🐥", label: "chú gà con", code: "1f425" },
  { id: "flower", char: "🌸", label: "bông hoa", code: "1f338" },
  { id: "car", char: "🚗", label: "chiếc xe", code: "1f697" },
  { id: "orange", char: "🍊", label: "quả cam", code: "1f34a" },
  { id: "cat", char: "🐱", label: "chú mèo", code: "1f431" },
  { id: "penguin", char: "🐧", label: "chú chim cánh cụt", code: "1f427" },
  { id: "dog", char: "🐕", label: "chú chó", code: "1f415" },
  { id: "bear", char: "🐻", label: "chú gấu", code: "1f43b" },
  { id: "cow", char: "🐮", label: "chú bò", code: "1f42e" },
  { id: "watermelon", char: "🍉", label: "quả dưa hấu", code: "1f349" },
  { id: "grapes", char: "🍇", label: "chùm nho", code: "1f347" },
  { id: "lemon", char: "🍋", label: "quả chanh", code: "1f34b" },
  { id: "soccer", char: "⚽", label: "quả bóng đá", code: "26bd" },
  { id: "gift", char: "🎁", label: "hộp quà", code: "1f381" },
  { id: "bus", char: "🚌", label: "xe buýt", code: "1f68c" },
  { id: "airplane", char: "✈️", label: "máy bay", code: "2708_fe0f" },
  { id: "rainbow", char: "🌈", label: "cầu vồng", code: "1f308" },
  { id: "fox", char: "🦊", label: "con cáo", code: "1f98a" },
  { id: "snail", char: "🐌", label: "con ốc sên", code: "1f40c" },
  { id: "pineapple", char: "🍍", label: "quả dứa", code: "1f34d" },
  { id: "carrot", char: "🥕", label: "củ cà rốt", code: "1f955" },
  { id: "mushroom", char: "🍄", label: "cây nấm", code: "1f344" },
  { id: "bicycle", char: "🚲", label: "xe đạp", code: "1f6b2" },
  { id: "owl", char: "🦉", label: "con cú", code: "1f989" },
  { id: "dolphin", char: "🐬", label: "cá heo", code: "1f42c" },
  { id: "drum", char: "🥁", label: "cái trống", code: "1f941" },
];

// 30 loại khác nhau. Learn_Screen và Quiz_Screen đều chọn ngẫu nhiên trong cả 30 loại.
export const EMOJI_TYPES: readonly EmojiType[] = BASE.map((e) => ({
  ...e,
  still: stillFor(e.id),
}));

/** Learn_Screen và Quiz_Screen: chọn ngẫu nhiên, luôn khác loại có id = excludeId (nếu có). */
export function pickQuizEmoji(
  excludeId: string | null,
  rng: () => number = Math.random
): EmojiType {
  const candidates = EMOJI_TYPES.filter((e) => e.id !== excludeId);
  const r = rng();
  const index = Math.min(candidates.length - 1, Math.max(0, Math.floor(r * candidates.length) || 0));
  return candidates[index];
}

/**
 * Chọn `count` loại khác nhau (tối đa số loại hiện có), không có loại id = excludeId
 * nếu còn đủ loại khác.
 */
export function pickDistinctEmojis(
  count: number,
  excludeId: string | null,
  rng: () => number = Math.random
): EmojiType[] {
  const pool = EMOJI_TYPES.filter((e) => e.id !== excludeId);
  const source = pool.length >= count ? pool : [...EMOJI_TYPES];
  const result: EmojiType[] = [];
  while (result.length < count && source.length > 0) {
    const r = rng();
    const index = Math.min(source.length - 1, Math.max(0, Math.floor(r * source.length) || 0));
    result.push(source.splice(index, 1)[0]);
  }
  return result;
}

export function getEmojiById(id: string): EmojiType | undefined {
  return EMOJI_TYPES.find((e) => e.id === id);
}
