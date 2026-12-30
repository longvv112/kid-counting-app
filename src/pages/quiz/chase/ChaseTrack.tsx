import type { CSSProperties, ReactElement } from 'react';
import { DANGER_AT, chaseGap } from './chaseLogic';
import type { ChaseState } from './chaseLogic';
import { ChaseHouse } from './ChaseHouse';
import { ChaseScenery } from './ChaseScenery';
import { RedHood } from './RedHood';
import { Wolf } from './Wolf';
import './ChaseTrack.css';

export interface ChaseTrackProps {
  state: ChaseState;
}

/**
 * Đường chạy ở đầu màn Chơi: một con đường đất có vài cái cây phía sau, nhà bà 🏠 ở cuối đường
 * bên phải, cô bé quàng khăn đỏ và chó sói chạy cùng một hướng, sói đuổi phía sau. Cô bé nhỏ
 * hơn sói và ngôi nhà; cả ba đứng thẳng hàng theo mép dưới của con đường. Bé trả lời đúng thì cô bé chạy tới (sói đứng yên); chọn sai thì
 * sói tiến lại gần (cô bé đứng yên). Sói run lên khi sắp bắt được. Chỉ có hình, không có chữ
 * hay số (bé chưa biết đọc).
 */
export function ChaseTrack({ state }: ChaseTrackProps): ReactElement {
  // --fg, --fw: vị trí cô bé và sói trên đường chạy, từ 0 (đầu đường) tới 1 (nhà bà).
  const style = {
    '--fg': state.girl / state.max,
    '--fw': state.wolf / state.max,
  } as CSSProperties;
  const danger = chaseGap(state) <= DANGER_AT;

  return (
    <div
      className={state.reachedHome ? 'chase-track is-home' : 'chase-track'}
      style={style}
      role="img"
      aria-label="Cô bé quàng khăn đỏ chạy về nhà bà, chó sói đuổi theo"
    >
      <ChaseScenery />

      <div className={danger ? 'chase-wolf is-danger' : 'chase-wolf'}>
        {/* key đổi theo số lần sai: dựng lại phần tử để hiệu ứng chồm chạy lại. */}
        <span
          key={`w${state.wrongTick}`}
          className={state.wrongTick > 0 ? 'chase-lunge' : 'chase-still'}
        >
          <Wolf />
        </span>
      </div>

      <div className="chase-girl">
        <span
          key={`g${state.gainTick}`}
          className={state.gainTick > 0 ? 'chase-hop' : 'chase-still'}
        >
          <RedHood />
        </span>
      </div>

      {/* Cửa chỉ mở ở màn nghỉ ngơi (HomeOverlay), nơi cô bé nhảy vào nhà. */}
      <ChaseHouse open={false} />
    </div>
  );
}

export default ChaseTrack;
