/** 幾何学 RAN ロゴ。原点は中央、単位は旧ロゴの px と同じ */
export const RAN_PATH = [
  "M-150-50H-100A35 35 0 0 1-100 20V50H-150Z",
  "M-100 15L-65 50H-100Z",
  "M0-50L50 50H-50Z",
  "M65-50L155 50H65Z",
  "M110-50H155V50H110Z",
].join("");

/** ロゴの外接矩形 (x, y, 幅, 高さ) */
export const RAN_VIEW_BOX = [-150, -50, 305, 100] as const;

/** ロゴの中心を置く高さ。染まる高さに対する比率 */
export const RAN_CENTER_Y = 0.53;

/** ロゴの幅。画面幅に対する比率と上限 px */
export const RAN_WIDTH = { ratio: 0.66, max: 475 } as const;
