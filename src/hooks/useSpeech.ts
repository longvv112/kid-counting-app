import { useCallback, useEffect } from 'react';
import {
  cancelSpeech,
  isSpeechSupported,
  speak as speakService,
  speakPrompt as speakPromptService,
  speakCountPrompt as speakCountPromptService,
  speakMatchPrompt as speakMatchPromptService,
  type PromptDirection,
  type SpeakOutcome,
} from '../logic/speechService';

const NOTICE_UNAVAILABLE = 'Âm thanh không khả dụng';

export function useSpeech(): {
  speak: (n: number) => Promise<SpeakOutcome>;
  speakPrompt: (direction: PromptDirection) => Promise<SpeakOutcome>;
  speakCountPrompt: (emojiId: string) => Promise<SpeakOutcome>;
  speakMatchPrompt: () => Promise<SpeakOutcome>;
  cancel: () => void;
  notice: string | null;
  unsupported: boolean;
} {
  const unsupported = !isSpeechSupported();

  // Stop any reading when the screen goes away.
  useEffect(() => {
    return () => {
      cancelSpeech();
    };
  }, []);

  const speak = useCallback(
    (n: number): Promise<SpeakOutcome> => speakService(n),
    []
  );

  const speakPrompt = useCallback(
    (direction: PromptDirection): Promise<SpeakOutcome> =>
      speakPromptService(direction),
    []
  );

  const speakCountPrompt = useCallback(
    (emojiId: string): Promise<SpeakOutcome> =>
      speakCountPromptService(emojiId),
    []
  );

  const speakMatchPrompt = useCallback(
    (): Promise<SpeakOutcome> => speakMatchPromptService(),
    []
  );

  const cancel = useCallback((): void => {
    cancelSpeech();
  }, []);

  const notice = unsupported ? NOTICE_UNAVAILABLE : null;

  return {
    speak,
    speakPrompt,
    speakCountPrompt,
    speakMatchPrompt,
    cancel,
    notice,
    unsupported,
  };
}
