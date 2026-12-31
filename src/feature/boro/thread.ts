type Point = [x: number, y: number, z: number];

const COUNT = 26;
const LENGTH = 78;

/** 針から垂れる糸。両端を留めて、間をたるませる */
export const createThread = () => {
  const position = new Float32Array(COUNT * 3);
  const previous = new Float32Array(COUNT * 3);
  let hanging = false;

  return {
    drop() {
      hanging = false;
    },
    step(start: Point, end: Point): Point[] {
      if (!hanging) {
        for (let i = 0; i < COUNT * 3; i++) {
          const rate = Math.floor(i / 3) / (COUNT - 1);
          position[i] = start[i % 3] + (end[i % 3] - start[i % 3]) * rate;
        }
        previous.set(position);
        hanging = true;
      }
      const h = 1 / 240;
      const segment = LENGTH / (COUNT - 1);
      for (let step = 0; step < 4; step++) {
        for (let i = 3; i < (COUNT - 1) * 3; i++) {
          const now = position[i];
          const force = [0, 1300, (16 - now) * 30][i % 3];
          position[i] += (now - previous[i]) * 0.985 + force * h * h;
          previous[i] = now;
        }
        for (let pass = 0; pass < 10; pass++) {
          position.set(start, 0);
          position.set(end, (COUNT - 1) * 3);
          for (let p = 0; p < (COUNT - 1) * 3; p += 3) {
            const dx = position[p + 3] - position[p];
            const dy = position[p + 4] - position[p + 1];
            const dz = position[p + 5] - position[p + 2];
            const distance = Math.hypot(dx, dy, dz);
            if (distance <= segment) continue;
            const f = (distance - segment) / distance / 2;
            position[p] += dx * f;
            position[p + 1] += dy * f;
            position[p + 2] += dz * f;
            position[p + 3] -= dx * f;
            position[p + 4] -= dy * f;
            position[p + 5] -= dz * f;
          }
        }
      }
      return Array.from({ length: COUNT }, (_, i) => [
        position[i * 3],
        position[i * 3 + 1],
        position[i * 3 + 2] + 1.5,
      ]);
    },
  };
};
