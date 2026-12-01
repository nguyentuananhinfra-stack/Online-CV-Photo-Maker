import { zipSync } from "fflate";
import { mmToPx, PRINT_DPI, type SizePreset } from "./sizes";

export type OutputFormat = "jpg" | "png";

export interface SourceImage {
  bitmap: ImageBitmap;
  width: number;
  height: number;
  name: string;
}

/**
 * Where the photo sits inside the crop frame.
 * zoom 1 = the photo just covers the frame. pan is measured in source pixels,
 * from the frame centre to the photo centre, in frame (unrotated) space.
 */
export interface CropTransform {
  zoom: number;
  panX: number;
  panY: number;
  /** Degrees, includes 90° steps plus fine tilt. */
  rotation: number;
  flip: boolean;
}

export const DEFAULT_TRANSFORM: CropTransform = { zoom: 1, panX: 0, panY: 0, rotation: 0, flip: false };
export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 5;

export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function loadImageFile(file: File | Blob, name = "anh"): Promise<SourceImage> {
  if (file.type && !ACCEPTED_TYPES.includes(file.type)) {
    throw new Error("Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP.");
  }
  // imageOrientation: "from-image" applies the EXIF rotation from phone cameras.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  return { bitmap, width: bitmap.width, height: bitmap.height, name };
}

/** Display/output scale (target px per source px) for a frame of the given size. */
export function frameScale(
  src: { width: number; height: number },
  frameW: number,
  frameH: number,
  zoom: number,
  rotation = 0,
) {
  // A quarter turn swaps which side has to cover the frame width.
  const quarter = Math.abs(Math.round(rotation / 90)) % 2 === 1;
  const sw = quarter ? src.height : src.width;
  const sh = quarter ? src.width : src.height;
  const cover = Math.max(frameW / sw, frameH / sh);
  return cover * zoom;
}

/** How many source pixels fall across the crop frame width. */
export function cropSourceWidth(
  src: { width: number; height: number },
  ratio: number,
  zoom: number,
  rotation = 0,
) {
  // Frame of width 1 and height 1/ratio, measured in "frame units".
  const k = frameScale(src, 1, 1 / ratio, zoom, rotation);
  return 1 / k;
}

export interface Quality {
  /** Source pixels available across the crop. */
  available: { w: number; h: number };
  /** Pixels this size needs. */
  required: { w: number; h: number };
  /** Effective print resolution if printed at the physical size. */
  effectiveDpi?: number;
  level: "good" | "ok" | "low";
}

export function assessQuality(src: SourceImage, preset: SizePreset, t: CropTransform): Quality {
  const w = cropSourceWidth(src, preset.ratio, t.zoom, t.rotation);
  const available = { w: Math.round(w), h: Math.round(w / preset.ratio) };
  if (preset.mm) {
    const dpi = Math.round(w / (preset.mm.w / 25.4));
    const level = dpi >= PRINT_DPI ? "good" : dpi >= 200 ? "ok" : "low";
    return { available, required: preset.px, effectiveDpi: dpi, level };
  }
  const min = preset.minPx ?? preset.px;
  const level = available.w >= preset.px.w ? "good" : available.w >= min.w ? "ok" : "low";
  return { available, required: preset.px, level };
}

/** Pixel size to export. Print sizes keep their exact 300 DPI size; online sizes never upscale. */
export function outputSize(src: SourceImage, preset: SizePreset, t: CropTransform) {
  if (preset.mm) return { ...preset.px };
  const w = Math.min(preset.px.w, Math.floor(cropSourceWidth(src, preset.ratio, t.zoom, t.rotation)));
  const safeW = Math.max(1, w);
  return { w: safeW, h: Math.max(1, Math.round(safeW / preset.ratio)) };
}

/** Draw the photo into a W×H region using the same maths as the on-screen cropper. */
export function drawCropped(
  ctx: CanvasRenderingContext2D,
  src: SourceImage,
  t: CropTransform,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const k = frameScale(src, w, h, t.zoom, t.rotation);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, w, h);
  ctx.translate(x + w / 2 + t.panX * k, y + h / 2 + t.panY * k);
  ctx.rotate((t.rotation * Math.PI) / 180);
  if (t.flip) ctx.scale(-1, 1);
  ctx.scale(k, k);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src.bitmap, -src.width / 2, -src.height / 2);
  ctx.restore();
}

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Trình duyệt không hỗ trợ Canvas.");
  return { canvas, ctx };
}

export function renderPhoto(src: SourceImage, preset: SizePreset, t: CropTransform) {
  const size = outputSize(src, preset, t);
  const { canvas, ctx } = makeCanvas(size.w, size.h);
  drawCropped(ctx, src, t, 0, 0, size.w, size.h);
  return canvas;
}

export interface SheetLayout {
  paperPx: { w: number; h: number };
  cols: number;
  rows: number;
  count: number;
  landscape: boolean;
}

const SHEET_MARGIN_MM = 4;
const SHEET_GAP_MM = 2;

