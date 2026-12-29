import { RAN_CENTER_Y, RAN_PATH, RAN_VIEW_BOX, RAN_WIDTH } from "./ran";

const DIPS = ["#062f52", "#004c71", "#1f6f97", "#5a9dba", "#8fbfd1"];

const background = `linear-gradient(${DIPS.map((color, i) => {
  const top = i === 0 ? "0%" : `calc(100% - ${(5 - i) * 6}%)`;
  return `${color} ${top}, ${color} calc(100% - ${(4 - i) * 6}%)`;
}).join(", ")})`;

/** WebGL を使わずに、染め上がった布を描く */
export const StaticDye = ({ logo }: { logo: boolean }) => (
  <div aria-hidden="true" className="absolute inset-0" style={{ background }}>
    {logo && (
      <svg
        viewBox={RAN_VIEW_BOX.join(" ")}
        className="absolute left-1/2 -translate-1/2 fill-[#faf8f3]"
        style={{
          top: `${RAN_CENTER_Y * 100}%`,
          width: `min(${RAN_WIDTH.ratio * 100}%, ${RAN_WIDTH.max}px)`,
        }}
      >
        <path d={RAN_PATH} />
      </svg>
    )}
  </div>
);
