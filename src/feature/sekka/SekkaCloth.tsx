"use client";

import { ReactNode, useEffect, useRef, useState } from "react";

import { FoldedCloth } from "./FoldedCloth";
import { createShape, createView, Point } from "./geometry";
import { createRenderer } from "./renderer";

/** 選べる花びらの枚数。6 枚が平らな布 */
const PETALS = [3, 4, 5, 6, 7, 8, 9, 10, 12, 16];
/** 触らずに見ているときに、順に変わる枚数 */
const TOUR = [6, 7, 8, 12, 5, 4];
const TOUR_INTERVAL = 9;

/** はじめに浸しておく量。角 3 つ、辺 3 つの順 */
const DIPS = [0.06, 0, 0, 0, 0.35, 0];
/** はじめの藍が、しみきるまでの秒数 */
const SOAK = 2.5;
const DIP_SPEED = 0.5;
const MAX_DIP = 1.6;

/** 開く速さ (段/秒)。縁の細かい所は一気に開く */
const OPEN_SPEED = 6;
const OPEN_ALL = 200;
/** 触っていないときに布が流れる速さ (短い辺の半分/秒) */
const DRIFT = [0.05, 0.02] as const;
/** 描画がこれより遅い状態が続いたら、粗くして軽くする (秒) */
const SLOW = 1 / 38;

const runDyeing = (
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  { onFail, onDips }: { onFail: () => void; onDips: (dips: number[]) => void }
) => {
  const renderer = createRenderer(canvas);
  if (!renderer) {
    onFail();
    return null;
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let shape = createShape(6);
  let view = createView(shape);
  let dips = DIPS.map((dip) => (still ? dip : 0));
  let soaked = still ? SOAK : 0;
  let open = still ? OPEN_ALL : 0;
  let dipping: number | null = null;
  let grab: Point | null = null;
  let velocity: Point = [0, 0];
  let idle = Infinity;
  let size = { width: 0, height: 0 };
  let quality = 1;
  let slow = 0;
  let frame = 0;
  let last = 0;
  let dirty = true;

  /** 画面の px を、布の上の長さにして動かす */
  const move = (from: Point, to: Point) => {
    const reach = renderer.reachOf(shape);
    view.move(
      [from[0] / reach, from[1] / reach],
      [to[0] / reach, to[1] / reach]
    );
    dirty = true;
  };

  const advance = (dt: number) => {
    if (open < OPEN_ALL) {
      open += dt * (open < 14 ? OPEN_SPEED : OPEN_ALL);
      dirty = true;
    }
    if (soaked < SOAK) {
      soaked = Math.min(SOAK, soaked + dt);
      dips = DIPS.map((dip) => dip * (soaked / SOAK));
      onDips(dips);
      dirty = true;
    }
    if (dipping !== null && dips[dipping] < MAX_DIP) {
      dips = dips.with(
        dipping,
        Math.min(MAX_DIP, dips[dipping] + dt * DIP_SPEED)
      );
      onDips(dips);
      dirty = true;
    }
    if (grab) return;
    const rate = Math.exp(-dt * 4);
    velocity = [velocity[0] * rate, velocity[1] * rate];
    idle += dt;
    const drift = still
      ? 0
      : (Math.min(1, Math.max(0, (idle - 0.6) / 2)) *
          Math.min(size.width, size.height)) /
        2;
    const step: Point = [
      (velocity[0] + DRIFT[0] * drift) * dt,
      (velocity[1] + DRIFT[1] * drift) * dt,
    ];
    if (Math.hypot(...step) > 1e-3) move([0, 0], step);
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const elapsed = last ? (now - last) / 1000 : 0;
    last = now;
    // 画面外やタブ切り替えから戻ったときに時間を飛ばさない
    advance(Math.min(0.05, elapsed));
    if (!dirty) return;
    dirty = false;
    renderer.draw(shape, view, open, dips);

    slow = elapsed > SLOW ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && quality > 0.5) {
      quality *= 0.75;
      slow = 0;
      renderer.resize(size.width, size.height, quality);
      dirty = true;
    }
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    last = 0;
  };

  const resizeObserver = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = root;
    if (!width || !height) return;
    if (width === size.width && height === size.height) return;
    size = { width, height };
    renderer.resize(width, height, quality);
    renderer.draw(shape, view, open, dips);
  });
  resizeObserver.observe(root);

  const intersectionObserver = new IntersectionObserver(([entry]) => {
    stop();
    if (entry.isIntersecting) frame = requestAnimationFrame(tick);
  });
  intersectionObserver.observe(root);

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

  /** 画面の中心から数えた位置。上が正 */
  const locate = (event: PointerEvent): Point => {
    const rect = canvas.getBoundingClientRect();
    return [
      event.clientX - rect.left - rect.width / 2,
      rect.top + rect.height / 2 - event.clientY,
    ];
  };
  let moved = 0;
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      grab = locate(event);
      velocity = [0, 0];
      moved = event.timeStamp;
      canvas.setPointerCapture(event.pointerId);
    },
    { signal }
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (!grab) return;
      const to = locate(event);
      const seconds = Math.max(0.008, (event.timeStamp - moved) / 1000);
      velocity = [(to[0] - grab[0]) / seconds, (to[1] - grab[1]) / seconds];
      moved = event.timeStamp;
      move(grab, to);
      grab = to;
    },
    { signal }
  );
  for (const type of ["pointerup", "pointercancel"] as const) {
    canvas.addEventListener(
      type,
      (event) => {
        // 止めてから離したときは、流さない
        if (event.timeStamp - moved > 80) velocity = [0, 0];
        grab = null;
        idle = 0;
      },
      { signal }
    );
  }

  return {
    /** 花びらの枚数を変えて、中心から開き直す */
    fold(petals: number) {
      if (petals === shape.petals) return;
      shape = createShape(petals);
      view = createView(shape);
      open = still ? OPEN_ALL : 0;
      velocity = [0, 0];
      dirty = true;
    },
    dip(part: number | null) {
      soaked = SOAK;
      dipping = part;
    },
    bleach() {
      soaked = SOAK;
      dips = dips.map(() => 0);
      onDips(dips);
      dirty = true;
    },
    dispose() {
      disconnect();
      renderer.dispose();
    },
  };
};

