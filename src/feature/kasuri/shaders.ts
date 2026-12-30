import { NOISE } from "../aizome/shaders";

/** 染め分けた経糸と緯糸を、平織りに組む */
export const WEAVE = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec2 uSize;
uniform float uRatio;
uniform float uFell;
uniform float uWoven;
uniform float uShuttle;
uniform vec3 uTouch;
uniform sampler2D uPatterns;
out vec4 color;

/** 糸 1 本の太さ (CSS px) */
const float THREAD = 3.;
/** 糸のずれの大きさ (CSS px)。経糸は張ってから織るので、緯糸より大きくずれる */
const float WARP_SLIP = 8.8, WEFT_SLIP = 7.2;
/** 括った端に染料がしみ込む幅 (CSS px) */
const float SEEP = 2.4;
const vec3 COTTON = vec3(.985, .972, .94);
const vec3 LOOM = vec3(.905, .895, .865);
const vec3 INDIGO = vec3(2.5, .98, .55);

${NOISE}
float undyed(float x, float y) {
  ivec2 size = textureSize(uPatterns, 0);
  ivec2 cell = ivec2(floor(vec2(x - uSize.x * .5, y) / (2. * THREAD)));
  cell.x += size.x / 2;
  return texelFetch(uPatterns, ((cell % size) + size) % size, 0).r;
}
float slip(float i, float seed) {
  return hash(vec2(i, seed)) - .5 + .8 * (noise(vec2(i * .13, seed + 4.)) - .5);
}
vec3 dye(float density) { return COTTON * exp(-density * INDIGO); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uRatio - gl_FragCoord.y) / uRatio;
  // 織り始めから測った長さ。織り進むと布ごと下へ送られる
  float y = uWoven * 2. * THREAD - (p.y - uFell);
  float warp = floor(p.x / THREAD), weft = floor(y / THREAD);
  vec2 q = fract(vec2(p.x, y) / THREAD) - .5;

  // 触れたところの糸を引く
  vec2 away = p - uTouch.xy;
  float pull = uTouch.z * exp(-dot(away, away) / 2600.);
  float warpY = y + slip(warp, 3.) * WARP_SLIP
              + pull * 26. * (hash(vec2(warp, 5.)) - .3);
  float weftX = p.x + slip(weft, 11.) * WEFT_SLIP
              + pull * 22. * (hash(vec2(weft, 6.)) - .3);
  float warpX = (warp + .5) * THREAD, weftY = (weft + .5) * THREAD;
  float warpWhite = (undyed(warpX, warpY - SEEP) + undyed(warpX, warpY) * 2.
                   + undyed(warpX, warpY + SEEP)) / 4.;

  float last = floor(uWoven * 2. + .001);
  bool woven = weft < last || (weft == last && p.x < uShuttle * uSize.x);
  vec3 c;
  if (woven) {
    bool warpOver = mod(warp + weft, 2.) < .5;
    float weftWhite = (undyed(weftX - SEEP, weftY) + undyed(weftX, weftY) * 2.
                     + undyed(weftX + SEEP, weftY)) / 4.;
    float white = warpOver ? warpWhite : weftWhite;
    vec2 t = warpOver ? q : q.yx;
    float thread = warpOver ? hash(vec2(warp, 21.)) : hash(vec2(weft, 22.));
    float slub = warpOver ? noise(vec2(warp * 3.7, y * .05))
                          : noise(vec2(p.x * .05, weft * 3.7));
    float round = sqrt(max(1. - pow(abs(t.x) / .52, 2.), 0.))
                * (.62 + .38 * cos(t.y * 2.7));
    float density = mix(1.05 + .55 * thread + .5 * slub, .02, white)
                  + .1 * noise(p / 60.) * (1. - white);
    c = dye(density) * (.62 + .46 * round)
      + (1. - white) * vec3(.012, .02, .03) * round;
    c *= .97 + .06 * hash(gl_FragCoord.xy);
  } else {
    float x = abs(q.x);
    float round = sqrt(max(1. - pow(x / .36, 2.), 0.));
    float density = mix(1.35 + .5 * hash(vec2(warp, 21.)), .02, warpWhite);
    vec3 gap = LOOM * (.93 - .1 * exp(-(uFell - p.y) / 16.));
    c = mix(gap, dye(density) * (.66 + .42 * round),
            1. - smoothstep(.24, .36, x));
  }
  c *= 1. - .22 * exp(-abs(p.y - uFell) / 3.);
  color = vec4(c, 1.);
}`;
