/** 糸を染め残すところで true を返す。単位は経糸 2 本と緯糸 2 本 */
type Motif = (x: number, y: number) => boolean;

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** 1 つの図を、半分ずらしながら敷き詰める */
const scatter = (width: number, height: number, rows: string[]): Motif => {
  const at = (x: number, y: number) =>
    rows[mod(y, height)]?.[mod(x, width)] === "#";
  return (x, y) => at(x, y) || at(x + width / 2, y + height / 2);
};

/** 織る順。小さい柄から始めて、矢絣のあとは十字に戻る。height は柄の繰り返しの倍数 */
const PATTERNS: { height: number; motif: Motif }[] = [
  // 十字
  {
    height: 48,
    motif: scatter(16, 16, [
      "..##..",
      "..##..",
      "######",
      "######",
      "..##..",
      "..##..",
    ]),
  },
  // 蚊絣
  { height: 48, motif: scatter(8, 8, [".#.", "###", ".#."]) },
  // 井桁
  {
    height: 44,
    motif: scatter(22, 22, [
      "..#..#..",
      "..#..#..",
      "########",
      "..#..#..",
      "..#..#..",
      "########",
      "..#..#..",
      "..#..#..",
    ]),
  },
  // 亀甲
  {
    height: 56,
    motif: scatter(28, 14, [
      "....######....",
      "..##......##..",
      "##..........##",
      "#............#",
      "#.....##.....#",
      "#....####....#",
      "#.....##.....#",
      "#............#",
      "##..........##",
      "..##......##..",
      "....######....",
    ]),
  },
  // 雨絣
  {
    height: 48,
    motif: (x, y) =>
      (mod(x, 6) === 0 && mod(y, 12) < 6) ||
      (mod(x, 6) === 3 && mod(y + 6, 12) < 4),
  },
  // 菱
  {
    height: 54,
    motif: (x, y) => {
      const distance = Math.abs(mod(x, 18) - 8.5) + Math.abs(mod(y, 18) - 8.5);
      return distance < 3 || (distance >= 6 && distance < 8);
    },
  },
  // 矢絣
  {
    height: 48,
    motif: (x, y) => {
      const shift = mod(Math.floor(x / 12), 2) * 12;
      return mod(y + Math.abs(mod(x, 12) - 5.5) + shift, 24) < 12;
    },
  },
];

/** どの画面幅でも、柄の途中で折り返さない幅 */
const WIDTH = 1024;

/** すべての柄を織る順に積んだ、染め残しの表。先に織る段ほど前に入る */
export const drawPatterns = () => {
  const height = PATTERNS.reduce((sum, pattern) => sum + pattern.height, 0);
  const data = new Uint8Array(WIDTH * height);
  let start = 0;
  for (const pattern of PATTERNS) {
    for (let row = 0; row < pattern.height; row++) {
      // 布は下から織り上がるので、図の下の段から並べる
      const y = pattern.height - 1 - row;
      for (let x = 0; x < WIDTH; x++) {
        data[(start + row) * WIDTH + x] = pattern.motif(x - WIDTH / 2, y)
          ? 255
          : 0;
      }
    }
    start += pattern.height;
  }
  return { width: WIDTH, height, data };
};
