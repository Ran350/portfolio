import changes from "./changes.json";

/** 布の区画。1 区画は、粒 4 つに囲まれた 1 マス */
export type Rect = { x: number; y: number; width: number; height: number };

/** 刺し子の目の長さ (マス) */
export const STITCH = 2;
/** 1 枚の継ぎ当てを表す vec4 の数 */
export const PATCH_TEXELS = 3;
/** 画面に見えている継ぎ当ての上限。マスには 1 バイトで番号を入れる */
export const MAX_PATCHES = 256;

const DONE = 1e6;

const byte = (hash: string, index: number) =>
  parseInt(hash.slice(index, index + 2), 16) / 255;

/** 変更した行数を、桁で効く大きさにする */
const sideOf = (lines: number) =>
  Math.min(20, Math.max(6, 5 + Math.log2(lines + 1) * 1.45));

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
  const top = new Uint8Array(columns * rows);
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

  const write = (rect: Rect, hash: string, sewn: number) => {
    const id = allocate();
    const tone = (byte(hash, 4) * 7.13 + byte(hash, 10) * 3.7) % 1;
    texels.set(
      [
        rect.x,
        rect.y,
        rect.width,
        rect.height,
        // 藍の濃さ、横の列と縦の列の縫い始め (1 列 1 ビット)、縞と格子の種類
        0.16 + tone ** 0.85 * 1.75,
        parseInt(hash.slice(2, 8), 16),
        parseInt(hash.slice(8, 14), 16),
        byte(hash, 1),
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
    /** すべての変更を、古い順に重ねる */
    layAll(onLay: (rect: Rect) => void) {
      for (const [hash, lines] of changes as [string, number][]) {
        const side = sideOf(lines);
        const u = parseInt(hash.slice(0, 6), 16) / 0xffffff;
        const v = parseInt(hash.slice(6, 12), 16) / 0xffffff;
        const width = Math.round(side * (0.75 + u * 0.6));
        const height = Math.round(side * (0.75 + v * 0.6));
        const clamp = (center: number, size: number, max: number) =>
          Math.min(max - size, Math.max(0, Math.round(center - size / 2)));
        const rect = {
          x: clamp(u * (columns + 4) - 2, width, columns),
          y: clamp(v * (rows + 4) - 2, height, rows),
          width,
          height,
        };
        lay(write(rect, hash, DONE), rect);
        onLay(rect);
      }
    },
    /** 直すときの布。柄は変更履歴をはじめから順に使う */
    cut(rect: Rect) {
      const [hash] = changes[next++ % changes.length] as [string, number];
      return write(rect, hash, 0);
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
