// Tải muộn Lottie_Player (lottie-web, bản lottie_light chỉ vẽ SVG) và các file Emoji_Animation.
// Mọi file nằm trong bundle của App (cùng origin); không gọi máy chủ bên ngoài.
// Không bao giờ throw: lỗi chỉ làm hoạt hình không phát, App giữ ảnh tĩnh.

import type { AnimationItem, LottiePlayer } from "lottie-web";

type JsonLoader = () => Promise<unknown>;

// Không eager: mỗi file JSON thành một chunk riêng, chỉ tải khi gọi.
const JSON_LOADERS = import.meta.glob("../assets/emoji/*.json", {
  import: "default",
}) as Record<string, JsonLoader>;

/** Tối đa số hoạt hình phát cùng lúc (Requirement 3.8). */
export const MAX_ACTIVE_ANIMATIONS = 10;

let player: LottiePlayer | null = null;
let playerPromise: Promise<LottiePlayer | null> | null = null;
let playerRetried = false;

const data = new Map<string, object>();
const pending = new Map<string, Promise<void>>();
const failed = new Set<string>();
const retried = new Set<string>();

let active = 0;

function loaderFor(id: string): JsonLoader | null {
  const key = Object.keys(JSON_LOADERS).find((path) => path.endsWith(`/${id}.json`));
  return key ? JSON_LOADERS[key] : null;
}

function idFromPath(path: string): string {
  const name = path.slice(path.lastIndexOf("/") + 1);
  return name.replace(/\.json$/, "");
}

function loadPlayer(): Promise<LottiePlayer | null> {
  if (player) return Promise.resolve(player);
  if (!playerPromise) {
    playerPromise = import("lottie-web/build/player/lottie_light")
      .then((mod) => {
        player = mod.default;
        return player;
      })
      .catch(() => {
        // Cho phép thử lại một lần ở lần gọi sau.
        playerPromise = null;
        return null;
      });
  }
  return playerPromise;
}

function loadData(id: string): Promise<void> {
  if (data.has(id)) return Promise.resolve();
  const existing = pending.get(id);
  if (existing) return existing;
  const loader = loaderFor(id);
  if (!loader) {
    failed.add(id);
    return Promise.resolve();
  }
  const p = loader()
    .then((json) => {
      if (json && typeof json === "object") {
        data.set(id, json as object);
        failed.delete(id);
      } else {
        failed.add(id);
      }
    })
    .catch(() => {
      failed.add(id);
    })
    .finally(() => {
      pending.delete(id);
    });
  pending.set(id, p);
  return p;
}

/** Tải player và mọi Emoji_Animation. Gọi nhiều lần an toàn. */
export function preloadAnimations(): Promise<void> {
  const ids = Object.keys(JSON_LOADERS).map(idFromPath);
  return Promise.all([loadPlayer(), ...ids.map(loadData)]).then(() => undefined);
}

/** true khi player và dữ liệu của `id` đã sẵn sàng. */
export function isAnimationReady(id: string): boolean {
  return player !== null && data.has(id);
}

/**
 * Gọi khi một sự kiện cần hoạt hình nhưng chưa sẵn sàng.
 * Thử tải lại tối đa một lần cho player và cho mỗi loại đã lỗi (Requirement 5.5).
 */
export function requestAnimation(id: string): void {
  if (!player && !playerPromise && !playerRetried) {
    playerRetried = true;
    void loadPlayer();
  }
  if (failed.has(id) && !retried.has(id)) {
    retried.add(id);
    failed.delete(id);
    void loadData(id);
  }
}

/** Giữ một chỗ phát; false nếu đã đủ MAX_ACTIVE_ANIMATIONS. */
export function acquireSlot(): boolean {
  if (active >= MAX_ACTIVE_ANIMATIONS) return false;
  active += 1;
  return true;
}

export function releaseSlot(): void {
  active = Math.max(0, active - 1);
}

/**
 * Tạo một instance phát đúng một lần trong `container`. Trả về null nếu chưa sẵn sàng
 * hoặc có lỗi. Mỗi instance nhận một bản sao dữ liệu vì lottie-web sửa trực tiếp object.
 */
export function createAnimation(id: string, container: HTMLElement): AnimationItem | null {
  const source = data.get(id);
  if (!player || !source) return null;
  try {
    return player.loadAnimation({
      container,
      renderer: "svg",
      loop: false,
      autoplay: true,
      animationData: structuredClone(source),
      rendererSettings: { preserveAspectRatio: "xMidYMid meet" },
    });
  } catch {
    return null;
  }
}
