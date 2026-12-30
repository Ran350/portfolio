/** 画面全体を覆う三角形 */
export const VERTEX = `#version 300 es
void main() {
  vec2 v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(v * 2. - 1., 0., 1.);
}`;

/** 乱数と、なめらかなノイズ */
export const NOISE = `float hash(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p + .001)) + 9999);
  uint a = q.x * 2246822519u ^ q.y * 3266489917u;
  a ^= a >> 15; a *= 2654435761u;
  a ^= a >> 13; a *= 3266489917u;
  a ^= a >> 16;
  return float(a) / 4294967295.;
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f *= f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0., a = .5;
  for (int i = 0; i < 5; i++) {
    s += a * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1;
    a *= .5;
  }
  return s;
}
`;

const COMMON = `#version 300 es
precision highp float;
precision highp int;
#define S smoothstep
uniform vec2 uSize;    // canvas の大きさ (CSS px)
uniform float uScale;  // CSS px あたりの描画 px
uniform float uHem;    // 染まる高さ (CSS px)
uniform float uPx;     // 星の大きさの単位

${NOISE}// 鹿の子絞りのような、中心に色が残る白い粒
float knot(vec2 d, float r, float seed) {
  float l = length(d) * (1. + .09 * sin(atan(d.y, d.x) * 7. + seed));
  return S(r + .6, r - .6, l) * mix(1., S(r * .14, r * .45, l), S(1.8, 2.3, r));
}
vec2 position() {
  return vec2(gl_FragCoord.x, uSize.y * uScale - gl_FragCoord.y) / uScale;
}
`;

/**
 * 時間で変わらない布目・ムラ・星屑を、大きさが決まったときに 1 度だけ焼き込む。
 * 重いノイズ計算をここに寄せ、毎フレームの描画は軽くする。
 */
export const BAKE = `${COMMON}
uniform float uUnit;        // ムラの大きさの基準 (CSS px)
uniform sampler2D uLogo;    // R: ロゴ, B: 星を避けるために広げたロゴ
layout(location = 0) out vec4 oCloth;   // 布の明るさ, 織りの陰影, 糸ごとの差, 星屑
layout(location = 1) out vec4 oMottle;  // 1〜4 回目の色ムラ
layout(location = 2) out vec4 oEdge;    // 1〜4 回目の裾の揺れ
layout(location = 3) out vec4 oRest;    // 5 回目の色ムラ, 5 回目の裾, ロゴ, ロゴ周辺

const float MOTTLE = .65;
const float STARDUST = .30;

void main() {
  vec2 P = position();

  // 平織り
  vec2 b = (P + 1.12 * (vec2(noise(P * vec2(.05, .018)), noise(P * vec2(.018, .05) + 7.)) - .5)) / 2.;
  vec2 i = floor(b), q = fract(b) - .5;
  bool warp = mod(i.x + i.y, 2.) < .5;
  float id = warp ? i.x : i.y + 5000.;
  float along = warp ? b.y : b.x;
  float across = warp ? q.x : q.y;
  float ln = warp ? q.y : q.x;
  float thick = noise(vec2(id * 3.7, along * .09));
  float round_ = clamp(1. - pow(abs(across) / (.47 - .06 * (1. - thick)), 2.), 0., 1.);
  float height = sqrt(round_) * (.55 + .45 * cos(ln * 2.6));
  float shade = mix(-.62, .20, height) - across * .34 * (warp ? 1. : .75) + (warp ? .03 : -.03)
    + .105 * (hash(vec2(id, 3.)) - .5) + .105 * (thick - .5) + .14 * (hash(gl_FragCoord.xy) - .5);
  vec2 F = P / vec2(210., 260.);
  float cloud = fbm(F + .35 * fbm(F * 1.7)) - .48 + .35 * (fbm(P / 46.) - .48);
  float relief = mix(.32, .75, S(uHem + 34., uHem - 6., P.y));
  float light = 1. + (shade * .17 + cloud * .08) * relief;
  float thread = warp ? hash(vec2(i.x, 8.)) : hash(vec2(i.x * .5, 9.));

  // 防染の際は糸目に沿ってわずかに乱れる
  vec2 pw = P + 1.2 * (vec2(noise(P * .18), noise(P * .18 + 9.)) - .5)
    + .6 * (vec2(hash(vec2(i.y, 1.)), hash(vec2(i.x, 2.))) - .5);
  vec4 logo = texture(uLogo, pw / uSize);

  // 浸すたびに違うムラと裾
  vec2 v = P / uUnit;
  float common_ = 1.7 * (fbm(v * 2.4 + 50.) - .48) + .8 * (fbm(v * 6. + 70.) - .48);
  float fine = .90 + .2 * fbm(v * 8. + 3.);
  float mottle[5], edge[5];
  for (int k = 0; k < 5; k++) {
    float e = float(k);
    float m = 1. + MOTTLE * (common_ + 1.2 * (fbm(v * 3.1 + e * 9.3) - .48)
      + .95 * (fbm(v * 8. + e * 5.1) - .48) + .42 * (fbm(v * vec2(34., 5.) + e * 2.) - .48));
    mottle[k] = max(m, .12) * fine / 4.;
    edge[k] = .5 + ((fbm(vec2(P.x / 38. + e * 3.7, 2. + e * 5.)) - .5) * 34.
      + (thread - .5) * 8. + 6. * (noise(P / 9. + e * 4.) - .5)) / 64.;
  }

  // 星屑。斜めの帯に少しだけ集める
  float star = 0.;
  vec2 w = pw / uPx, mid = vec2(uSize.x * .5, uHem * .45) / uPx;
  float band = dot(w - mid, normalize(vec2(-.6 * uHem / uSize.x, 1.)));
  float density = exp(-band * band / 3600.) * S(.32, .66, fbm(w / 70. + 3.));
  for (int L = 0; L < 2; L++) {
    float cell = L == 0 ? 7.5 : 19.;
    vec2 g = w / cell + float(L) * 37., c = floor(g);
    float a = hash(c + 500.), z = hash(c + 900.);
    vec2 d = (g - c - .25 - .5 * vec2(hash(c + 31.), hash(c + 77.))) * cell;
    float on = step(1. - (L == 0 ? .05 + .42 * density : .07 + .13 * density) * STARDUST, a);
    star = max(star, on * (L == 0
      ? knot(d, .75 + 1.05 * z * z, z * 40.) * (.5 + .5 * z)
      : knot(d, 2.3 + 2. * z * z, z * 40.)));
  }

  oCloth = vec4((light - .7) / .6, (shade + 1.2) / 2., thread, star);
  oMottle = vec4(mottle[0], mottle[1], mottle[2], mottle[3]);
  oEdge = vec4(edge[0], edge[1], edge[2], edge[3]);
  oRest = vec4(mottle[4], edge[4], S(.32, .68, logo.r), logo.b);
}`;

