"use client";

import { ReactNode, useEffect, useRef, useState } from "react";

import { createRenderer, DYED_AT, HEM_MARGIN, SETTLED_AT } from "./renderer";
import { RAN_WIDTH } from "./ran";
import { StaticDye } from "./StaticDye";

type Props = {
  /**
   * hero は RAN を染め残して浸し重ねる。stage はそれを画面いっぱいに広げる。
   * band は染め上がった細い帯だけを敷く
   */
  variant: "hero" | "stage" | "band";
  /** 布の上に置く内容。染まると白い文字になる */
  children?: ReactNode;
};

/** 1 回目の浸しがヘッダーを過ぎ、2 回目がかかる頃に文字を白へ変える */
const TEXT_TURNS_WHITE_AT = 0.45;

/** 右上から左下へ流れる向き */
const randomAngle = () => Math.PI - 0.32 - 0.3 * Math.random();

const runDyeing = (
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  hero: boolean,
  { onDyed, onFail }: { onDyed: () => void; onFail: () => void }
) => {
  const renderer = createRenderer(canvas, { logo: hero });
  if (!renderer) {
    onFail();
    return;
  }

  const animated =
    hero && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0;
  let hem = 0;
  let dye = animated ? 0 : DYED_AT;
  let time = 1;
  // 最初の 1 つは、染め終わった直後に流す
  let nextStar = time + SETTLED_AT + 0.1;
  let frame = 0;
  let last = 0;
  let dyed = false;

  const draw = () => {
    renderer.draw(dye, time);
    if (!dyed && dye >= TEXT_TURNS_WHITE_AT) {
      dyed = true;
      onDyed();
    }
  };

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
    draw();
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
    draw();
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
        const onLink =
          event.target instanceof Element && event.target.closest("a");
        down = onLink || event.button !== 0 ? null : toPoint(event);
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

const HEIGHT = {
  hero: "h-[min(70vw,440px)] select-none",
  stage: "h-[calc(100svh-12rem)] min-h-90 select-none",
  band: "h-24",
};

/** ページの布の上端を、藍に染める */
export const DyedCloth = ({ variant, children }: Props) => {
  const hero = variant !== "band";
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dyed, setDyed] = useState(!hero);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!rootRef.current || !canvasRef.current) return;
    return runDyeing(rootRef.current, canvasRef.current, hero, {
      onDyed: () => setDyed(true),
      onFail: () => {
        setFailed(true);
        setDyed(true);
      },
    });
  }, [hero]);

  return (
    <div
      ref={rootRef}
      data-dyed={dyed}
      className={`aizome relative touch-pan-y transition-colors duration-500 ${
        dyed ? "text-[#fbf9f2]" : "text-[#003c5a]"
      } ${HEIGHT[variant]}`}
    >
      {(failed || !hero) && <StaticDye logo={hero} />}
      {hero && (
        <noscript>
          <style>{".aizome{color:#fbf9f2}"}</style>
          <StaticDye logo />
        </noscript>
      )}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-full"
        style={{
          height: `calc(100% + ${HEM_MARGIN}px)`,
          display: failed ? "none" : undefined,
        }}
      />
      <div className="relative">{children}</div>
    </div>
  );
};
