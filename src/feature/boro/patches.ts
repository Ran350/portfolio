import fixes from "./fixes.json";

/** 布の区画。1 区画は、粒 4 つに囲まれた 1 マス */
export type Rect = { x: number; y: number; width: number; height: number };

/** 刺し子の目の長さ (マス) */
export const STITCH = 2;
/** 1 枚の継ぎ当てを表す vec4 の数 */
export const PATCH_TEXELS = 3;
/** 継ぎ当ての番号の上限。マスには 2 バイトで番号を入れる */
export const MAX_PATCHES = 1024;

const DONE = 1e6;

const byte = (hash: string, index: number) =>
  parseInt(hash.slice(index, index + 2), 16) / 255;

/** [深刻さ 0..3, 場所と刺し子の元になる値, 布の元になる値] */
type Fix = [severity: number, seed: string, cloth: string];
/** 直した順。番号を使い切らないよう、新しいものだけを残す */
export const FIXES = (fixes as Fix[]).slice(1 - MAX_PATCHES / 2);
/** 深刻なものほど大きい当て布 */
const SIDE = [6.5, 8, 10.5, 15];

/** 直した記録から、当て布の場所と大きさを決める */
export const rectOf = (
  [severity, seed]: Fix,
  columns: number,
  rows: number
): Rect => {
  const u = parseInt(seed.slice(0, 6), 16) / 0xffffff;
  const v = parseInt(seed.slice(6, 12), 16) / 0xffffff;
  // 縫い目が端で割り切れるよう、目の長さの倍数にする
  const fit = (size: number) => Math.max(6, Math.round(size / STITCH) * STITCH);
  const width = fit(SIDE[severity] * (0.8 + u * 0.5));
  const height = fit(SIDE[severity] * (0.8 + v * 0.5));
  const place = (rate: number, size: number, max: number) =>
    Math.min(max - size, Math.max(0, Math.round(rate * max - size / 2)));
  return {
    x: place((u * 7.31) % 1, width, columns),
    y: place((v * 5.77) % 1, height, rows),
    width,
    height,
  };
};

/** 横の列を往復したあと、縦の列を往復して縫う長さ */
export const seamLength = ({ width, height }: Rect) =>
  (height / STITCH + 1) * width + (width / STITCH + 1) * height;

/** 縫い進めた長さから、針の位置と向きを求める */
export const needleAt = ({ x, y, width, height }: Rect, sewn: number) => {
  const horizontal = (height / STITCH + 1) * width;
  if (sewn < horizontal) {
    const row = Math.min(height / STITCH, Math.floor(sewn / width));
    const along = sewn - row * width;
    const back = row % 2 === 1;
    return {
      x: x + (back ? width - along : along),
      y: y + row * STITCH,
      dx: back ? -1 : 1,
      dy: 0,
    };
  }
  const rest = sewn - horizontal;
  const column = Math.min(width / STITCH, Math.floor(rest / height));
  const along = rest - column * height;
  const back = column % 2 === 1;
  return {
    x: x + column * STITCH,
    y: y + (back ? height - along : along),
    dx: 0,
    dy: back ? -1 : 1,
  };
};

/** 布のどこに、どの継ぎ当てが載っているか */
export const createPatches = (columns: number, rows: number) => {
  /** マスごとの、一番上にある継ぎ当ての番号 */
  const top = new Uint16Array(columns * rows);
  const texels = new Float32Array(MAX_PATCHES * PATCH_TEXELS * 4);
  let used = 0;
  let next = 0;

  /** 隠れて見えなくなった番号から使い回す */
  const allocate = () => {
    if (used < MAX_PATCHES - 1) return ++used;
    const visible = new Set(top);
    for (let id = 1; id < MAX_PATCHES; id++) if (!visible.has(id)) return id;
    return 1;
  };

  const write = (rect: Rect, [, seed, cloth]: Fix, sewn: number) => {
    const id = allocate();
    texels.set(
      [
        rect.x,
        rect.y,
        rect.width,
        rect.height,
        // 藍の濃さ、横の列と縦の列の縫い始め (1 列 1 ビット)、縞と格子の種類
        0.16 + byte(cloth, 0) ** 0.85 * 1.75,
        parseInt(seed.slice(0, 6), 16),
        parseInt(seed.slice(6, 12), 16),
        byte(cloth, 2),
        sewn,
        0,
        0,
        0,
      ],
      id * PATCH_TEXELS * 4
    );
    return id;
  };

  const lay = (id: number, { x, y, width, height }: Rect) => {
    for (let row = y; row < y + height; row++) {
      top.fill(id, row * columns + x, row * columns + x + width);
    }
  };

  // 地の布
  texels.set([0, 0, columns, rows, 1.05, 0, 0, 0, 0, 0, 0, 0]);

  return {
    top,
    texels,
    /** まだ縫っていない当て布を作る */
    add(rect: Rect, fix: Fix) {
      return write(rect, fix, 0);
    },
    /** 直すときの布。柄は記録をはじめから順に使う */
    cut(rect: Rect) {
      return write(rect, FIXES[next++ % FIXES.length], 0);
    },
    lay,
    sew(id: number, sewn: number) {
      texels[(id * PATCH_TEXELS + 2) * 4] = sewn;
    },
    finish(id: number) {
      texels[(id * PATCH_TEXELS + 2) * 4] = DONE;
    },
  };
};

export type Patches = ReturnType<typeof createPatches>;
