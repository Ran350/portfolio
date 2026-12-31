"use client";

import { useEffect, useRef, useState } from "react";

import { createRenderer, DYED_AT, HEM_MARGIN, SETTLED_AT } from "./renderer";
import { RAN_WIDTH } from "./ran";
import { StaticDye } from "./StaticDye";

/** 右上から左下へ流れる向き */
const randomAngle = () => Math.PI - 0.32 - 0.3 * Math.random();

const runDyeing = (
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  onFail: () => void
) => {
  const renderer = createRenderer(canvas);
  if (!renderer) {
    onFail();
    return;
  }

  const animated = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0;
  let hem = 0;
  let dye = animated ? 0 : DYED_AT;
  let time = 1;
  // 最初の 1 つは、染め終わった直後に流す
  let nextStar = time + SETTLED_AT + 0.1;
  let frame = 0;
  let last = 0;

  const tick = (now: number) => {
    // 画面外やタブ切り替えから戻ったときに時間を飛ばさない
    const delta = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    time += delta;
    dye = Math.min(DYED_AT, dye + delta);
    if (time > nextStar) {
      const x = width * (0.1 + 0.6 * Math.random());
      // 頭が RAN に隠れないよう、ロゴと重なる幅では下側に落とす
      const logoWidth = Math.min(width * RAN_WIDTH.ratio, RAN_WIDTH.max);
      const underLogo = Math.abs(x - width / 2) < logoWidth / 2 + 12;
      const top = underLogo ? 0.76 : 0.3;
      const to = { x, y: hem * (top + (0.87 - top) * Math.random()) };
      renderer.shoot(to, randomAngle(), time, 0.8);
      nextStar = time + 5 + 3 * Math.random();
    }
    renderer.draw(dye, time);
    frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };

  const resizeObserver = new ResizeObserver(() => {
    if (root.clientWidth === width && root.clientHeight === hem) return;
    width = root.clientWidth;
    hem = root.clientHeight;
    if (!width || !hem) return;
    renderer.resize(width, hem);
    renderer.draw(dye, time);
  });
  resizeObserver.observe(root);

  const controller = new AbortController();
  const { signal } = controller;
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      stop();
      controller.abort();
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      onFail();
    },
    { signal }
  );

  const intersectionObserver = new IntersectionObserver(([entry]) => {
    stop();
    if (entry.isIntersecting) frame = requestAnimationFrame(tick);
  });

  if (animated) {
    intersectionObserver.observe(root);

    let down: { x: number; y: number } | null = null;
    const toPoint = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    root.addEventListener(
      "pointerdown",
      (event) => {
        down = event.button !== 0 ? null : toPoint(event);
      },
      { signal }
    );
    root.addEventListener(
      "pointerup",
      (event) => {
        if (!down) return;
        const to = toPoint(event);
        const [dx, dy] = [to.x - down.x, to.y - down.y];
        down = null;
        // なぞったときは、その向きに流す
        const angle =
          Math.hypot(dx, dy) > 14 ? Math.atan2(dy, dx) : randomAngle();
        renderer.shoot(to, angle, time, 0.95);
        nextStar = time + 5;
      },
      { signal }
    );
    root.addEventListener("pointercancel", () => (down = null), { signal });
  }

  return () => {
    stop();
    controller.abort();
    intersectionObserver.disconnect();
    resizeObserver.disconnect();
    renderer.dispose();
  };
};

/** 白い布に RAN を染め残し、藍に浸し重ねる */
export const DyedCloth = ({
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
    return runDyeing(rootRef.current, canvasRef.current, () => setFailed(true));
  }, []);

  return (
    <div ref={rootRef} className={`relative touch-pan-y select-none ${height}`}>
      {failed && <StaticDye />}
      <noscript>
        <StaticDye />
      </noscript>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-full"
        style={{
          height: `calc(100% + ${HEM_MARGIN}px)`,
          display: failed ? "none" : undefined,
        }}
      />
    </div>
  );
};
