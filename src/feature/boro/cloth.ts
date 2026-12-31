import { createHistory } from "./history";
import { createPatches, Patches, Rect, STITCH } from "./patches";

/** 1 コマの長さと、その中で解く回数 */
const FRAME = 1 / 60;
const STEPS = 8;
/** 重力 (px/s²)。画面の布を実物の大きさに見立てた値 */
const GRAVITY = 2700;
/** つまむ範囲と、1 回引いて裂ける範囲 (マス) */
const GRAB_REACH = 2.6;
const TEAR_REACH = 13;
/** 吊った所からの長さが、これより伸びないようにする */
const TAUT = 1.01;
/** 布どうしのこすれ。大きいほど、揺れがすぐ収まる */
const FRICTION = 0.5;
/** 布が張って、手がこれより先へ離れたら裂け始める (マス) */
const STRAIN = 4;
/** 1 回引いて切れるつなぎの上限 */
const MAX_CUTS = 70;
/** 切れたつなぎが、残った糸として伸びる長さ */
const FRAY = 2.1;
/** 直した回数がこれに届くたびに、布を裏返す */
const TURN_EVERY = 4;

const EDGE = 0;
const DIAGONAL = 1;
const BEND = 2;

const SEWN = 1;
const CUT = 0;

type Grab = {
  points: { index: number; dx: number; dy: number; weight: number }[];
  x: number;
  y: number;
  column: number;
  row: number;
  cuts: number;
  /** 手と、つまんだ布との隔たり (マス) */
  strain: number;
};

type Repair = {
  id: number;
  rect: Rect;
  time: number;
  laid: number;
  closing: boolean;
  sewn: number;
};

export type Needle = {
  sewn: number;
  tip: ReturnType<Patches["needleAt"]>;
  /** 糸の付け根。最後に縫った目 */
  knot: ReturnType<Patches["needleAt"]>;
};

