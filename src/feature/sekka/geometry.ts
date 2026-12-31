/** 布が閉じて玉になる、平ら、余って双曲面になる、の 3 通り */
export const SPHERE = 0;
export const PLANE = 1;
export const HYPERBOLIC = 2;

export type Point = readonly [x: number, y: number];

/**
 * 畳んだ布の三角。角は花の中心 (180/n 度)、直角、60 度の 3 つ。
 * 花の中心を原点に置き、向かいの辺は x 軸上に中心を持つ円の弧になる。
 */
export const createShape = (petals: number) => {
  const angle = Math.PI / petals;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  if (petals === 6) {
    const kind = PLANE;
    return { petals, angle, kind, center: 0, radius: 0, side: 1, far: 1 / cos };
  }
  const bent = Math.abs(1 - 4 * sin * sin);
  const c = 1 / Math.sqrt(bent);
  const radius = 2 * c * sin;
  return petals > 6
    ? {
        petals,
        angle,
        kind: HYPERBOLIC,
        center: c,
        radius,
        /** 花の中心から直角の角まで */
        side: c - radius,
        /** 花の中心から 60 度の角まで */
        far: c * cos - Math.sqrt(c * c * cos * cos - 1),
      }
    : {
        petals,
        angle,
        kind: SPHERE,
        center: -c,
        radius,
        side: radius - c,
        far: -c * cos + Math.sqrt(c * c * cos * cos + 1),
      };
};

export type Shape = ReturnType<typeof createShape>;

const multiply = (a: Point, b: Point): Point => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
const conjugate = (a: Point): Point => [a[0], -a[1]];
const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];

/** 円板の中の移動 z → (az + b) / (b̄z + ā) */
type Shift = readonly [a: Point, b: Point];

const compose = ([a, b]: Shift, [c, d]: Shift): Shift => [
  add(multiply(a, c), multiply(b, conjugate(d))),
  add(multiply(a, d), multiply(b, conjugate(c))),
];
const normalize = ([a, b]: Shift): Shift => {
  const size = Math.sqrt(a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2) || 1;
  return [
    [a[0] / size, a[1] / size],
    [b[0] / size, b[1] / size],
  ];
};
const shiftTo = (point: Point) => normalize([[1, 0], point]);

/** 円板の縁に近づきすぎないよう、つまむ位置を内側に収める */
const inside = ([x, y]: Point): Point => {
  const size = Math.hypot(x, y);
  const rate = size > 0.95 ? 0.95 / size : 1;
  return [x * rate, y * rate];
};

type Matrix = readonly number[];
const rotate = (a: Matrix, b: Matrix) =>
  Array.from({ length: 9 }, (_, i) => {
    const row = Math.floor(i / 3) * 3;
    const column = i % 3;
    return (
      a[row] * b[column] +
      a[row + 1] * b[column + 3] +
      a[row + 2] * b[column + 6]
    );
  });

/** 布のどこを見ているか */
export const createView = (shape: Shape) => {
  /** 玉の向き */
  let rotation: Matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  /** 平らな布の位置 */
  let offset: Point = [0, 0];
  /** 双曲面の位置。鏡映しの回数が奇数なら flipped */
  let shift: Shift = [
    [1, 0],
    [0, 0],
  ];
  let flipped = false;

  const reflect = () => {
    shift = [conjugate(shift[0]), conjugate(shift[1])];
    flipped = !flipped;
  };

  /** 遠くへ進むと桁が足りなくなるので、同じ柄が見える近い所へ戻す */
  const rebase = () => {
    for (let i = 0; i < 200; i++) {
      const [a, b] = shift;
      const size = a[0] ** 2 + a[1] ** 2;
      const [x, y] = multiply(b, a).map((v) => v / size);
      const direction = Math.atan2(y, x);
      const away = Math.hypot(x, y) > 1e-9;
      if (away && direction < -1e-9) {
        reflect();
      } else if (away && direction > shape.angle + 1e-9) {
        reflect();
        const { angle } = shape;
        shift = compose(
          [
            [Math.cos(angle), Math.sin(angle)],
            [0, 0],
          ],
          shift
        );
      } else if (Math.hypot(x - shape.center, y) < shape.radius - 1e-9) {
        reflect();
        shift = normalize(
          compose(
            [
              [0, shape.center],
              [0, -1],
            ],
            shift
          )
        );
      } else {
        return;
      }
    }
  };

  return {
    get rotation() {
      return rotation;
    },
    get offset() {
      return offset;
    },
    get shift() {
      return [...shift[0], ...shift[1]] as const;
    },
    get flipped() {
      return flipped;
    },
    /** from にある布を to まで動かす。どちらも、形の大きさを 1 とした位置 */
    move(from: Point, to: Point) {
      const dx = to[0] - from[0];
      const dy = to[1] - from[1];
      if (shape.kind === PLANE) {
        const row = Math.round((offset[1] - dy) / Math.sqrt(3));
        const x = offset[0] - dx - row;
        offset = [
          x - 2 * Math.round(x / 2),
          offset[1] - dy - row * Math.sqrt(3),
        ];
      } else if (shape.kind === SPHERE) {
        const [cx, sx] = [Math.cos(dx), Math.sin(dx)];
        const [cy, sy] = [Math.cos(dy), Math.sin(dy)];
        const turn = rotate(
          [cx, 0, -sx, 0, 1, 0, sx, 0, cx],
          [1, 0, 0, 0, cy, sy, 0, -sy, cy]
        );
        rotation = rotate(rotation, turn);
      } else {
        const [x, y] = inside(to);
        const step = compose(shiftTo(inside(from)), shiftTo([-x, -y]));
        shift = normalize(
          compose(
            shift,
            flipped ? [conjugate(step[0]), conjugate(step[1])] : step
          )
        );
        rebase();
      }
    },
  };
};

export type View = ReturnType<typeof createView>;
