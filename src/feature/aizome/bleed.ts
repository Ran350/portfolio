import { createProgram } from "./renderer";
import { NOISE } from "./shaders";

/** にじみが広がる半径 (CSS px) と、消えるまでの秒数 */
const RADIUS = 50;
export const BLEED_SECONDS = 6;

/** 1 つのにじみを描く正方形の一辺 (CSS px)。輪郭の乱れも収まる大きさにする */
export const BLEED_SIZE = 220;

const SCALE = 2;

const BLEED = `#version 300 es
precision highp float;
precision highp int;
#define S smoothstep
uniform vec2 uOrigin;  // 正方形の左上のページ内での位置 (CSS px)
uniform float uAge;    // にじみ始めてからの秒数
uniform float uSeed;
out vec4 color;

const float RADIUS = ${RADIUS.toFixed(1)};
const float LIFE = ${BLEED_SECONDS.toFixed(1)};
const float DENSITY = .08;  // 上の文字が読めるよう、白に近い藍にとどめる
const vec3 CLOTH = vec3(.987, .983, .973);
${NOISE}
void main() {
  vec2 local = vec2(gl_FragCoord.x, ${(BLEED_SIZE * SCALE).toFixed(1)} - gl_FragCoord.y) / ${SCALE.toFixed(1)};
  vec2 P = uOrigin + local;

  // 布目に沿って、染まり方と輪郭を少し乱す
  vec2 i = floor(P / 2.), q = fract(P / 2.) - .5;
  bool warp = mod(i.x + i.y, 2.) < .5;
  float thread = hash(warp ? vec2(i.x, 8.) : vec2(i.y, 9.)) - .5;
  float relief = .5 - 2. * dot(q, q);

  float grow = 1. - exp(-uAge * 1.5), r = RADIUS * (.10 + .90 * grow);
  float l = length(local - ${(BLEED_SIZE / 2).toFixed(1)})
    + (fbm(P / (RADIUS * .34) + uSeed) - .5) * RADIUS * .75 * grow
    + (fbm(P / 9.) - .5) * 9. * grow + thread * 7. * grow;
  float body = S(r + 5., r - RADIUS * .30, l) * (1.05 - .35 * grow) * (.85 + .3 * fbm(P / 40. + 5.));
  float edge = (l - r + 5.) / 6.;
  float ring = exp(-edge * edge) * .42 * S(.25, .85, grow);
  float fade = S(LIFE, LIFE * .45, uAge) * S(0., .2, uAge);
  float dye = max(DENSITY * fade * (body + ring) * (.85 + .35 * relief + .4 * thread), 0.);

  // 染まり始めは緑みを帯び、空気に触れて藍になる
  vec3 ink = mix(vec3(2.5, .98, .55), vec3(.9, .42, 1.7), exp(-uAge * uAge / 1.2));
  vec3 stained = exp(-dye * ink);
  float alpha = 1. - min(stained.r, min(stained.g, stained.b));
  color = vec4(max(stained - (1. - alpha), 0.) * CLOTH, alpha);
}`;

/** 画面には出さない 1 枚の canvas で描き、それぞれのにじみへ写す */
export const createBleedRenderer = () => {
  const source = document.createElement("canvas");
  source.width = source.height = BLEED_SIZE * SCALE;
  const gl = source.getContext("webgl2", { antialias: false, depth: false });
  if (!gl) return null;
  const bleed = createProgram(gl, BLEED);
  if (!bleed) return null;
  gl.bindVertexArray(gl.createVertexArray());
  gl.useProgram(bleed.program);
  gl.viewport(0, 0, source.width, source.height);

  return {
    /** にじみを置く canvas を作る。x, y は中心 */
    create(x: number, y: number) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = BLEED_SIZE * SCALE;
      const left = Math.round(x - BLEED_SIZE / 2);
      const top = Math.round(y - BLEED_SIZE / 2);
      Object.assign(canvas.style, {
        position: "absolute",
        left: `${left}px`,
        top: `${top}px`,
        width: `${BLEED_SIZE}px`,
        height: `${BLEED_SIZE}px`,
      });
      return { canvas, left, top, seed: Math.random() * 100 };
    },
    draw(
      { canvas, left, top, seed }: ReturnType<typeof this.create>,
      age: number
    ) {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      gl.uniform2f(bleed.uniform("uOrigin"), left, top);
      gl.uniform1f(bleed.uniform("uAge"), age);
      gl.uniform1f(bleed.uniform("uSeed"), seed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(source, 0, 0);
    },
    dispose() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
};
