import { FIXES, Patches, Rect, rectOf, seamLength } from "./patches";

/** 穴をあける間隔の元になる秒数。件数が増えても長くしない */
const DURATION = 10;
/** 始まるまでの間 */
const PAUSE = 2.3;
/** 穴があいてから布が当たるまで、布が載るまで、縫い終えるまでの秒数 */
const OPEN = 0.35;
const LAY = 0.25;
const SEW = 0.6;

type Target = {
  columns: number;
  rows: number;
  patches: Patches;
  /** 穴をあける */
  pierce(rect: Rect): void;
  /** 当て布の 1 列を重ね、その下の穴をふさぐ */
  cover(id: number, rect: Rect, x: number): void;
  /** 切れたつなぎを、縫った割合だけ戻す */
  join(rect: Rect, rate: number): void;
};

type Job = {
  index: number;
  rect: Rect;
  time: number;
  id: number;
  laid: number;
};

/** 直した記録を順にたどり、穴があいては当て布で塞がる */
export const createHistory = (target: Target) => {
  const { columns, rows, patches } = target;
  let jobs: Job[] = [];
  let next = 0;
  let wait = PAUSE;

  const open = () => {
    const index = next++;
    const rect = rectOf(FIXES[index], columns, rows);
    target.pierce(rect);
    jobs.push({ index, rect, time: 0, id: 0, laid: 0 });
  };

  /** 1 件を進める。縫い終えたら true */
  const work = (job: Job, dt: number) => {
    const { rect } = job;
    job.time += dt;
    if (job.time < OPEN) return false;
    job.id ||= patches.add(rect, FIXES[job.index]);
    const laid = Math.min(
      rect.width,
      Math.ceil(((job.time - OPEN) / LAY) * rect.width)
    );
    while (job.laid < laid) {
      target.cover(job.id, rect, rect.x + job.laid++);
    }
    const rate = Math.min(1, Math.max(0, (job.time - OPEN - LAY) / SEW));
    patches.sew(job.id, rate * seamLength(rect));
    if (job.laid === rect.width) target.join(rect, rate);
    if (rate < 1) return false;
    patches.finish(job.id);
    return true;
  };

  return {
    get done() {
      return next === FIXES.length && !jobs.length;
    },
    step(dt: number) {
      wait -= dt;
      while (wait <= 0 && next < FIXES.length) {
        open();
        // はじめはゆっくり、だんだん速く
        wait += Math.max(DURATION / FIXES.length, 0.9 * 0.86 ** next);
      }
      jobs = jobs.filter((job) => !work(job, dt));
    },
    /** 動きを見せずに、今の布にする */
    finish() {
      while (next < FIXES.length) open();
      for (const job of jobs) work(job, OPEN + LAY + SEW);
      jobs = [];
    },
  };
};
