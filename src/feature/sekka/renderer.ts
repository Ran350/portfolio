import { createProgram } from "../aizome/renderer";
import { PLANE, Shape, View } from "./geometry";
import { SEKKA } from "./shaders";

/** これを超える画面では、画素を間引いて描く */
const MAX_PIXELS = 1_600_000;
/** 円板と玉の半径が、画面の短い辺の半分に占める割合 */
const FILL = 0.94;
/** 平らな布で、画面の短い辺の半分に入る花の数 */
const FLOWERS = 3.1;

export const createRenderer = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  const cloth = gl && createProgram(gl, SEKKA);
  if (!gl || !cloth) return null;

  const { program, uniform } = cloth;
  gl.useProgram(program);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  let half = 0;
  let ratio = 1;

  return {
    /** quality を下げると粗くなり、軽くなる */
    resize(width: number, height: number, quality: number) {
      const dpr = Math.min(devicePixelRatio, 2);
      const fit = Math.sqrt(MAX_PIXELS / (width * height));
      ratio = Math.min(dpr, fit) * quality;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      half = Math.min(width, height) / 2;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniform("uSize"), canvas.width, canvas.height);
      gl.uniform1i(uniform("uSamples"), ratio > 1.4 ? 2 : 4);
    },
    /** 布の上の長さ 1 が、画面で何 px になるか */
    reachOf: (shape: Shape) =>
      shape.kind === PLANE ? half / FLOWERS : half * FILL,
    draw(shape: Shape, view: View, open: number, dips: number[]) {
      const { kind, angle, center, radius, side, far } = shape;
      gl.uniform1f(uniform("uReach"), this.reachOf(shape) * ratio);
      gl.uniform1i(uniform("uKind"), kind);
      gl.uniform3f(uniform("uShape"), angle, center, radius);
      gl.uniform2f(uniform("uSide"), side, far);
      gl.uniformMatrix3fv(uniform("uRotation"), true, view.rotation);
      gl.uniform2f(uniform("uOffset"), view.offset[0], view.offset[1]);
      gl.uniform4f(uniform("uShift"), ...view.shift);
      gl.uniform1f(uniform("uFlipped"), Number(view.flipped));
      gl.uniform1f(uniform("uOpen"), open);
      gl.uniform1fv(uniform("uDip"), dips);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
};
