import { useCallback, useEffect } from 'react';
import {
  cancelSpeech,
  isSpeechSupported,
  speak as speakService,
  speakCountPrompt as speakCountPromptService,
  speakMatchPrompt as speakMatchPromptService,
  speakSharePrompt as speakSharePromptService,
  type SpeakOutcome,
} from '../logic/speechService';

const NOTICE_UNAVAILABLE = 'Âm thanh không khả dụng';

export function useSpeech(): {
  speak: (n: number) => Promise<SpeakOutcome>;
  speakCountPrompt: (emojiId: string) => Promise<SpeakOutcome>;
  speakMatchPrompt: () => Promise<SpeakOutcome>;
  speakSharePrompt: () => Promise<SpeakOutcome>;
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

  const speakCountPrompt = useCallback(
    (emojiId: string): Promise<SpeakOutcome> =>
      speakCountPromptService(emojiId),
    []
  );

  const speakMatchPrompt = useCallback(
    (): Promise<SpeakOutcome> => speakMatchPromptService(),
    []
  );

  const speakSharePrompt = useCallback(
    (): Promise<SpeakOutcome> => speakSharePromptService(),
    []
  );

  const cancel = useCallback((): void => {
    cancelSpeech();
  }, []);

  const notice = unsupported ? NOTICE_UNAVAILABLE : null;

  return {
    speak,
    speakCountPrompt,
    speakMatchPrompt,
    speakSharePrompt,
    cancel,
    notice,
    unsupported,
  };
}
