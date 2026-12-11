import { useCallback } from "react";
import { playEffect, type SoundEffect } from "../logic/soundService";

export function useSound(): {
  play: (effect: SoundEffect) => void;
} {
  const play = useCallback((effect: SoundEffect): void => {
    try {
      playEffect(effect);
    } catch {
      /* never throw */
    }
  }, []);

  return { play };
}
