"use client";

import { ReactNode, useEffect, useRef, useState } from "react";

import { createProgram } from "../aizome/renderer";
import { drawPatterns } from "./patterns";
import { WEAVE } from "./shaders";

/** 1 秒に織る段数。1 段は経糸 2 本と緯糸 2 本 */
const SPEED = 4;
/** 最初から織れている段数。十字と蚊絣が見えるところから始める */
const WOVEN = 104;
/** 織り口の高さ。これより上は、まだ織っていない経糸 */
const FELL = 0.2;
/** これを超える大画面では等倍で描く */
const MAX_PIXELS = 6_000_000;

const createRenderer = (canvas: HTMLCanvasElement) => {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  const weave = gl && createProgram(gl, WEAVE);
  if (!gl || !weave) return null;

  const { program, uniform } = weave;
  gl.useProgram(program);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const patterns = drawPatterns();
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R8,
    patterns.width,
    patterns.height,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    patterns.data
  );

  return {
    resize(width: number, height: number) {
      const dpr = Math.min(devicePixelRatio, 2);
      const ratio = width * height * dpr * dpr > MAX_PIXELS ? 1 : dpr;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniform("uSize"), width, height);
      gl.uniform1f(uniform("uRatio"), ratio);
      gl.uniform1f(uniform("uFell"), Math.round(height * FELL));
    },
    draw(woven: number, touch: { x: number; y: number; pull: number }) {
      // 緯糸 1 本ごとに、端まで通してから手前へ打ち込む
      const wefts = Math.floor(woven * 2);
      const phase = woven * 2 - wefts;
      const beat = phase < 0.6 ? 0 : 1 - (1 - (phase - 0.6) / 0.4) ** 3;
      gl.uniform1f(uniform("uWoven"), (wefts + beat) / 2);
      gl.uniform1f(uniform("uShuttle"), Math.min(1, phase / 0.45));
      gl.uniform3f(uniform("uTouch"), touch.x, touch.y, touch.pull);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
};

const runWeaving = (
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  onFail: () => void
) => {
  const renderer = createRenderer(canvas);
  if (!renderer) {
    onFail();
    return;
  }

  let width = 0;
  let height = 0;
  let woven = WOVEN;
  let frame = 0;
  let last = 0;
  const touch = { x: 0, y: 0, pull: 0 };

  const tick = (now: number) => {
    // 画面外やタブ切り替えから戻ったときに時間を飛ばさない
    const delta = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    woven += delta * SPEED;
    touch.pull *= Math.exp(-delta * 1.6);
    renderer.draw(woven, touch);
    frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };

  const resizeObserver = new ResizeObserver(() => {
    if (root.clientWidth === width && root.clientHeight === height) return;
    width = root.clientWidth;
    height = root.clientHeight;
    if (!width || !height) return;
    renderer.resize(width, height);
    renderer.draw(woven, touch);
  });
  resizeObserver.observe(root);

  const intersectionObserver = new IntersectionObserver(([entry]) => {
    stop();
    if (entry.isIntersecting) frame = requestAnimationFrame(tick);
  });

  const controller = new AbortController();
  const { signal } = controller;
  const disconnect = () => {
    stop();
    controller.abort();
    intersectionObserver.disconnect();
    resizeObserver.disconnect();
  };
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      disconnect();
      onFail();
    },
    { signal }
  );

  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    intersectionObserver.observe(root);

    // 一覧ではリンクが上に重なるので、画面全体で受け取る
    const pull = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      touch.x = event.clientX - rect.left;
      touch.y = event.clientY - rect.top;
      touch.pull = 1;
    };
    addEventListener("pointermove", pull, { signal });
    addEventListener("pointerdown", pull, { signal });
  }

  return () => {
    disconnect();
    renderer.dispose();
  };
};

const StaticCloth = () => (
  <img
    src="/arts/kasuri.webp"
    alt=""
    className="absolute inset-0 h-full w-full object-cover"
  />
);

/** 染め分けた糸を 1 本ずつ織り、絣の柄を順に出す */
export const KasuriCloth = ({
  height,
  children,
}: {
  /** 高さを決めるクラス */
  height: string;
  children?: ReactNode;
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!rootRef.current || !canvasRef.current) return;
    return runWeaving(rootRef.current, canvasRef.current, () =>
      setFailed(true)
    );
  }, []);

  return (
    <div
      ref={rootRef}
      className={`bg-aiiro relative touch-pan-y overflow-hidden text-[#fbf9f2] select-none ${height}`}
    >
      {failed ? (
        <StaticCloth />
      ) : (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        />
      )}
      <noscript>
        <StaticCloth />
      </noscript>
      {/* 経糸の白い部分でもメニューが読めるよう、上端を暗くする */}
      {children && (
        <div className="from-aiiro via-aiiro/85 absolute inset-x-0 top-0 h-28 bg-linear-to-b to-transparent" />
      )}
      <div className="relative">{children}</div>
    </div>
  );
};