const StaticCloth = () => (
  <img
    src="/arts/sekka.webp"
    alt=""
    className="absolute inset-0 h-full w-full object-cover"
  />
);

const Button = ({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
    className="focus-visible:outline-aiiro grid size-10 cursor-pointer place-items-center rounded-full focus-visible:outline-2 disabled:cursor-default disabled:opacity-30"
  >
    <svg
      viewBox="0 0 16 16"
      className="size-4 fill-none stroke-current"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  </button>
);

/** 三角に畳んだ布の染みを鏡映しに広げる。花びらの枚数で、布の曲がり方が変わる */
export const SekkaCloth = ({
  height,
}: {
  /** 高さを決めるクラス */
  height: string;
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dyeing = useRef<ReturnType<typeof runDyeing>>(null);
  const [failed, setFailed] = useState(false);
  const [petals, setPetals] = useState(6);
  const [dips, setDips] = useState(() => DIPS.map(() => 0));
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!rootRef.current || !canvasRef.current) return;
    dyeing.current = runDyeing(rootRef.current, canvasRef.current, {
      onFail: () => setFailed(true),
      onDips: setDips,
    });
    return () => dyeing.current?.dispose();
  }, []);

  useEffect(() => dyeing.current?.fold(petals), [petals]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || touched) return;
    const touch = () => setTouched(true);
    root.addEventListener("pointerdown", touch);
    root.addEventListener("keydown", touch);
    return () => {
      root.removeEventListener("pointerdown", touch);
      root.removeEventListener("keydown", touch);
    };
  }, [touched]);

  useEffect(() => {
    if (touched) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(
      () => setPetals((now) => TOUR[(TOUR.indexOf(now) + 1) % TOUR.length]),
      TOUR_INTERVAL * 1000
    );
    return () => clearInterval(timer);
  }, [touched]);

  const index = PETALS.indexOf(petals);

  return (
    <div
      ref={rootRef}
      className={`relative overflow-hidden bg-[#ece8dd] select-none ${height}`}
    >
      {failed ? (
        <StaticCloth />
      ) : (
        <>
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing"
          />
          <div className="absolute bottom-3 left-3 rounded-2xl bg-white/90 p-1 shadow-md">
            <FoldedCloth
              dips={dips}
              onDip={(part) => dyeing.current?.dip(part)}
            />
          </div>
          <div className="text-aiiro absolute right-3 bottom-3 flex items-center rounded-full bg-white/90 shadow-md">
            <Button
              label="白い布に戻す"
              onClick={() => dyeing.current?.bleach()}
            >
              <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5V5h2.5" />
            </Button>
            <Button
              label="花びらを減らす"
              disabled={index === 0}
              onClick={() => setPetals(PETALS[index - 1])}
            >
              <path d="M3 8h10" />
            </Button>
            <output
              aria-label="花びらの枚数"
              className="w-6 text-center tabular-nums"
            >
              {petals}
            </output>
            <Button
              label="花びらを増やす"
              disabled={index === PETALS.length - 1}
              onClick={() => setPetals(PETALS[index + 1])}
            >
              <path d="M3 8h10M8 3v10" />
            </Button>
          </div>
        </>
      )}
      <noscript>
        <StaticCloth />
      </noscript>
    </div>
  );
};