/** 粒をつないだ布。引くとつなぎが切れて裂け、縫うとつなぎが戻る */
export const createCloth = (columns: number, rows: number, cell: number) => {
  const stride = columns + 1;
  const count = stride * (rows + 1);
  const position = new Float32Array(count * 3);
  const previous = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  /** 重なった布の枚数。重なるほど重く、曲がりにくい */
  const layers = new Float32Array(count);
  const inverseMass = new Float32Array(count);
  const wind = new Float32Array(count);
  const torn = new Uint8Array(columns * rows);

  const at = (x: number, y: number) => y * stride + x;
  const cellAt = (x: number, y: number) => y * columns + x;
  const isTorn = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < columns && y < rows && torn[cellAt(x, y)] === 1;

  const pairs: [from: number, to: number, kind: number][] = [];
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= columns; x++) {
      const i = at(x, y);
      if (x < columns) pairs.push([i, i + 1, EDGE]);
      if (y < rows) pairs.push([i, i + stride, EDGE]);
      if (x < columns && y < rows) {
        pairs.push([i, i + stride + 1, DIAGONAL]);
        pairs.push([i + 1, i + stride, DIAGONAL]);
      }
      if (x < columns - 1) pairs.push([i, i + 2, BEND]);
      if (y < rows - 1) pairs.push([i, i + stride * 2, BEND]);
    }
  }
  const links = pairs.length;
  const from = Int32Array.from(pairs, ([a]) => a);
  const to = Int32Array.from(pairs, ([, b]) => b);
  const kind = Uint8Array.from(pairs, ([, , k]) => k);
  const length = Float32Array.from(
    pairs,
    ([, , k]) => cell * [1, Math.SQRT2, 2][k]
  );
  /** つなぎが載っているマス */
  const home = Int32Array.from(pairs, ([a, b]) =>
    cellAt(
      Math.min(a % stride, b % stride, columns - 1),
      Math.min(Math.floor(a / stride), rows - 1)
    )
  );
  /** 0 は切れたつなぎ、1 は縫い終えたつなぎ。その間は縫っている途中 */
  const state = new Float32Array(links).fill(SEWN);
  /** 切れるまでの伸び。上の端は切れないようにする */
  const strength = Float32Array.from(pairs, ([a]) =>
    a < stride * 4 ? 9 : 0.2 + Math.random() * 0.2
  );

  const patches = createPatches(columns, rows);

  const thicken = (i: number) => {
    layers[i] = Math.min(4, layers[i] + 1);
    inverseMass[i] = i < stride ? 0 : 1 / (1 + 0.4 * layers[i]);
  };
  const thickenColumn = (x: number, { y, height }: Rect) => {
    for (let row = y; row <= y + height; row++) thicken(at(x, row));
  };

  for (let i = 0; i < count; i++) {
    const x = i % stride;
    const y = Math.floor(i / stride);
    position[i * 3] = x * cell;
    position[i * 3 + 1] = y * cell;
    position[i * 3 + 2] = Math.sin(x * 0.22 + y * 0.05) * 3;
    inverseMass[i] = i < stride ? 0 : 1;
  }
  previous.set(position);
  let time = 0;
  let grab: Grab | null = null;
  let repair: Repair | null = null;
  let quiet = 0;
  let idle = 0;
  let repaired = 0;
  let turned = false;
  let changed = true;

  const move = (h: number) => {
    const damping = Math.exp(-h * 2.2);
    for (let i = stride; i < count; i++) {
      const k = i * 3;
      const x = position[k];
      const y = position[k + 1];
      const z = position[k + 2];
      const push = wind[i] * inverseMass[i] - z * 8;
      position[k] += (x - previous[k]) * damping;
      position[k + 1] += (y - previous[k + 1]) * damping + GRAVITY * h * h;
      position[k + 2] += (z - previous[k + 2]) * damping + push * h * h;
      previous[k] = x;
      previous[k + 1] = y;
      previous[k + 2] = z;
    }
  };

  const follow = (hand: Grab) => {
    const { points, x, y } = hand;
    let gap = 0;
    const lift = turned ? -46 : 46;
    for (const { index, dx, dy, weight } of points) {
      const k = index * 3;
      const rate = weight * 0.34;
      gap += Math.hypot(x + dx - position[k], y + dy - position[k + 1]);
      position[k] += (x + dx - position[k]) * rate;
      position[k + 1] += (y + dy - position[k + 1]) * rate;
      position[k + 2] += (lift - position[k + 2]) * rate * 0.5;
    }
    hand.strain = gap / points.length / cell;
  };

  const tear = (link: number, stretch: number) => {
    if (!grab || grab.strain < STRAIN || grab.cuts >= MAX_CUTS) return false;
    const x = home[link] % columns;
    const y = Math.floor(home[link] / columns);
    if (Math.hypot(x - grab.column, y - grab.row) > TEAR_REACH) return false;
    // 裂け目の端は切れやすい
    const beside =
      isTorn(x - 1, y) ||
      isTorn(x + 1, y) ||
      isTorn(x, y - 1) ||
      isTorn(x, y + 1);
    if (stretch < strength[link] * (beside ? 0.5 : 1)) return false;
    state[link] = CUT;
    torn[home[link]] = 1;
    grab.cuts++;
    changed = true;
    return true;
  };

  const solve = (step: number) => {
    for (let i = 0; i < links; i++) {
      const s = state[i];
      const k = kind[i];
      // 斜めと曲げは 1 回おきに解く
      if (k !== EDGE && (s === CUT || step % 2 === k % 2)) continue;
      const a = from[i];
      const b = to[i];
      const wa = inverseMass[a];
      const wb = inverseMass[b];
      if (wa + wb === 0) continue;
      const p = a * 3;
      const q = b * 3;
      const dx = position[q] - position[p];
      const dy = position[q + 1] - position[p + 1];
      const dz = position[q + 2] - position[p + 2];
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
      let rest = length[i];
      // 布は伸びないが、縮む向きには押し返さず、たるむ
      const slack = distance < rest;
      let stiffness = slack ? 0.3 : 0.95;
      if (s === CUT) {
        rest *= FRAY;
        if (distance < rest) continue;
        stiffness = 0.55;
      } else {
        if (k === DIAGONAL) {
          if (slack) continue;
          stiffness = 0.6;
        }
        if (k === BEND) {
          if (!slack) continue;
          stiffness = 0.03 + 0.03 * Math.min(layers[a], 3);
        }
        if (k === EDGE && s === SEWN && tear(i, distance / rest - 1)) continue;
        stiffness *= s * s;
      }
      const f = (((distance - rest) / distance) * stiffness) / (wa + wb);
      position[p] += dx * f * wa;
      position[p + 1] += dy * f * wa;
      position[p + 2] += dz * f * wa;
      position[q] -= dx * f * wb;
      position[q + 1] -= dy * f * wb;
      position[q + 2] -= dz * f * wb;
    }
  };

  /** 吊った所より遠くへ伸びた粒を引き戻す。破れた所から下は、つながっていないので除く */
  const tighten = () => {
    for (let x = 0; x <= columns; x++) {
      const px = position[x * 3];
      const py = position[x * 3 + 1];
      const pz = position[x * 3 + 2];
      for (let y = 1; y <= rows; y++) {
        if (isTorn(x, y - 1) && isTorn(x - 1, y - 1)) break;
        const k = at(x, y) * 3;
        const dx = position[k] - px;
        const dy = position[k + 1] - py;
        const dz = position[k + 2] - pz;
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const limit = y * cell * TAUT;
        if (distance <= limit) continue;
        const rate = limit / distance;
        position[k] = px + dx * rate;
        position[k + 1] = py + dy * rate;
        position[k + 2] = pz + dz * rate;
      }
    }
  };

  /** 隣どうしの速さをならす。布がこすれて、跳ね返りと細かい揺れが消える */
  const rub = () => {
    for (let y = 1; y <= rows; y++) {
      const down = y < rows ? stride * 3 : 0;
      for (let x = 0; x <= columns; x++) {
        const k = at(x, y) * 3;
        const left = x > 0 ? 3 : 0;
        const right = x < columns ? 3 : 0;
        for (let c = k; c < k + 3; c++) {
          const l = c - left;
          const r = c + right;
          const u = c - stride * 3;
          const d = c + down;
          const moved = position[l] + position[r] + position[u] + position[d];
          const was = previous[l] + previous[r] + previous[u] + previous[d];
          const speed = position[c] - previous[c];
          previous[c] -= ((moved - was) / 4 - speed) * FRICTION;
        }
      }
    }
  };

  const blow = () => {
    for (let i = 0; i < count; i++) {
      const x = position[i * 3];
      const y = position[i * 3 + 1];
      wind[i] =
        Math.sin(time * 0.9 + x * 0.012 + y * 0.006) *
        Math.sin(time * 0.37 + y * 0.011) *
        160;
    }
  };

  /** 破れたマスに載っているつなぎを切る */
  const loosen = () => {
    for (let i = 0; i < links; i++) {
      if (state[i] === CUT) continue;
      const x = home[i] % columns;
      const y = Math.floor(home[i] / columns);
      if (kind[i] !== EDGE) {
        if (isTorn(x, y)) state[i] = CUT;
        continue;
      }
      // 縦横のつなぎは、両側のマスが破れるまで残る
      const ax = from[i] % stride;
      const ay = Math.floor(from[i] / stride);
      const across = to[i] === from[i] + 1;
      if (
        isTorn(ax, ay) &&
        (across ? isTorn(ax, ay - 1) : isTorn(ax - 1, ay))
      ) {
        state[i] = CUT;
      }
    }
  };

  /** 擦り切れて穴があく */
  const wear = () => {
    const cx = 6 + Math.random() * (columns - 12);
    const cy = 8 + Math.random() * (rows - 16);
    const radius = 1.6 + Math.random() * 2.6;
    for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
      for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
        const distance = Math.hypot(x - cx, (y - cy) * 0.75);
        if (distance < radius * (0.55 + Math.random() * 0.5)) {
          torn[cellAt(x, y)] = 1;
        }
      }
    }
    loosen();
    changed = true;
  };

  /** ひと続きの破れを囲む、当て布の大きさ */
  const findHole = (): Rect | null => {
    const first = torn.indexOf(1);
    if (first < 0) return null;
    const seen = new Set([first]);
    const [left, right] = [[first % columns], [first % columns]];
    const [top, bottom] = [[Math.floor(first / columns)], [0]];
    for (const index of seen) {
      const x = index % columns;
      const y = Math.floor(index / columns);
      left[0] = Math.min(left[0], x);
      right[0] = Math.max(right[0], x);
      top[0] = Math.min(top[0], y);
      bottom[0] = Math.max(bottom[0], y);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (isTorn(x + dx, y + dy)) seen.add(cellAt(x + dx, y + dy));
        }
      }
    }
    const margin = 3;
    const x = Math.max(0, left[0] - margin);
    const y = Math.max(0, top[0] - margin);
    // 縫い目が端で割り切れるよう、目の長さの倍数にする
    const fit = (size: number, max: number) =>
      Math.min(
        Math.ceil(size / STITCH) * STITCH,
        Math.floor(max / STITCH) * STITCH
      );
    const width = fit(Math.min(columns, right[0] + margin + 1) - x, columns);
    const height = fit(Math.min(rows, bottom[0] + margin + 1) - y, rows);
    return {
      x: Math.min(x, columns - width),
      y: Math.min(y, rows - height),
      width,
      height,
    };
  };

  /** 当て布の範囲にあるつなぎを順に渡す */
  const forEachLinkIn = (rect: Rect, visit: (link: number) => void) => {
    for (let i = 0; i < links; i++) {
      const x = from[i] % stride;
      const y = Math.floor(from[i] / stride);
      if (
        x >= rect.x - 2 &&
        x <= rect.x + rect.width + 1 &&
        y >= rect.y - 2 &&
        y <= rect.y + rect.height + 1
      ) {
        visit(i);
      }
    }
  };

  const mend = (job: Repair, dt: number) => {
    const { rect } = job;
    job.time += dt;
    const laid = Math.min(
      rect.width,
      Math.floor(((job.time - 0.35) / 0.7) * rect.width)
    );
    while (job.laid < laid) {
      const x = rect.x + job.laid++;
      thickenColumn(x, rect);
      patches.lay(job.id, { ...rect, x, width: 1 });
      for (let y = rect.y; y < rect.y + rect.height; y++)
        torn[cellAt(x, y)] = 0;
      changed = true;
    }
    if (job.laid < rect.width) return;
    if (!job.closing) {
      job.closing = true;
      forEachLinkIn(rect, (i) => {
        if (state[i] === CUT) state[i] = 0.02;
      });
    }

    const total = patches.seamLength(job.id);
    job.sewn = Math.min(total, job.sewn + dt * Math.max(46, total / 5));
    patches.sew(job.id, job.sewn);
    changed = true;

    const done = job.sewn >= total;
    const closed = Math.min(1, job.sewn / (total * 0.3)) ** 2;
    forEachLinkIn(rect, (i) => {
      if (state[i] > CUT && state[i] < SEWN) {
        state[i] = done ? SEWN : Math.min(0.999, Math.max(state[i], closed));
      }
      // 縫った所は、前より裂けにくくなる
      if (done && strength[i] < 0.6) {
        strength[i] = Math.min(0.6, strength[i] + 0.1);
      }
    });
    if (!done) return;
    patches.finish(job.id);
    repair = null;
    quiet = idle = 0;
    if (++repaired % TURN_EVERY === 0) turned = !turned;
  };

  const history = createHistory({
    columns,
    rows,
    patches,
    pierce(rect) {
      const cx = rect.x + rect.width / 2;
      const cy = rect.y + rect.height / 2;
      for (let y = Math.max(4, rect.y); y < rect.y + rect.height; y++) {
        for (let x = rect.x; x < rect.x + rect.width; x++) {
          const distance = Math.hypot(
            (x + 0.5 - cx) / rect.width,
            (y + 0.5 - cy) / rect.height
          );
          if (distance < 0.22 + Math.random() * 0.14) torn[cellAt(x, y)] = 1;
        }
      }
      loosen();
      changed = true;
    },
    cover(id, rect, x) {
      thickenColumn(x, rect);
      patches.lay(id, { ...rect, x, width: 1 });
      for (let y = rect.y; y < rect.y + rect.height; y++) {
        torn[cellAt(x, y)] = 0;
      }
      changed = true;
    },
    join(rect, rate) {
      forEachLinkIn(rect, (i) => {
        if (state[i] === SEWN) return;
        state[i] =
          rate === 1
            ? SEWN
            : Math.min(0.999, Math.max(0.02, state[i], rate * rate));
      });
      changed = true;
    },
  });

  const tend = (dt: number) => {
    if (repair) return mend(repair, dt);
    quiet += dt;
    if (grab || quiet < 0.7) return;
    const rect = findHole();
    if (rect) {
      const id = patches.cut(rect);
      repair = { id, rect, time: 0, laid: 0, closing: false, sewn: 0 };
      return;
    }
    idle += dt;
    if (idle < 3.5) return;
    wear();
    quiet = idle = 0;
  };

  const updateNormals = () => {
    for (let y = 0; y <= rows; y++) {
      for (let x = 0; x <= columns; x++) {
        const l = at(Math.max(0, x - 1), y) * 3;
        const r = at(Math.min(columns, x + 1), y) * 3;
        const u = at(x, Math.max(0, y - 1)) * 3;
        const d = at(x, Math.min(rows, y + 1)) * 3;
        const ax = position[r] - position[l];
        const ay = position[r + 1] - position[l + 1];
        const az = position[r + 2] - position[l + 2];
        const bx = position[d] - position[u];
        const by = position[d + 1] - position[u + 1];
        const bz = position[d + 2] - position[u + 2];
        const nx = ay * bz - az * by;
        const ny = az * bx - ax * bz;
        const nz = ax * by - ay * bx;
        const size = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        const k = at(x, y) * 3;
        normal[k] = nx / size;
        normal[k + 1] = ny / size;
        normal[k + 2] = nz / size;
      }
    }
  };

  return {
    columns,
    rows,
    cell,
    position,
    normal,
    torn,
    patches,
    /** 記録をたどり終えていれば true */
    get mended() {
      return history.done;
    },
    /** 記録をたどる動きを飛ばす */
    skip: () => history.finish(),
    /** 1 コマ進める */
    step() {
      time += FRAME;
      blow();
      for (let i = 0; i < STEPS; i++) {
        move(FRAME / STEPS);
        if (grab) follow(grab);
        solve(i);
        tighten();
        rub();
      }
      if (history.done) tend(FRAME);
      else history.step(FRAME);
      updateNormals();
    },
    /** 継ぎ当てか破れが変わっていれば true を返し、印を下ろす */
    takeChanged() {
      const result = changed;
      changed = false;
      return result;
    },
    get turned() {
      return turned;
    },
    get needle(): Needle | null {
      if (!repair?.sewn) return null;
      const { id, sewn } = repair;
      return {
        sewn,
        tip: patches.needleAt(id, sewn),
        knot: patches.needleAt(id, Math.max(0, sewn - 4)),
      };
    },
    /** 布の上の位置。lift は表の側へ浮かせる長さ */
    pointAt(u: number, v: number, lift: number) {
      const x = Math.min(columns - 1e-3, Math.max(0, u));
      const y = Math.min(rows - 1e-3, Math.max(0, v));
      const i = at(Math.floor(x), Math.floor(y));
      const [fx, fy] = [x % 1, y % 1];
      const corners = [
        [i, (1 - fx) * (1 - fy)],
        [i + 1, fx * (1 - fy)],
        [i + stride, (1 - fx) * fy],
        [i + stride + 1, fx * fy],
      ];
      return [0, 1, 2].map((axis) =>
        corners.reduce(
          (sum, [corner, weight]) =>
            sum +
            (position[corner * 3 + axis] + normal[corner * 3 + axis] * lift) *
              weight,
          0
        )
      ) as [number, number, number];
    },
    hold(x: number, y: number) {
      const points: Grab["points"] = [];
      for (let index = stride; index < count; index++) {
        const dx = position[index * 3] - x;
        const dy = position[index * 3 + 1] - y;
        const distance = Math.hypot(dx, dy) / cell;
        if (distance > GRAB_REACH) continue;
        const weight = 0.5 * (1 - distance / 2.8) + 0.2;
        points.push({ index, dx, dy, weight });
      }
      if (!points.length) return;
      const nearest = points.reduce((a, b) => (a.weight > b.weight ? a : b));
      grab = {
        points,
        x,
        y,
        column: nearest.index % stride,
        row: Math.floor(nearest.index / stride),
        cuts: 0,
        strain: 0,
      };
    },
    pull(x: number, y: number) {
      if (!grab) return;
      grab.x = x;
      grab.y = y;
    },
    release() {
      if (!grab) return;
      grab = null;
      quiet = idle = 0;
      loosen();
    },
  };
};

export type Cloth = ReturnType<typeof createCloth>;
