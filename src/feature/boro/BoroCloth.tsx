"use client";

import { useEffect, useRef, useState } from "react";

import { createCloth } from "./cloth";
import { createRenderer } from "./renderer";

const FRAME = 1 / 60;
/** 布の細かさ。狭い画面では粗くして、計算を軽くする */
const CELLS = { narrow: 3600, wide: 5200 };
/** 布の外側にあける余白 */
const FILL = 0.88;
/** 描き始める前に進めておくコマ数。垂れて落ち着くまで */
const SETTLE = 90;

const layOut = (width: number, height: number) => {
  const cells = width < 768 ? CELLS.narrow : CELLS.wide;
  const cell = Math.sqrt((width * height * FILL * FILL) / cells);
  return createCloth(
    Math.floor((width * FILL) / cell),
    Math.floor((height * FILL) / cell),
    cell
  );
};

const runMending = (
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  onFail: () => void
) => {
  const renderer = createRenderer(canvas);
  if (!renderer) {
    onFail();
    return;
  }

  let cloth: ReturnType<typeof createCloth> | null = null;
  let origin = { x: 0, y: 0 };
  let size = { width: 0, height: 0 };
  let turn = 0;
  let frame = 0;
  let last = 0;
  let rest = 0;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    // 画面の更新が速くても遅くても、布の時間は同じ速さで進める。
    // 画面外やタブ切り替えから戻ったときは、時間を飛ばさない
    rest = Math.min(FRAME * 2, rest + (last ? (now - last) / 1000 : 0));
    last = now;
    if (!cloth || rest < FRAME) return;
    while (rest >= FRAME) {
      rest -= FRAME;
      cloth.step();
      const gap = Number(cloth.turned) - turn;
      turn += Math.abs(gap) < 0.002 ? gap : gap * 0.05;
    }
    renderer.draw(cloth, turn);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    last = rest = 0;
  };

  const resizeObserver = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = root;
    if (!width || !height) return;
    if (width === size.width && height === size.height) return;
    size = { width, height };
    turn = 0;
    // たどり終えたあとの大きさ変更や、動きを抑える設定では、今の布から始める
    const skip = still || cloth?.mended;
    cloth = layOut(width, height);
    if (skip) cloth.skip();
    for (let i = 0; i < SETTLE; i++) cloth.step();
    origin = renderer.resize(width, height, cloth);
    renderer.draw(cloth, turn);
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

  if (!still) {
    intersectionObserver.observe(root);

    /** 裏返っているときは、左右が入れ替わる */
    const locate = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      const x = event.clientX - rect.left;
      return [
        (turn > 0.5 ? size.width - x : x) - origin.x,
        event.clientY - rect.top - origin.y,
      ] as const;
    };
    root.addEventListener(
      "pointerdown",
      (event) => {
        // 裏返っている途中は、つまむ場所が決まらない
        if (event.button !== 0 || (turn > 0.02 && turn < 0.98)) return;
        cloth?.hold(...locate(event));
        root.setPointerCapture(event.pointerId);
      },
      { signal }
    );
    root.addEventListener(
      "pointermove",
      (event) => cloth?.pull(...locate(event)),
      { signal }
    );
    for (const type of ["pointerup", "pointercancel"] as const) {
      root.addEventListener(type, () => cloth?.release(), { signal });
    }
  }

  return () => {
    disconnect();
    renderer.dispose();
  };
};

const StaticCloth = () => (
  <img
    src="/arts/boro.webp"
    alt=""
    className="absolute inset-0 h-full w-full object-cover"
  />
);

/** 継ぎ当てを重ねた布が、裂けては縫い直される */
export const BoroCloth = ({
  height,
}: {
  /** 高さを決めるクラス */
  height: string;
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!rootRef.current || !canvasRef.current) return;
    return runMending(rootRef.current, canvasRef.current, () =>
      setFailed(true)
    );
  }, []);

  return (
    <div
      ref={rootRef}
      className={`relative cursor-grab touch-pan-y overflow-hidden bg-[#ece8dd] select-none active:cursor-grabbing ${height}`}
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
    </div>
  );
};
