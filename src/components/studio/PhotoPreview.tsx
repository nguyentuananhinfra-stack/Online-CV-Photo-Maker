"use client";

import { useEffect, useRef } from "react";
import { drawCropped, type CropTransform, type SourceImage } from "@/lib/imaging";

/** Renders the cropped photo into a box sized by CSS (e.g. "3cm" for a near real-size preview). */
export function PhotoPreview({
  source,
  transform,
  width,
  height,
  className,
}: {
  source: SourceImage;
  transform: CropTransform;
  width: string;
  height: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const box = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(box.width * dpr));
    const h = Math.max(1, Math.round(box.height * dpr));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) drawCropped(ctx, source, transform, 0, 0, w, h);
  }, [source, transform, width, height]);

  return <canvas ref={ref} style={{ width, height }} className={className} aria-hidden="true" />;
}
