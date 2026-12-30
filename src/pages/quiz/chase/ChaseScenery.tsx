import type { CSSProperties, ReactElement } from 'react';

type TreeKind = 'round' | 'pine';

// Hàng cây ở xa: nhiều cây nhỏ, cao thấp xen kẽ, xếp dày dọc đường chân trời. Vị trí ngang
// (% bề rộng đường chạy) và chiều cao (px).
const TREES: ReadonlyArray<{ x: number; size: number; kind: TreeKind }> = [
  { x: 4, size: 24, kind: 'round' },
  { x: 14, size: 28, kind: 'pine' },
  { x: 24, size: 22, kind: 'round' },
  { x: 34, size: 27, kind: 'pine' },
  { x: 44, size: 24, kind: 'round' },
  { x: 54, size: 29, kind: 'pine' },
  { x: 64, size: 23, kind: 'round' },
  { x: 74, size: 27, kind: 'pine' },
  { x: 84, size: 24, kind: 'round' },
  { x: 94, size: 28, kind: 'pine' },
];

/**
 * Một cây vẽ bằng SVG (khung 32 × 40): cây tròn hoặc cây thông. Màu nhạt và ngả xanh xám, như
 * cây nhìn từ xa qua lớp sương mỏng.
 */
function Tree({ kind }: { kind: TreeKind }): ReactElement {
  return (
    <svg
      viewBox="0 0 32 40"
      width="100%"
      height="100%"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="14" y="26" width="4" height="14" rx="1.5" fill="#a58b78" />
      {kind === 'round' ? (
        <>
          <circle cx="16" cy="15" r="12" fill="#86bb91" />
          <circle cx="10.5" cy="20" r="8" fill="#93c59d" />
          <circle cx="21.5" cy="20" r="8" fill="#93c59d" />
          <circle cx="16" cy="12" r="6.5" fill="#a8d3b0" />
        </>
      ) : (
        <>
          <polygon points="16,1 27,20 5,20" fill="#79b087" />
          <polygon points="16,9 30,31 2,31" fill="#88bd95" />
        </>
      )}
    </svg>
  );
}

/**
 * Phông nền của đường chạy: hàng cây mờ ở xa trên đường chân trời và con đường đất chạy dọc phía
 * dưới. Hàng cây nhỏ, nhạt, mờ dần về phía chân trời nên lùi ra xa và không tranh sự chú ý với
 * các nhân vật. Chỉ để trang trí (aria-hidden), nằm dưới các nhân vật.
 */
export function ChaseScenery(): ReactElement {
  return (
    <>
      <span className="chase-forest" aria-hidden="true">
        {TREES.map((tree) => (
          <span
            key={tree.x}
            className="chase-tree"
            style={
              {
                '--x': `${tree.x}%`,
                '--size': `${tree.size}px`,
              } as CSSProperties
            }
          >
            <Tree kind={tree.kind} />
          </span>
        ))}
      </span>
      <span className="chase-road" aria-hidden="true" />
    </>
  );
}

export default ChaseScenery;
