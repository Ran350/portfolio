import { useId } from "react";

/** 角は花の中心、直角、60 度。染みを置く順 (角 3 つ、辺 3 つ) はシェーダーと揃える */
const CORNERS = [
  [8, 92],
  [100, 92],
  [100, 39],
] as const;
const EDGES = [
  [0, 1],
  [0, 2],
  [1, 2],
] as const;
/** これより角に近ければ、辺ではなく角を浸す */
const CORNER_REACH = 24;

const SIDE = CORNERS[1][0] - CORNERS[0][0];

const distanceTo = (x: number, y: number, edge: number) => {
  const [a, b] = EDGES[edge].map((corner) => CORNERS[corner]);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const along = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy);
  const rate = Math.min(1, Math.max(0, along));
  return Math.hypot(x - a[0] - dx * rate, y - a[1] - dy * rate);
};

/** 押した所に一番近い、角か辺 */
const findPart = (x: number, y: number) => {
  const corners = CORNERS.map(([cx, cy]) => Math.hypot(x - cx, y - cy));
  const near = Math.min(...corners);
  if (near < CORNER_REACH) return corners.indexOf(near);
  const edges = EDGES.map((_, edge) => distanceTo(x, y, edge));
  return 3 + edges.indexOf(Math.min(...edges));
};

type Props = {
  dips: number[];
  /** 浸し始めた所。離したら null */
  onDip: (part: number | null) => void;
};

/** 畳んだままの布。押している間、その角か辺を藍に浸す */
export const FoldedCloth = ({ dips, onDip }: Props) => {
  const id = useId();
  const outline = CORNERS.map((corner) => corner.join()).join(" ");

  return (
    <svg
      viewBox="0 30 108 70"
      aria-hidden="true"
      className="h-17 w-26 cursor-pointer touch-none"
      onPointerDown={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.setPointerCapture(event.pointerId);
        onDip(
          findPart(
            ((event.clientX - rect.left) / rect.width) * 108,
            30 + ((event.clientY - rect.top) / rect.height) * 70
          )
        );
      }}
      onPointerUp={() => onDip(null)}
      onPointerCancel={() => onDip(null)}
      onContextMenu={(event) => event.preventDefault()}
    >
      <clipPath id={`${id}-fold`}>
        <polygon points={outline} />
      </clipPath>
      <filter id={`${id}-blur`}>
        <feGaussianBlur stdDeviation="2" />
      </filter>
      <rect y="30" width="108" height="70" fill="transparent" />
      <polygon points={outline} fill="#f6f2e7" />
      <g
        clipPath={`url(#${id}-fold)`}
        className="fill-[#0b3a78] stroke-[#0b3a78]"
      >
        <g filter={`url(#${id}-blur)`}>
          {CORNERS.map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={0.52 * Math.sqrt(dips[i]) * SIDE}
              stroke="none"
            />
          ))}
          {EDGES.map(([a, b], i) => (
            <line
              key={i}
              x1={CORNERS[a][0]}
              y1={CORNERS[a][1]}
              x2={CORNERS[b][0]}
              y2={CORNERS[b][1]}
              strokeWidth={0.34 * Math.sqrt(dips[3 + i]) * SIDE}
            />
          ))}
        </g>
      </g>
      <polygon
        points={outline}
        fill="none"
        className="stroke-aiiro"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
};
