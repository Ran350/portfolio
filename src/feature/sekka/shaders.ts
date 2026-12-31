import { NOISE } from "../aizome/shaders";

/**
 * 画素ごとに布の位置を求め、鏡映しを繰り返して畳んだ三角の中へ戻す。
 * 染みは三角の中にだけあり、同じ所へ戻る画素はすべて同じ色になる。
 */
export const SEKKA = `#version 300 es
precision highp float;
precision highp int;
/** 画素数、画面の中心から数えた形の半径 (画素) */
uniform vec2 uSize;
uniform float uReach;
uniform int uSamples;
/** 0: 玉、1: 平ら、2: 双曲面 */
uniform int uKind;
/** 花の中心の角度、円の中心と半径 */
uniform vec3 uShape;
/** 花の中心から、直角の角と 60 度の角まで */
uniform vec2 uSide;
uniform mat3 uRotation;
uniform vec2 uOffset;
uniform vec4 uShift;
uniform float uFlipped;
/** 広げた段数 */
uniform float uOpen;
/** 3 つの角と 3 つの辺に浸した量 */
uniform float uDip[6];
out vec4 color;

const vec3 WALL = vec3(.925, .91, .868);
const vec3 COTTON = vec3(.965, .95, .905);
const vec3 INDIGO = vec3(2.45, 1.12, .47);

${NOISE}
vec2 multiply(vec2 a, vec2 b) {
  return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
}
vec2 divide(vec2 a, vec2 b) {
  return vec2(dot(a, b), a.y * b.x - a.x * b.y) / dot(b, b);
}

/** xy: 三角の中の位置、z: 折り返した回数、w: 三角の中での 1 画素の大きさ */
vec4 fold(vec2 p, float pixel) {
  float angle = uShape.x, count = 0.;
  vec2 center = vec2(uShape.y, 0.);
  float limit = uShape.z * uShape.z;
  for (int i = 0; i < 160; i++) {
    float a = abs(mod(atan(p.y, p.x) + angle, 2. * angle) - angle);
    p = length(p) * vec2(cos(a), sin(a));
    if (uKind == 1) {
      if (p.x <= 1.) break;
      p.x = 2. - p.x;
    } else {
      vec2 d = p - center;
      float q = dot(d, d);
      if (uKind == 2 ? q >= limit : q <= limit) break;
      p = center + d * limit / q;
      pixel *= limit / q;
    }
    count += 1.;
  }
  return vec4(p, count, pixel);
}

vec3 dye(vec2 p, float pixel) {
  float s = sin(uShape.x), c = cos(uShape.x);
  vec2 q = p / uSide.x;
  pixel /= uSide.x;
  // 糸に沿ってにじむので、染みの縁はまっすぐにならない
  float blur = (noise(q * 7. + 3.) - .5) * .22 + (noise(q * 19.) - .5) * .11
             + (noise(q * 47.) - .5) * .05;
  float reach[6] = float[6](
    length(q),
    length(q - vec2(1., 0.)),
    length(q - uSide.y / uSide.x * vec2(c, s)),
    q.y,
    q.x * s - q.y * c,
    uKind == 1 ? 1. - q.x
               : abs(length(p - vec2(uShape.y, 0.)) - uShape.z) / uSide.x
  );
  float dyed = 0.;
  for (int i = 0; i < 6; i++) {
    if (uDip[i] <= 0.) continue;
    float r = (i < 3 ? .62 : .2) * sqrt(uDip[i]);
    dyed = max(dyed, smoothstep(0., 1., (r - reach[i] - blur) / (r * .5 + .04)));
  }
  // 布目。小さくて見えない所では消す
  vec2 g = floor(q * 70.);
  float thread = (hash(vec2(g.x, floor(q.y * 8.))) + hash(vec2(floor(q.x * 8.), g.y + 90.)) - 1.)
               * .35 * clamp(1. - pixel * 60., 0., 1.);
  float density = max(.03, dyed * 2.15 + thread * (.25 + dyed) + .02);
  return COTTON * exp(-density * INDIGO);
}

/** a は布があれば 1 */
vec4 cloth(vec2 u) {
  float pixel = 1. / uReach, light = 1.;
  vec2 z;
  if (uKind == 0) {
    float r = dot(u, u);
    if (r > 1.) return vec4(0.);
    vec3 n = vec3(u, sqrt(1. - r));
    light = .42 + .66 * max(0., dot(n, normalize(vec3(-.45, .55, .75))));
    n = uRotation * n;
    z = n.xy / max(1e-4, 1. + n.z);
    pixel /= max(1e-4, 1. + n.z);
  } else if (uKind == 1) {
    z = u + uOffset;
  } else {
    if (dot(u, u) >= .9998) return vec4(0.);
    if (uFlipped > .5) u.y = -u.y;
    vec2 below = multiply(uShift.zw * vec2(1., -1.), u) + uShift.xy * vec2(1., -1.);
    z = divide(multiply(uShift.xy, u) + uShift.zw, below);
    pixel /= dot(below, below);
  }
  vec4 folded = fold(z, pixel);
  // 中心から外へ、折り返した回数の順に開く
  float opened = uOpen - folded.z;
  if (opened < 0.) return vec4(0.);
  light *= mix(.62, 1., smoothstep(0., 1.6, opened));
  return vec4(dye(folded.xy, folded.w) * light, 1.);
}

void main() {
  vec2 u = (gl_FragCoord.xy - uSize * .5) / uReach;
  vec3 wall = WALL;
  if (uKind == 0) {
    vec2 d = (u - vec2(.06, -1.05)) * vec2(1.3, 6.);
    wall *= 1. - .32 * exp(-dot(d, d));
  }
  vec3 sum = vec3(0.);
  for (int i = 0; i < uSamples; i++) {
    vec2 shift = uSamples == 2 ? vec2(float(i) - .5) * vec2(.5, .5)
                               : vec2(float(i & 1), float(i >> 1)) * .5 - .25;
    vec4 c = cloth(u + shift / uReach);
    sum += mix(wall, c.rgb, c.a);
  }
  color = vec4(sum / float(uSamples), 1.);
}`;