/** Fit as many photos as possible on the paper, trying both orientations. */
export function sheetLayout(preset: SizePreset, paperMm: { w: number; h: number }): SheetLayout | null {
  if (!preset.mm) return null;
  const fit = (pw: number, ph: number) => {
    const cols = Math.floor((pw - 2 * SHEET_MARGIN_MM + SHEET_GAP_MM) / (preset.mm!.w + SHEET_GAP_MM));
    const rows = Math.floor((ph - 2 * SHEET_MARGIN_MM + SHEET_GAP_MM) / (preset.mm!.h + SHEET_GAP_MM));
    return { cols: Math.max(0, cols), rows: Math.max(0, rows) };
  };
  const long = Math.max(paperMm.w, paperMm.h);
  const short = Math.min(paperMm.w, paperMm.h);
  const a = fit(long, short);
  const b = fit(short, long);
  const landscape = a.cols * a.rows >= b.cols * b.rows;
  const best = landscape ? a : b;
  const pw = landscape ? long : short;
  const ph = landscape ? short : long;
  return {
    paperPx: { w: mmToPx(pw), h: mmToPx(ph) },
    cols: best.cols,
    rows: best.rows,
    count: best.cols * best.rows,
    landscape,
  };
}

export function renderSheet(src: SourceImage, preset: SizePreset, t: CropTransform, paperMm: { w: number; h: number }) {
  const layout = sheetLayout(preset, paperMm);
  if (!layout || layout.count === 0 || !preset.mm) return null;
  const { canvas, ctx } = makeCanvas(layout.paperPx.w, layout.paperPx.h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const pw = mmToPx(preset.mm.w);
  const ph = mmToPx(preset.mm.h);
  const gap = mmToPx(SHEET_GAP_MM);
  const gridW = layout.cols * pw + (layout.cols - 1) * gap;
  const gridH = layout.rows * ph + (layout.rows - 1) * gap;
  const x0 = Math.round((canvas.width - gridW) / 2);
  const y0 = Math.round((canvas.height - gridH) / 2);
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      const x = x0 + c * (pw + gap);
      const y = y0 + r * (ph + gap);
      drawCropped(ctx, src, t, x, y, pw, ph);
      // Cut guide just outside each photo.
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(x - 0.5, y - 0.5, pw + 1, ph + 1);
      ctx.setLineDash([]);
    }
  }
  return { canvas, layout };
}

// ---------- Encoding with real DPI metadata ----------

function canvasToBlob(canvas: HTMLCanvasElement, format: OutputFormat, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Không xuất được ảnh."))),
      format === "jpg" ? "image/jpeg" : "image/png",
      format === "jpg" ? quality : undefined,
    );
  });
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Add a pHYs chunk right after IHDR so print software knows the DPI. */
export function setPngDpi(png: Uint8Array, dpi: number): Uint8Array {
  const ppm = Math.round(dpi / 0.0254);
  const ihdrEnd = 8 + 4 + 4 + 13 + 4; // signature + IHDR (len, type, data, crc)
  const chunk = new Uint8Array(4 + 4 + 9 + 4);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  view.setUint32(8, ppm);
  view.setUint32(12, ppm);
  chunk[16] = 1; // unit: metre
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  // Drop any existing pHYs chunk.
  const parts: Uint8Array[] = [png.subarray(0, ihdrEnd), chunk];
  let off = ihdrEnd;
  const dv = new DataView(png.buffer, png.byteOffset, png.byteLength);
  while (off < png.length) {
    const len = dv.getUint32(off);
    const type = String.fromCharCode(...png.subarray(off + 4, off + 8));
    const end = off + 12 + len;
    if (type !== "pHYs") parts.push(png.subarray(off, end));
    off = end;
  }
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/** Write the DPI into the JFIF header (or add one if missing). */
export function setJpegDpi(jpg: Uint8Array, dpi: number): Uint8Array {
  const isJfif =
    jpg[2] === 0xff && jpg[3] === 0xe0 && jpg[6] === 0x4a && jpg[7] === 0x46 && jpg[8] === 0x49 && jpg[9] === 0x46;
  if (isJfif) {
    const out = jpg.slice();
    out[13] = 1; // dots per inch
    out[14] = dpi >> 8;
    out[15] = dpi & 0xff;
    out[16] = dpi >> 8;
    out[17] = dpi & 0xff;
    return out;
  }
  const app0 = new Uint8Array([
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, dpi >> 8, dpi & 0xff, dpi >> 8, dpi & 0xff,
    0x00, 0x00,
  ]);
  const out = new Uint8Array(jpg.length + app0.length);
  out.set(jpg.subarray(0, 2), 0);
  out.set(app0, 2);
  out.set(jpg.subarray(2), 2 + app0.length);
  return out;
}

export async function encodeCanvas(canvas: HTMLCanvasElement, format: OutputFormat, quality: number, dpi = PRINT_DPI) {
  const blob = await canvasToBlob(canvas, format, quality);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const withDpi = format === "jpg" ? setJpegDpi(bytes, dpi) : setPngDpi(bytes, dpi);
  return new Blob([withDpi as BlobPart], { type: format === "jpg" ? "image/jpeg" : "image/png" });
}

export async function zipFiles(files: { name: string; blob: Blob }[]) {
  const entries: Record<string, Uint8Array> = {};
  for (const f of files) entries[f.name] = new Uint8Array(await f.blob.arrayBuffer());
  // Images are already compressed, so store them as-is.
  const data = zipSync(entries, { level: 0 });
  return new Blob([data as BlobPart], { type: "application/zip" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function fileName(preset: SizePreset, format: OutputFormat, suffix = "") {
  const base = preset.mm ? `anh-the-${preset.id}cm-300dpi` : `anh-${preset.id}`;
  return `${base}${suffix}.${format}`;
}

export function formatBytes(n: number) {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}
