"use client";

import { ReactNode, useEffect, useRef } from "react";

import { BLEED_SECONDS, createBleedRenderer } from "./bleed";

type Renderer = NonNullable<ReturnType<typeof createBleedRenderer>>;
type Blot = ReturnType<Renderer["create"]> & { age: number };

const MAX_BLOTS = 8;

const runBleeding = (root: HTMLElement, layer: HTMLElement) => {
  let renderer: Renderer | null | undefined;
  let blots: Blot[] = [];
  let frame = 0;
  let last = 0;

  const tick = (now: number) => {
    const delta = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    blots = blots.filter((blot) => {
      blot.age += delta;
      if (blot.age < BLEED_SECONDS) {
        renderer?.draw(blot, blot.age);
        return true;
      }
      blot.canvas.remove();
      return false;
    });
    // にじみが消えたら、次に押されるまで何も描かない
    frame = blots.length ? requestAnimationFrame(tick) : 0;
  };

  const onClick = (event: MouseEvent) => {
    const onLink =
      event.target instanceof Element && event.target.closest("a, button");
    if (onLink || getSelection()?.toString()) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // 押されるまで WebGL を用意しない
    if (renderer === undefined) renderer = createBleedRenderer();
    if (!renderer) return;

    const rect = layer.getBoundingClientRect();
    const blot = {
      ...renderer.create(event.clientX - rect.left, event.clientY - rect.top),
      age: 0,
    };
    layer.append(blot.canvas);
    blots.push(blot);
    if (blots.length > MAX_BLOTS) blots.shift()?.canvas.remove();
    if (!frame) {
      last = 0;
      frame = requestAnimationFrame(tick);
    }
  };
  root.addEventListener("click", onClick);

  return () => {
    root.removeEventListener("click", onClick);
    cancelAnimationFrame(frame);
    blots.forEach(({ canvas }) => canvas.remove());
    renderer?.dispose();
  };
};

/** 押した所に、白に近い藍がにじむ布 */
export const BleedingCloth = ({ children }: { children: ReactNode }) => {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const root = layer?.parentElement;
    if (!layer || !root) return;
    return runBleeding(root, layer);
  }, []);

  return (
    <>
      <div
        ref={layerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-x-clip"
      />
      <div className="relative">{children}</div>
    </>
  );
};
