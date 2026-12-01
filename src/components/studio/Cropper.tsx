"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { frameScale, ZOOM_MAX, ZOOM_MIN, type CropTransform, type SourceImage } from "@/lib/imaging";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Interactive crop stage: drag to move, wheel / pinch to zoom, arrow keys to nudge.
 * Uses the same maths as the exporter, so what you see is what gets saved.
 */
export function Cropper({
  source,
  ratio,
  value,
  onChange,
  padding = 32,
  maxFrameHeight = 560,
  label,
}: {
  source: SourceImage;
  ratio: number;
  value: CropTransform;
  onChange: (t: CropTransform) => void;
  padding?: number;
  maxFrameHeight?: number;
  label: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const valueRef = useRef(value);
  useLayoutEffect(() => {
    valueRef.current = value;
  }, [value]);
  const frameRef = useRef({ x: 0, y: 0, w: 0, h: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  const clampT = useCallback(
    (t: CropTransform): CropTransform => {
      const lim = Math.max(source.width, source.height);
      return {
        ...t,
        zoom: clamp(t.zoom, ZOOM_MIN, ZOOM_MAX),
        panX: clamp(t.panX, -lim, lim),
        panY: clamp(t.panY, -lim, lim),
      };
    },
    [source],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const box = wrap.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const W = Math.max(1, Math.round(box.width * dpr));
    const H = Math.max(1, Math.round(box.height * dpr));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Largest frame of the right ratio that fits.
    const pad = padding * dpr;
    let fh = Math.min(H - 2 * pad, maxFrameHeight * dpr);
    let fw = fh * ratio;
    if (fw > W - 2 * pad) {
      fw = W - 2 * pad;
      fh = fw / ratio;
    }
    fw = Math.max(fw, 10);
    fh = Math.max(fh, 10);
    const fx = (W - fw) / 2;
    const fy = (H - fh) / 2;
    frameRef.current = { x: fx / dpr, y: fy / dpr, w: fw / dpr, h: fh / dpr };

    const t = valueRef.current;
    const k = frameScale(source, fw, fh, t.zoom, t.rotation);

    ctx.fillStyle = "#111827";
    ctx.fillRect(0, 0, W, H);
    // White paper behind the photo inside the frame (matches export).
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(fx, fy, fw, fh);

    ctx.save();
    ctx.translate(fx + fw / 2 + t.panX * k, fy + fh / 2 + t.panY * k);
    ctx.rotate((t.rotation * Math.PI) / 180);
    if (t.flip) ctx.scale(-1, 1);
    ctx.scale(k, k);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source.bitmap, -source.width / 2, -source.height / 2);
    ctx.restore();

    // Dim everything outside the frame.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.rect(fx, fy, fw, fh);
    ctx.fillStyle = "rgba(17, 24, 39, 0.72)";
    ctx.fill("evenodd");
    ctx.restore();

    // Rule-of-thirds grid.
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1 * dpr;
    ctx.beginPath();
    for (let i = 1; i < 3; i++) {
      ctx.moveTo(fx + (fw * i) / 3, fy);
      ctx.lineTo(fx + (fw * i) / 3, fy + fh);
      ctx.moveTo(fx, fy + (fh * i) / 3);
      ctx.lineTo(fx + fw, fy + (fh * i) / 3);
    }
    ctx.stroke();

    // Head guide: the face should sit inside this oval, crown touching the top.
    const ow = Math.min(fw * 0.46, fh * 0.42);
    const oh = Math.min(fh * 0.52, ow * 1.45);
    ctx.save();
    ctx.setLineDash([7 * dpr, 6 * dpr]);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    ctx.ellipse(fx + fw / 2, fy + fh * 0.08 + oh / 2, ow / 2, oh / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Shoulder line.
    ctx.beginPath();
    ctx.moveTo(fx + fw * 0.12, fy + fh * 0.78);
    ctx.lineTo(fx + fw * 0.88, fy + fh * 0.78);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 1.5 * dpr;
    ctx.stroke();
    ctx.restore();

    // Frame border and corner handles.
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2 * dpr;
    ctx.strokeRect(fx, fy, fw, fh);
    const c = 22 * dpr;
    ctx.lineWidth = 4 * dpr;
    ctx.beginPath();
    for (const [x, y, sx, sy] of [
      [fx, fy, 1, 1],
      [fx + fw, fy, -1, 1],
      [fx, fy + fh, 1, -1],
      [fx + fw, fy + fh, -1, -1],
    ]) {
      ctx.moveTo(x, y + sy * c);
      ctx.lineTo(x, y);
      ctx.lineTo(x + sx * c, y);
    }
    ctx.stroke();
  }, [source, ratio, padding, maxFrameHeight]);

  useEffect(() => {
    const id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [draw, value]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => draw());
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [draw]);

  // Wheel zoom needs a non-passive listener to stop page scroll.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const t = valueRef.current;
      onChange(clampT({ ...t, zoom: t.zoom * Math.exp(-e.deltaY * 0.0015) }));
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [onChange, clampT]);

  const scaleNow = () => {
    const f = frameRef.current;
    const t = valueRef.current;
    return frameScale(source, f.w, f.h, t.zoom, t.rotation);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: valueRef.current.zoom };
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const t = valueRef.current;
    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      onChange(clampT({ ...t, zoom: (pinch.current.zoom * d) / pinch.current.dist }));
      return;
    }
    const k = scaleNow();
    onChange(clampT({ ...t, panX: t.panX + (e.clientX - prev.x) / k, panY: t.panY + (e.clientY - prev.y) / k }));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const t = valueRef.current;
    const step = (e.shiftKey ? 10 : 2) / scaleNow();
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (moves[e.key]) {
      e.preventDefault();
      onChange(clampT({ ...t, panX: t.panX + moves[e.key][0], panY: t.panY + moves[e.key][1] }));
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      onChange(clampT({ ...t, zoom: t.zoom * 1.05 }));
    } else if (e.key === "-") {
      e.preventDefault();
      onChange(clampT({ ...t, zoom: t.zoom / 1.05 }));
    }
  };

  return (
    <div ref={wrapRef} className="relative size-full min-h-0">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label={`${label}. Kéo để di chuyển, cuộn hoặc chụm hai ngón để phóng to, phím mũi tên để chỉnh nhỏ.`}
        className="absolute inset-0 size-full cursor-grab touch-none outline-none focus-visible:ring-4 focus-visible:ring-brand/60 active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}
