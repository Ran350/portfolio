import fixes from "./fixes.json";

/** 布の区画。1 区画は、粒 4 つに囲まれた 1 マス */
export type Rect = { x: number; y: number; width: number; height: number };

/** 並縫いの目の間隔 (マス)。当て布の辺の長さも、この倍数にする */
export const STITCH = 2;
/** 1 枚の継ぎ当てを表す vec4 の数 */
export const PATCH_TEXELS = 3;
/** 継ぎ当ての番号の上限。マスには 2 バイトで番号を入れる */
export const MAX_PATCHES = 1024;

const DONE = 1e6;

const byte = (hash: string, index: number) =>
  parseInt(hash.slice(index, index + 2), 16) / 255;

/** 藍の濃さ。浅葱から濃紺まで */
const toneOf = (rate: number) =>
  [
    [0.12, 0.2],
    [0.32, 0.4],
    [0.58, 0.65],
    [0.8, 1],
    [1, 1.7],
  ].find(([limit]) => rate <= limit)![1];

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

/** 当て布を縫う並縫い。まっすぐな列を、端から往復する */
type Seam = {
  rect: Rect;
  /** 横に縫うなら true、縦なら false */
  across: boolean;
  /** 列の間隔 (マス) */
  pitch: number;
};

/** 列の数と 1 列の長さ。端の余りは両側に分ける */
const rowsOf = ({ rect, across, pitch }: Seam) => {
  const [length, side] = across
    ? [rect.width, rect.height]
    : [rect.height, rect.width];
  const count = Math.max(1, Math.floor(side / pitch));
  return { length, count, margin: (side - count * pitch) / 2 };
};

/** 縫い進めた長さから、針の位置と向きを求める */
const needleOn = (seam: Seam, sewn: number) => {
  const { rect, across, pitch } = seam;
  const { length, count, margin } = rowsOf(seam);
  const row = Math.min(count - 1, Math.floor(sewn / length));
  const along = sewn - row * length;
  const back = row % 2 === 1;
  const at = back ? length - along : along;
  const off = margin + (row + 0.5) * pitch;
  const step = back ? -1 : 1;
  return across
    ? { x: rect.x + at, y: rect.y + off, dx: step, dy: 0 }
    : { x: rect.x + off, y: rect.y + at, dx: 0, dy: step };
};

/** 布のどこに、どの継ぎ当てが載っているか */
export const createPatches = (columns: number, rows: number) => {
  /** マスごとの、一番上にある継ぎ当ての番号 */
  const top = new Uint16Array(columns * rows);
  const texels = new Float32Array(MAX_PATCHES * PATCH_TEXELS * 4);
  const seams = new Map<number, Seam>();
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
    // 布の濃さと柄はパッケージごと、縫い方は脆弱性ごとに決まる
    const seam = {
      rect,
      across: byte(seed, 10) < 0.65,
      pitch: 1.1 + byte(seed, 4) * 1.4,
    };
    seams.set(id, seam);
    const variant = byte(cloth, 4);
    texels.set(
      [
        rect.x,
        rect.y,
        rect.width,
        rect.height,
        // 藍の濃さ (一部は色が抜けて生成りに近い)、柄の種類、柄の細部
        variant > 0.94 ? 0.08 : toneOf(byte(cloth, 0)),
        byte(cloth, 2),
        variant,
        seam.pitch,
        sewn,
        Number(seam.across),
        // 糸は白が多く、ときどき紺
        Number(byte(seed, 8) < 0.7),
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
    /** 縫い終えるまでの糸の長さ */
    seamLength(id: number) {
      const { length, count } = rowsOf(seams.get(id)!);
      return length * count;
    },
    needleAt: (id: number, sewn: number) => needleOn(seams.get(id)!, sewn),
    sew(id: number, sewn: number) {
      texels[(id * PATCH_TEXELS + 2) * 4] = sewn;
    },
    finish(id: number) {
      texels[(id * PATCH_TEXELS + 2) * 4] = DONE;
    },
  };
};

export type Patches = ReturnType<typeof createPatches>;
