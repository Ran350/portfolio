import { RAN_CENTER_Y, RAN_PATH, RAN_VIEW_BOX, RAN_WIDTH } from "./ran";
import { BAKE, DYE, MAX_BLOTS, MAX_METEORS, VERTEX } from "./shaders";

/** 裾の揺れとにじみのため、染まる高さより下に足す余白 (CSS px) */
export const HEM_MARGIN = 58;

/** 5 回の浸しの間隔、1 回が止まるまで、青く落ち着くまでの秒数 */
const DIP = { count: 5, interval: 0.35, duration: 1.7, oxidize: 0.8 };
export const DYED_AT =
  DIP.interval * (DIP.count - 1) + DIP.duration + DIP.oxidize;

/** 最後の浸しが、見た目に止まるまでの秒数。曲線の終わりは 1px も動かないので除く */
export const SETTLED_AT = DIP.interval * (DIP.count - 1) + DIP.duration * 0.72;

/** 流れ星が減速して、ほぼ落ちきるまでの秒数 */
const LANDING = 0.48;

/** これを超える大画面では等倍で描く */
const MAX_PIXELS = 6_000_000;

type Point = { x: number; y: number };

export const createProgram = (gl: WebGL2RenderingContext, fragment: string) => {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("aizome:", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string) => {
    if (!locations.has(name)) {
      locations.set(name, gl.getUniformLocation(program, name));
    }
    return locations.get(name) ?? null;
  };
  return { program, uniform };
};

const drawLogo = (width: number, height: number, hem: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const [x, , logoWidth] = RAN_VIEW_BOX;
  const scale = Math.min(width * RAN_WIDTH.ratio, RAN_WIDTH.max) / logoWidth;
  const path = new Path2D(RAN_PATH);

  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "lighter";
  ctx.setTransform(
    2 * scale,
    0,
    0,
    2 * scale,
    width - 2 * scale * (x + logoWidth / 2),
    2 * hem * RAN_CENTER_Y
  );
  ctx.fillStyle = "#f00";
  ctx.fill(path);
  ctx.fillStyle = ctx.strokeStyle = "#00f";
  ctx.lineJoin = "round";
  ctx.lineWidth = 9 / scale;
  ctx.fill(path);
  ctx.stroke(path);
  return canvas;
};

/** 藍染の布を描く。WebGL2 が使えなければ null を返す */
export const createRenderer = (
  canvas: HTMLCanvasElement,
  { logo }: { logo: boolean }
) => {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
  if (!gl) return null;
  const bake = createProgram(gl, BAKE);
  const dye = createProgram(gl, DYE);
  if (!bake || !dye) return null;

  const vao = gl.createVertexArray();
  const framebuffer = gl.createFramebuffer();
  const logoTexture = gl.createTexture();
  const layers = ["uCloth", "uMottle", "uEdge", "uRest"].map((name) => ({
    name,
    texture: gl.createTexture(),
  }));
  gl.bindVertexArray(vao);

  const bindTexture = (texture: WebGLTexture, filter: number) => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };

  const meteors = new Float32Array(MAX_METEORS * 4);
  const meteorTimes = new Float32Array(MAX_METEORS);
  const blots = new Float32Array(MAX_BLOTS * 4);
  let nextMeteor = 0;
  let nextBlot = 0;
  let unit = 0;

  return {
    /** 大きさに合わせて布を織り直す。落ちた星は消える */
    resize(width: number, hem: number) {
      const height = hem + HEM_MARGIN;
      const scale = width * height * 4 > MAX_PIXELS ? 1 : 2;
      canvas.width = width * scale;
      canvas.height = height * scale;
      gl.viewport(0, 0, canvas.width, canvas.height);
      unit = Math.min(width, 720);
      meteorTimes.fill(0);
      blots.fill(0);

      for (const { program, uniform } of [bake, dye]) {
        gl.useProgram(program);
        gl.uniform2f(uniform("uSize"), width, height);
        gl.uniform1f(uniform("uScale"), scale);
        gl.uniform1f(uniform("uHem"), hem);
        gl.uniform1f(uniform("uPx"), Math.min(unit / 380, 1.4));
      }

      gl.useProgram(bake.program);
      gl.uniform1f(bake.uniform("uUnit"), unit);
      gl.activeTexture(gl.TEXTURE0);
      bindTexture(logoTexture, gl.LINEAR);
      if (logo) {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          drawLogo(width, height, hem)
        );
      } else {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          1,
          1,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          new Uint8Array(4)
        );
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      layers.forEach(({ texture }, i) => {
        gl.activeTexture(gl.TEXTURE1 + i);
        bindTexture(texture, gl.NEAREST);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA8,
          canvas.width,
          canvas.height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          null
        );
        gl.framebufferTexture2D(
          gl.FRAMEBUFFER,
          gl.COLOR_ATTACHMENT0 + i,
          gl.TEXTURE_2D,
          texture,
          0
        );
        // 焼き込み中は、書き込み先のテクスチャを読み取り側から外しておく
        gl.bindTexture(gl.TEXTURE_2D, null);
      });
      gl.drawBuffers(layers.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      gl.useProgram(dye.program);
      gl.uniform1f(dye.uniform("uInterval"), DIP.interval);
      gl.uniform1f(dye.uniform("uDuration"), DIP.duration);
      gl.uniform1f(dye.uniform("uStep"), Math.max(hem * 0.062, 9));
      layers.forEach(({ name, texture }, i) => {
        gl.activeTexture(gl.TEXTURE1 + i);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(dye.uniform(name), 1 + i);
      });
    },

    /** angle の向きに星を流し、to に落ちた所から藍をにじませる */
    shoot(to: Point, angle: number, time: number, size: number) {
      const length = unit * (0.36 + 0.14 * Math.random());
      const dx = Math.cos(angle) * length;
      const dy = Math.sin(angle) * length;
      meteors.set([to.x - dx, to.y - dy, dx, dy], nextMeteor * 4);
      meteorTimes[nextMeteor] = time;
      nextMeteor = (nextMeteor + 1) % MAX_METEORS;
      blots.set([to.x, to.y, time + LANDING, size], nextBlot * 4);
      nextBlot = (nextBlot + 1) % MAX_BLOTS;
    },

    draw(dyeSeconds: number, time: number) {
      gl.uniform1f(dye.uniform("uDye"), dyeSeconds);
      gl.uniform1f(dye.uniform("uTime"), time);
      gl.uniform4fv(dye.uniform("uMeteor"), meteors);
      gl.uniform1fv(dye.uniform("uMeteorAt"), meteorTimes);
      gl.uniform4fv(dye.uniform("uBlot"), blots);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },

    dispose() {
      for (const { texture } of layers) gl.deleteTexture(texture);
      gl.deleteTexture(logoTexture);
      gl.deleteFramebuffer(framebuffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(bake.program);
      gl.deleteProgram(dye.program);
    },
  };
};
