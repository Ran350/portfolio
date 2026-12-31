import { createProgram } from "../aizome/renderer";
import { Cloth, Needle } from "./cloth";
import { MAX_PATCHES, PATCH_TEXELS, STITCH } from "./patches";
import { CLOTH, CLOTH_VERTEX, LINE, LINE_VERTEX } from "./shaders";
import { createThread } from "./thread";

const WALL = [0.925, 0.91, 0.868] as const;
const COTTON = [0.955, 0.94, 0.89] as const;
const STEEL = [0.8, 0.83, 0.87] as const;
/** これを超える大画面では等倍で描く */
const MAX_PIXELS = 6_000_000;

type Point = [x: number, y: number, z: number];

/** 折れ線を、幅のある帯にする */
const ribbon = (points: Point[], width: (rate: number) => number) =>
  new Float32Array(
    points.flatMap(([x, y, z], i) => {
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(points.length - 1, i + 1)];
      const size = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const half = width(i / (points.length - 1)) / size;
      const nx = (a[1] - b[1]) * half;
      const ny = (b[0] - a[0]) * half;
      return [x + nx, y + ny, z, x - nx, y - ny, z];
    })
  );

export const createRenderer = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true });
  const weave = gl && createProgram(gl, CLOTH, CLOTH_VERTEX);
  const line = gl && createProgram(gl, LINE, LINE_VERTEX);
  if (!gl || !weave || !line) return null;

  const clothArray = gl.createVertexArray();
  const lineArray = gl.createVertexArray();
  const [positions, normals, cells, indices, lines] = Array.from(
    { length: 5 },
    () => gl.createBuffer()
  );
  const attribute = (index: number, buffer: WebGLBuffer, size: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, 0, 0);
  };
  gl.bindVertexArray(clothArray);
  attribute(0, positions, 3);
  attribute(1, normals, 3);
  attribute(2, cells, 2);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bindVertexArray(lineArray);
  attribute(0, lines, 3);

  const createTexture = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  };
  const cellTexture = createTexture();
  const patchTexture = createTexture();
  const thread = createThread();

  gl.clearColor(...WALL, 1);
  gl.frontFace(gl.CW);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  let size = { width: 0, height: 0, x: 0, y: 0 };
  let texels = new Uint8Array();
  let triangles = 0;

  const place = ({ uniform }: typeof weave, turn: number) => {
    gl.uniform2f(uniform("uSize"), size.width, size.height);
    gl.uniform2f(uniform("uOrigin"), size.x, size.y);
    gl.uniform1f(uniform("uTurn"), turn);
  };

  const drawRibbon = (points: Float32Array, color: readonly number[]) => {
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW);
    gl.uniform3fv(line.uniform("uColor"), color);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, points.length / 3);
  };

  const drawNeedle = (cloth: Cloth, needle: Needle, turn: number) => {
    const { sewn, tip, knot } = needle;
    const phase = (sewn / STITCH) * Math.PI;
    const dip = Math.sin(phase);
    const eye = cloth.pointAt(
      tip.x - tip.dx * 2.6,
      tip.y - tip.dy * 2.6,
      2 - dip * 3
    );
    const point = cloth.pointAt(
      tip.x + tip.dx * 1.6,
      tip.y + tip.dy * 1.6,
      3 + dip * 4
    );
    const slack = thread.step(cloth.pointAt(knot.x, knot.y, 1.2), eye);
    const middle = eye.map((v, i) => (v * 2 + point[i]) / 3) as Point;

    gl.useProgram(line.program);
    gl.bindVertexArray(lineArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, lines);
    place(line, turn);
    drawRibbon(
      ribbon(slack, () => 0.95),
      COTTON
    );
    drawRibbon(
      ribbon([eye, middle, point], (rate) => [0.8, 1.3, 0.15][rate * 2]),
      STEEL
    );
  };

  return {
    /** 布を置く場所と大きさを合わせる */
    resize(width: number, height: number, cloth: Cloth) {
      const dpr = Math.min(devicePixelRatio, 2);
      const ratio = width * height * dpr * dpr > MAX_PIXELS ? 1 : dpr;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);

      const { columns, rows, cell } = cloth;
      size = {
        width,
        height,
        x: (width - columns * cell) / 2,
        y: (height - rows * cell) * 0.4,
      };
      texels = new Uint8Array(columns * rows * 4);
      thread.drop();

      const stride = columns + 1;
      const grid = Float32Array.from(
        { length: stride * (rows + 1) * 2 },
        (_, i) => {
          const point = Math.floor(i / 2);
          return i % 2 ? Math.floor(point / stride) : point % stride;
        }
      );
      const faces = Array.from({ length: columns * rows }, (_, i) => {
        const a = Math.floor(i / columns) * stride + (i % columns);
        const c = a + stride;
        return [a, c, a + 1, a + 1, c, c + 1];
      }).flat();
      triangles = faces.length;
      gl.bindVertexArray(clothArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, cells);
      gl.bufferData(gl.ARRAY_BUFFER, grid, gl.STATIC_DRAW);
      gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        new Uint16Array(faces),
        gl.STATIC_DRAW
      );
      return size;
    },
    draw(cloth: Cloth, turn: number) {
      if (cloth.takeChanged()) {
        for (let i = 0; i < cloth.torn.length; i++) {
          texels[i * 4] = cloth.patches.top[i] & 255;
          texels[i * 4 + 2] = cloth.patches.top[i] >> 8;
          texels[i * 4 + 1] = cloth.torn[i] * 255;
        }
        gl.bindTexture(gl.TEXTURE_2D, cellTexture);
        gl.texImage2D(
          ...([
            gl.TEXTURE_2D,
            0,
            gl.RGBA8,
            cloth.columns,
            cloth.rows,
            0,
          ] as const),
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          texels
        );
        gl.bindTexture(gl.TEXTURE_2D, patchTexture);
        gl.texImage2D(
          ...([
            gl.TEXTURE_2D,
            0,
            gl.RGBA32F,
            PATCH_TEXELS,
            MAX_PATCHES,
            0,
          ] as const),
          gl.RGBA,
          gl.FLOAT,
          cloth.patches.texels
        );
      }

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(weave.program);
      gl.bindVertexArray(clothArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, positions);
      gl.bufferData(gl.ARRAY_BUFFER, cloth.position, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, normals);
      gl.bufferData(gl.ARRAY_BUFFER, cloth.normal, gl.DYNAMIC_DRAW);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, patchTexture);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, cellTexture);
      gl.uniform1i(weave.uniform("uCells"), 0);
      gl.uniform1i(weave.uniform("uPatches"), 1);
      gl.uniform2f(weave.uniform("uGrid"), cloth.columns, cloth.rows);
      place(weave, turn);

      // 壁に落ちる影。少しずつずらして重ね、ぼかす
      gl.enable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      for (let i = 0; i < 9; i++) {
        const reach = 1.5 + i * 1.1;
        const x = 13 + Math.cos(i * 2.4) * reach;
        const y = 17 + Math.sin(i * 2.4) * reach;
        gl.uniform3f(weave.uniform("uShadow"), x, y, 0.028);
        gl.drawElements(gl.TRIANGLES, triangles, gl.UNSIGNED_SHORT, 0);
      }
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.uniform3f(weave.uniform("uShadow"), 0, 0, 0);
      gl.drawElements(gl.TRIANGLES, triangles, gl.UNSIGNED_SHORT, 0);

      if (cloth.needle) drawNeedle(cloth, cloth.needle, turn);
      else thread.drop();
    },
    dispose() {
      for (const buffer of [positions, normals, cells, indices, lines]) {
        gl.deleteBuffer(buffer);
      }
      gl.deleteTexture(cellTexture);
      gl.deleteTexture(patchTexture);
      gl.deleteVertexArray(clothArray);
      gl.deleteVertexArray(lineArray);
      gl.deleteProgram(weave.program);
      gl.deleteProgram(line.program);
    },
  };
};
