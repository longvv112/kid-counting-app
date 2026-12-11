import { useEffect } from "react";
import { unlockAudio } from "../logic/soundService";

/**
 * Gọi một lần trong App. Listener đầu tiên (pointerdown hoặc keydown, capture)
 * gọi unlockAudio() rồi gỡ cả hai.
 */
export function useAudioUnlock(): void {
  useEffect(() => {
    const remove = () => {
      window.removeEventListener("pointerdown", handler, true);
      window.removeEventListener("keydown", handler, true);
    };
    const handler = () => {
      remove();
      unlockAudio();
    };
    window.addEventListener("pointerdown", handler, true);
    window.addEventListener("keydown", handler, true);
    return remove;
  }, []);
}