export const MAX_METEORS = 8;
export const MAX_BLOTS = 12;

/** 焼き込んだ布を、経過時間に応じて藍に浸す */
export const DYE = `${COMMON}
uniform float uDye;       // 浸し始めてからの秒数
uniform float uInterval;  // 次に浸すまでの秒数
uniform float uDuration;  // 1 回の浸しが止まるまでの秒数
uniform float uStep;      // 浸すたびに裾が上がる幅 (CSS px)
uniform float uTime;
uniform vec4 uMeteor[${MAX_METEORS}];     // 始点 xy, 移動量 xy
uniform float uMeteorAt[${MAX_METEORS}];  // 流れ始めた時刻 (0 は未使用)
uniform vec4 uBlot[${MAX_BLOTS}];         // 中心 xy, にじみ始める時刻, 大きさ (0 は未使用)
uniform sampler2D uCloth, uMottle, uEdge, uRest;
out vec4 color;

const vec3 INDIGO = vec3(2.5, .98, .55);  // 藍が吸う光 (RGB)
const vec3 AIJIRO = vec3(.890, .933, .929);   // 藍白: 星屑
const vec3 KARIYASU = vec3(.925, .839, .494); // 刈安: 流れ星の頭
const vec3 ASAGI = vec3(.333, .682, .733);    // 浅葱: 流れ星の尾
const float OXIDIZE = .2;   // 緑が青に変わるまでの秒数の目安
const float FLY = .9;       // 星が流れる秒数
const float LINGER = .9;    // 落ちてから尾が縮みきるまでの秒数
const float SHRINK = .7;    // 落ちてから頭の粒が消えるまでの秒数
const float TAIL = .75;     // 尾の長さ。流れる距離に対する比率
const float ARC = .10;      // 弧の深さ。流れる距離に対する比率

// 一気に進み、長く尾を引いて止まる。星の動きと線の消え方で共用する
float settle(float x) { return 1. - pow(1. - x, 3.5); }

void main() {
  vec2 P = position();
  ivec2 uv = ivec2(gl_FragCoord.xy);
  vec4 cloth = texelFetch(uCloth, uv, 0), rest = texelFetch(uRest, uv, 0);
  vec4 m4 = texelFetch(uMottle, uv, 0), e4 = texelFetch(uEdge, uv, 0);
  float light = cloth.r * .6 + .7, shade = cloth.g * 2. - 1.2, thread = cloth.b - .5;
  float mottle[5] = float[5](m4.r, m4.g, m4.b, m4.a, rest.r);
  float edge[5] = float[5](e4.r, e4.g, e4.b, e4.a, rest.g);

  // 浸し重ね。速く降り、裾に近づくほどゆっくり止まる
  float dye = 0.;
  vec3 ink = vec3(0);
  for (int k = 0; k < 5; k++) {
    float e = float(k), z = (uDye - e * uInterval) / uDuration;
    if (z <= 0.) break;
    float s = 1. - pow(1. - min(z, 1.), 4.5);
    float hem = uHem - uStep * e + (edge[k] - .5) * 51.2;
    float y = mix(-24., hem, s);
    float d = (P.y - y + 3.) / 2.5;
    float layer = .30 * S(y + 7., y - 8., P.y) * mottle[k] * 4. + .12 * exp(-d * d);
    // 藍液に触れてからの時間。浸しの曲線を逆に解いて求める
    float reached = 1. - pow(1. - clamp((P.y + 24.) / (hem + 24.), 0., 1.), 1. / 4.5);
    float age = max(uDye - e * uInterval - uDuration * reached, 0.)
      * clamp(mottle[k] * 4., .55, 1.7) * (1. + thread * .5);
    // 液から出た直後は緑みを帯び、空気で酸化して青になる
    float oxidized = 1. - exp(-pow(age / OXIDIZE, 1.5));
    vec3 fresh = vec3(1.25, .72, 1.39 / (1. + e * .45));
    dye += layer;
    ink += layer * mix(fresh, INDIGO, oxidized);
  }

  // 流れ星が落ちた所のにじみ
  float bleed = 0., fresh = 0.;
  for (int j = 0; j < ${MAX_BLOTS}; j++) {
    float age = uTime - uBlot[j].z, size = uBlot[j].w * uPx;
    if (size <= 0. || age < 0. || age > 12.) continue;
    float l = length(P - uBlot[j].xy);
    if (l > 40. * size + 40.) continue;
    float grow = 1. - exp(-age * .75), r = (6. + 34. * grow) * size;
    l += (fbm(P / 17. + float(j) * 3.) - .5) * 30. * grow * uPx + thread * 11. * grow;
    float ring = (l - r + 4.) / 5.;
    float fade = S(12., 6., age) * S(0., .25, age);
    float spread = fade * (S(r + 3., r - 10., l) * (.62 - .26 * grow)
      + exp(-ring * ring) * .26 * S(.2, .8, grow));
    if (spread > bleed) {
      bleed = spread;
      fresh = exp(-pow(age / 1.1, 2.));
    }
  }
  bleed *= S(uHem + 46., uHem + 6., P.y);
  dye += bleed;
  // にじみも、染まった直後は緑に寄り、藍へ戻る
  ink = mix(ink, ink * vec3(.72, .82, 1.4) + vec3(.06, .03, .25), min(bleed * 1.6, 1.) * fresh);
  ink += bleed * INDIGO * (1. - fresh);

  // 流れ星
  float shot = 0.;
  vec3 shotColor = KARIYASU;
  for (int j = 0; j < ${MAX_METEORS}; j++) {
    float age = uTime - uMeteorAt[j];
    if (uMeteorAt[j] <= 0. || age < 0. || age > FLY + LINGER) continue;
    float len = length(uMeteor[j].zw);
    vec2 dir = uMeteor[j].zw / len, d = P - uMeteor[j].xy, up = vec2(-dir.y, dir.x);
    if (up.y > 0.) up = -up;
    // 急に減速しながら、浅い弧を描いて落ちる
    float p = settle(min(age / FLY, 1.)), s = len * p;
    float a = dot(d, dir), q = a / len;
    float off = abs(dot(d, up) - ARC * len * 4. * q * (1. - q));
    // 落ちたあと、線は尾から縮み、頭の粒は小さくなって消える
    float gone = clamp((age - FLY) / LINGER, 0., 1.);
    float tail = mix(max(s - len * TAIL, 0.), s, settle(gone));
    float size = 1. - S(.1, 1., clamp((age - FLY) / SHRINK, 0., 1.));
    float k = clamp((a - tail) / (s - tail + 1.), 0., 1.);
    float width = (.45 + 2.3 * k * k) * size * uPx * (.8 + .35 * noise(vec2(a * .5, float(j) * 9.)));
    float streak = S(width + .6, width - .6, off) * S(0., .25, k) * step(tail, a) * step(a, s);
    vec2 head = dir * s + up * ARC * len * 4. * p * (1. - p);
    float grain = knot(d - head, 4.4 * uPx * size, float(j)) * min(size * 5., 1.);
    float drawn = max(streak, grain);
    if (drawn > shot) {
      shot = drawn;
      shotColor = mix(ASAGI, KARIYASU, max(S(.55, 1., k), step(.01, grain)));
    }
  }
  // ロゴ・裾・ヘッダーの文字には重ねない
  float visible = (1. - S(.25, .6, rest.a)) * S(uHem - 6., uHem - 30., P.y + thread * 10.)
    * (.93 + .14 * thread) * mix(.18, 1., S(44., 64., P.y))
    * S(0., .2, dye);

  float kept = rest.b * .99;
  float wet = min(dye, 1.);
  vec3 depth = max(ink + .18 * (shade + thread) * wet * INDIGO, 0.) * (1. - kept);
  vec3 c = vec3(.994, .990, .979) * light * exp(-depth);
  c = mix(c, AIJIRO * light, cloth.a * visible * .95);
  c = mix(c, shotColor * light, shot * visible * .97);
  c += (1. - rest.b) * max(shade, 0.) * .08 * vec3(.5, .8, 1.) * wet;

  // 裾の下はページの布へつなぐ
  float alpha = S(uSize.y - 2., uSize.y - 26., P.y);
  color = vec4(min(c, 1.) * alpha, alpha);
}`;
