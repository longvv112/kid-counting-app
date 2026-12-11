import type { ReactElement } from "react";
import type { EmojiType } from "../logic/emojiSets";
import { EmojiFigure } from "./EmojiFigure";

export interface ListenGroupsProps {
  groups: number[];
  emoji: EmojiType;
  answered: boolean;
  onSelect: (groupCount: number) => void;
  layout?: "triple" | "pair";
  /**
   * Số lượng của Group vừa được chọn đúng; mọi đối tượng của Group đó phát Emoji_Animation
   * một lần. null khi chưa trả lời đúng. Các Group trong một câu luôn có số lượng khác nhau.
   */
  celebrateCount?: number | null;
}

export function ListenGroups({
  groups,
  emoji,
  answered,
  onSelect,
  layout = "triple",
  celebrateCount = null,
}: ListenGroupsProps): ReactElement {
  return (
    <div
      className={
        layout === "pair" ? "listen-groups listen-groups--pair" : "listen-groups"
      }
    >
      {groups.map((count, i) => (
        <div className="group-cell" key={i}>
          <button
            type="button"
            className="group-button"
            aria-label={`Nhóm ${i + 1}: ${emoji.label}`}
            disabled={answered}
            onClick={() => onSelect(count)}
          >
            <span className="group-grid" aria-hidden="true">
              {Array.from({ length: count }, (_, k) => (
                <span key={k} className="group-emoji">
                  <EmojiFigure
                    emoji={emoji}
                    playSignal={celebrateCount !== null && count === celebrateCount ? 1 : 0}
                  />
                </span>
              ))}
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}

export default ListenGroups;
