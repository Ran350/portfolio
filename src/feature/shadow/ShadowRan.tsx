"use client";

import { ReactNode, useEffect, useRef } from "react";

import { RAN_CENTER_Y, RAN_VIEW_BOX, RAN_WIDTH } from "../aizome/ran";

type Point = readonly [x: number, y: number];

const semicircle: Point[] = Array.from({ length: 17 }, (_, i) => {
  const angle = (i / 16 - 0.5) * Math.PI;
  return [-100 + 35 * Math.cos(angle), -15 + 35 * Math.sin(angle)];
});

/** RAN を組む図形。単位と原点は RAN_PATH と同じ */
const SHAPES: { points: Point[]; color: string }[] = [
  {
    points: [
      [-150, -50],
      [-99, -50],
      [-99, 50],
      [-150, 50],
    ],
    color: "#bfd2dc",
  },
  { points: semicircle, color: "#ebeeef" },
  {
    points: [
      [-100, 15],
      [-65, 50],
      [-100, 50],
    ],
    color: "#ebeeef",
  },
  {
    points: [
      [0, -50],
      [50, 50],
      [-50, 50],
    ],
    color: "#ebeeef",
  },
  {
    points: [
      [65, -50],
      [155, 50],
      [65, 50],
    ],
    color: "#ebeeef",
  },
  {
    points: [
      [110, -50],
      [155, -50],
      [155, 50],
      [110, 50],
    ],
    color: "#bfd2dc",
  },
];

const SHADOW = "#0c3b58";
/** 影の先が必ず画面の外に出る倍率 */
const FAR = 1000;

const castShadows = (ctx: CanvasRenderingContext2D, [lx, ly]: Point) => {
  ctx.beginPath();
  for (const { points } of SHAPES) {
    points.forEach(([bx, by], i) => {
      const [ax, ay] = points.at(i - 1) ?? points[0];
      const quad: Point[] = [
        [ax, ay],
        [bx, by],
        [bx + (bx - lx) * FAR, by + (by - ly) * FAR],
        [ax + (ax - lx) * FAR, ay + (ay - ly) * FAR],
      ];
      // 重なった影どうしが打ち消し合わないよう、辺の回る向きを揃える
      if ((bx - ax) * (ay - ly) - (by - ay) * (ax - lx) > 0) quad.reverse();
      quad.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
    });
  }
  ctx.fillStyle = SHADOW;
  ctx.fill();
};

const runShadow = (canvas: HTMLCanvasElement) => {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const controller = new AbortController();
  // カーソルが来るまでは、左上から照らす
  let light: Point = [0, 0];
  let frame = 0;

  const draw = () => {
    frame = 0;
    const { clientWidth: width, clientHeight: height } = canvas;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;

    const [x, , logoWidth] = RAN_VIEW_BOX;
    const scale = Math.min(width * RAN_WIDTH.ratio, RAN_WIDTH.max) / logoWidth;
    const originX = width / 2 - scale * (x + logoWidth / 2);
    const originY = height * RAN_CENTER_Y;
    ctx.setTransform(
      ratio * scale,
      0,
      0,
      ratio * scale,
      ratio * originX,
      ratio * originY
    );
    castShadows(ctx, [
      (light[0] - originX) / scale,
      (light[1] - originY) / scale,
    ]);
  };
  const requestDraw = () => {
    frame ||= requestAnimationFrame(draw);
  };

  const moveLight = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    light = [event.clientX - rect.left, event.clientY - rect.top];
    requestDraw();
  };
  const { signal } = controller;
  addEventListener("pointermove", moveLight, { signal });
  addEventListener("pointerdown", moveLight, { signal });

  const resizeObserver = new ResizeObserver(requestDraw);
  resizeObserver.observe(canvas);

  return () => {
    controller.abort();
    resizeObserver.disconnect();
    cancelAnimationFrame(frame);
  };
};

/** カーソルを光源にして、幾何学 RAN から影を伸ばす */
export const ShadowRan = ({
  height,
  children,
}: {
  /** 高さを決めるクラス */
  height: string;
  children?: ReactNode;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) return runShadow(canvasRef.current);
  }, []);

  return (
    <div
      className={`relative touch-pan-y overflow-hidden bg-[#004c71] text-[#fbf9f2] select-none ${height}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
      />
      <svg
        viewBox={RAN_VIEW_BOX.join(" ")}
        aria-hidden="true"
        className="absolute left-1/2 -translate-1/2"
        style={{
          top: `${RAN_CENTER_Y * 100}%`,
          width: `min(${RAN_WIDTH.ratio * 100}%, ${RAN_WIDTH.max}px)`,
        }}
      >
        {SHAPES.map(({ points, color }) => (
          <polygon key={points.join()} points={points.join(" ")} fill={color} />
        ))}
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
};
