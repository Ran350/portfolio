import { NOISE } from "../aizome/shaders";

/** 布の中心を軸に裏返し、手前ほど大きく映す */
const PROJECT = `uniform vec2 uSize;
uniform float uTurn;
vec3 turn(vec3 v) {
  float a = uTurn * 3.14159265, c = cos(a), s = sin(a);
  return vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s);
}
vec4 project(vec3 p, float bias) {
  vec2 at = (p.xy - uSize * .5) / (1. - p.z / 1100.) / (uSize * .5);
  return vec4(at.x, -at.y, -p.z / 1200. - bias, 1.);
}
`;

export const CLOTH_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aCell;
${PROJECT}
uniform vec2 uOrigin;
uniform vec3 uShadow;
out vec3 vNormal;
out vec2 vCell;
void main() {
  vec3 middle = vec3(uSize.x * .5, 0., 0.);
  vec3 p = turn(aPosition + vec3(uOrigin, 0.) - middle) + middle;
  // 影は、平らな壁にずらして落とす
  if (uShadow.z > 0.) p = vec3(p.xy + uShadow.xy, 0.);
  vNormal = turn(aNormal);
  vCell = aCell;
  gl_Position = project(p, 0.);
}`;

export const CLOTH = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec3 vNormal;
in vec2 vCell;
uniform vec2 uGrid;
uniform vec3 uShadow;
uniform sampler2D uCells;
uniform sampler2D uPatches;
out vec4 color;

/** 1 マスの糸の本数と、刺し子の目の長さ (マス) */
const float THREADS = 4., STITCH = 2.;
const vec3 COTTON = vec3(.965, .95, .905);
const vec3 INDIGO = vec3(2.45, 1.12, .47);
const vec3 SASHIKO = vec3(.97, .955, .905);

${NOISE}
/** r と b: 一番上の継ぎ当ての番号、g: 破れていれば 1 */
vec4 cellAt(ivec2 c) {
  return texelFetch(uCells, clamp(c, ivec2(0), ivec2(uGrid) - 1), 0);
}
bool isTorn(ivec2 c) { return cellAt(c).g > .5; }
int patchAt(ivec2 c) {
  vec2 id = floor(cellAt(c).rb * 255. + .5);
  return int(id.x + id.y * 256.);
}

/** 1 列の刺し子。a は列に沿った位置、b は列からの距離。x: 糸、y: 布のくぼみ */
vec2 sashiko(float a, float b, float line, float bits, bool back, float seed) {
  float index = floor(a / STITCH);
  // 列ごとの 1 ビットで、表と裏のどちらから縫い始めるかが決まる
  int start = (int(bits) >> int(mod(line, 24.))) & 1;
  bool front = mod(index + float(start), 2.) < .5;
  if (front == back) return vec2(0.);
  float along = max(abs(fract(a / STITCH) - .5) * STITCH - .72, 0.);
  float sway = (hash(vec2(index + seed, line + seed)) - .5) * .16;
  float d = length(vec2(along, b + sway));
  return vec2(smoothstep(.175, .105, d), smoothstep(.55, .15, d));
}

void main() {
  ivec2 c = ivec2(floor(vCell));
  vec2 f = fract(vCell), t = vCell * THREADS;
  int id = patchAt(c);
  bool torn = isTorn(c);
  if (torn) {
    // 破れたマスには、切れ残った糸だけが渡る
    vec2 e = abs(fract(t) - .5);
    bool warp = e.x < .34 && hash(vec2(floor(t.x), floor(vCell.y / 9.) + 3.)) > .8;
    bool weft = e.y < .34 && hash(vec2(floor(t.y), floor(vCell.x / 9.) + 7.)) > .7;
    if (!warp && !weft) discard;
  } else {
    // 穴の縁をほつれさせる
    float rim = 1.;
    if (isTorn(c + ivec2(1, 0))) rim = min(rim, 1. - f.x);
    if (isTorn(c - ivec2(1, 0))) rim = min(rim, f.x);
    if (isTorn(c + ivec2(0, 1))) rim = min(rim, 1. - f.y);
    if (isTorn(c - ivec2(0, 1))) rim = min(rim, f.y);
    float fray = max(hash(vec2(floor(t.x), c.y)), hash(vec2(floor(t.y), c.x + 50)));
    if (rim < .75 * fray * fray) discard;
  }
  if (uShadow.z > 0.) { color = vec4(.17, .17, .2, uShadow.z); return; }

  vec4 rect = texelFetch(uPatches, ivec2(0, id), 0);
  vec4 look = texelFetch(uPatches, ivec2(1, id), 0);
  float sewn = texelFetch(uPatches, ivec2(2, id), 0).x;
  vec2 l = vCell - rect.xy, toEdge = min(l, rect.zw - l);
  float edge = min(toEdge.x, toEdge.y), seed = float(id);
  bool back = !gl_FrontFacing, patched = id > 0;

  // 糸ごとの濃淡、にじみ、縁の色落ち
  vec2 px = fwidth(t);
  float detail = clamp(1.4 - max(px.x, px.y) * 1.2, 0., 1.);
  bool over = mod(floor(t.x) + floor(t.y), 2.) < .5;
  float thread = over ? hash(vec2(floor(t.x), seed)) : hash(vec2(floor(t.y), seed + 60.));
  float density = look.x * (.86 + .28 * noise(vCell * .16 + seed * 7.))
                + (thread - .5) * .42 * detail;
  if (patched) {
    density *= 1. - .3 * smoothstep(.5, 0., edge) * noise(vCell * 3.);
    // 半分ほどの継ぎ当ては、縞か格子にする
    float gap = look.w > .8 ? 6. : 4.;
    bool stripe = look.w > .55 && mod(floor(l.x * 2. + .5), gap) < 1.;
    bool check = look.w > .72 && mod(floor(l.y * 2. + .5), gap) < 1.;
    if (stripe || check) density *= .42;
  }
  density = max(density, .03) * (torn ? .12 : 1.) * (back ? .82 : 1.);
  vec3 cloth = COTTON * exp(-density * INDIGO);
  float across = (over ? fract(t.x) : fract(t.y)) - .5;
  cloth *= mix(.93, .72 + .36 * sqrt(max(0., 1. - across * across * 3.6)), detail);

  // 上に重なる布が落とす影と、縁の折り返し
  float shade = 0.;
  if (patchAt(c - ivec2(1, 0)) > id) shade = max(shade, .5 * smoothstep(.6, 0., f.x));
  if (patchAt(c - ivec2(0, 1)) > id) shade = max(shade, .5 * smoothstep(.6, 0., f.y));
  if (patchAt(c + ivec2(1, 0)) > id) shade = max(shade, .28 * smoothstep(.4, 1., f.x));
  if (patchAt(c + ivec2(0, 1)) > id) shade = max(shade, .28 * smoothstep(.4, 1., f.y));
  cloth *= 1. - shade;
  if (patched) cloth *= 1. + .1 * smoothstep(.22, .05, abs(edge - .16));

  // 刺し子。横の列を往復したあと、縦の列を往復する
  vec2 stitch = vec2(0.);
  if (patched && !torn) {
    vec2 line = floor(l / STITCH + .5), off = l - line * STITCH;
    float along = mod(line.y, 2.) > .5 ? rect.z - l.x : l.x;
    if (line.y * rect.z + along < sewn)
      stitch = sashiko(l.x, off.y, line.y, look.y, back, seed);
    along = mod(line.x, 2.) > .5 ? rect.w - l.y : l.y;
    if ((rect.w / STITCH + 1.) * rect.z + line.x * rect.w + along < sewn)
      stitch = max(stitch, sashiko(l.y, off.x, line.x, look.z, back, seed + 90.));
  }

  vec3 n = normalize(vNormal) * (back ? -1. : 1.);
  float light = dot(n, normalize(vec3(-.55, -.62, .62)));
  cloth *= (1. - .22 * stitch.y) * (.5 + .72 * clamp(light * .75 + .32, 0., 1.3));
  cloth += pow(1. - abs(n.z), 3.) * vec3(.03, .05, .07);
  vec3 cotton = SASHIKO * (.8 + .24 * clamp(light + .2, 0., 1.))
              * (.93 + .07 * hash(floor(vCell * 9.)));
  color = vec4(mix(cloth, cotton, stitch.x), 1.);
}`;

export const LINE_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
${PROJECT}
uniform vec2 uOrigin;
void main() {
  vec3 middle = vec3(uSize.x * .5, 0., 0.);
  gl_Position = project(turn(aPosition + vec3(uOrigin, 0.) - middle) + middle, .0012);
}`;

export const LINE = `#version 300 es
precision highp float;
uniform vec3 uColor;
out vec4 color;
void main() { color = vec4(uColor, 1.); }`;
