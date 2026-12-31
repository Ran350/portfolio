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

/** 1 マスの糸の本数と、並縫いの目の間隔 (マス) */
const float THREADS = 4., STITCH = 2.;
const vec3 COTTON = vec3(.965, .95, .905);
const vec3 INDIGO = vec3(2.45, 1.12, .47);
const vec3 SASHIKO = vec3(.97, .955, .905);
const vec3 NAVY = vec3(.14, .22, .34);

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

/** 麻の葉。三角の格子と、各三角の角から中心への線 */
bool asanoha(vec2 l) {
  vec2 a = l / 3.2;
  a = vec2(a.x - a.y * .57735, a.y * 1.1547);
  vec2 f = fract(a);
  vec3 b = f.x + f.y < 1. ? vec3(1. - f.x - f.y, f.x, f.y)
                          : vec3(f.x + f.y - 1., 1. - f.y, 1. - f.x);
  float edge = min(b.x, min(b.y, b.z));
  float ray = min(min(
    abs(b.x - b.y) + step(min(b.x, b.y), b.z),
    abs(b.y - b.z) + step(min(b.y, b.z), b.x)),
    abs(b.z - b.x) + step(min(b.z, b.x), b.y));
  return edge < .06 || ray < .09;
}

/** 当て布の柄。藍の濃さに掛ける割合を返す */
float pattern(vec2 l, float kind, float variant) {
  vec2 q = floor(l * 2.);
  if (kind < .30) return 1.;                              // 無地
  if (kind < .48) {                                       // 縞
    float w = variant < .33 ? 3. : variant < .66 ? 6. : 11.;
    float m = mod(q.x, w);
    return m < max(1., floor(w * .3)) || (w > 8. && m == 6.) ? .38 : 1.;
  }
  if (kind < .60) {                                       // 格子
    float w = variant < .5 ? 6. : 10.;
    bool a = mod(q.x, w) < w * .4, b = mod(q.y, w) < w * .4;
    return a && b ? .3 : a || b ? .62 : 1.08;
  }
  if (kind < .68) {                                       // 三崩し
    vec2 g = floor(q / 6.);
    float u = mod(g.x + g.y, 2.) < 1. ? q.x : q.y;
    return mod(u, 2.) < 1. ? .4 : 1.;
  }
  if (kind >= .86) return asanoha(l) ? .2 : 1.;           // 型染の麻の葉
  // 絣: 十字、蚊、井桁
  float P = variant < .4 ? 7. : variant < .7 ? 4. : 11.;
  float shift = mod(floor(q.y / P), 2.) * floor(P / 2.);
  vec2 m = mod(q + vec2(shift, 0.), P);
  bool on = variant < .4
    ? (m.x == 2. && m.y > 0. && m.y < 4.) || (m.y == 2. && m.x > 0. && m.x < 4.)
    : variant < .7 ? m.x < 1. && m.y < 2.
    : ((m.x == 2. || m.x == 5.) && m.y > 0. && m.y < 7.)
      || ((m.y == 2. || m.y == 5.) && m.x > 0. && m.x < 7.);
  return on ? .12 : 1.;
}

/**
 * 並縫い。l は当て布の中の位置。裏からは、表の目の間が糸になる。
 * x: 糸、y: 布のくぼみ
 */
vec2 runningStitch(vec2 l, vec2 size, float pitch, bool across, float sewn,
                   bool back, float seed) {
  float a = across ? l.x : l.y, b = across ? l.y : l.x;
  float len = across ? size.x : size.y, side = across ? size.y : size.x;
  float count = max(1., floor(side / pitch));
  float margin = (side - count * pitch) * .5;
  float row = floor((b - margin) / pitch);
  if (row < 0. || row >= count) return vec2(0.);
  float along = mod(row, 2.) > .5 ? len - a : a;
  if (row * len + along >= sewn) return vec2(0.);
  float off = b - margin - (row + .5) * pitch
            + (noise(vec2(a * .35, row + seed)) - .5) * .35;
  float phase = fract(a / STITCH + hash(vec2(row, seed)) + (back ? .5 : 0.));
  float d = length(vec2(max(abs(phase - .5) - .3, 0.) * STITCH, off));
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
  vec3 seam = texelFetch(uPatches, ivec2(2, id), 0).xyz;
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
    density *= pattern(l, look.y, look.z);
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

  // 当て布の並縫い。縁は縫わずに残す
  vec2 stitch = patched && !torn && edge > .45
    ? runningStitch(l, rect.zw, look.w, seam.y > .5, seam.x, back, seed)
    : vec2(0.);

  vec3 n = normalize(vNormal) * (back ? -1. : 1.);
  float light = dot(n, normalize(vec3(-.55, -.62, .62)));
  cloth *= (1. - .22 * stitch.y) * (.5 + .72 * clamp(light * .75 + .32, 0., 1.3));
  cloth += pow(1. - abs(n.z), 3.) * vec3(.03, .05, .07);
  vec3 yarn = seam.z > .5 ? SASHIKO : NAVY;
  vec3 cotton = yarn * (.8 + .24 * clamp(light + .2, 0., 1.))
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
