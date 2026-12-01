export const PRINT_DPI = 300;
const MM_PER_INCH = 25.4;

export type SizeGroup = "paper" | "online";

export interface SizePreset {
  id: string;
  name: string;
  group: SizeGroup;
  use: string;
  /** Aspect ratio as width / height. */
  ratio: number;
  ratioLabel: string;
  /** Physical print size, only for paper photos. */
  mm?: { w: number; h: number };
  /** Output pixels. For paper photos this is the exact 300 DPI size. */
  px: { w: number; h: number };
  /** Lowest acceptable pixels for online use (below this we warn). */
  minPx?: { w: number; h: number };
}

export function mmToPx(mm: number, dpi = PRINT_DPI) {
  return Math.round((mm / MM_PER_INCH) * dpi);
}

function paper(id: string, name: string, use: string, wMm: number, hMm: number, ratioLabel: string): SizePreset {
  return {
    id,
    name,
    group: "paper",
    use,
    ratio: wMm / hMm,
    ratioLabel,
    mm: { w: wMm, h: hMm },
    px: { w: mmToPx(wMm), h: mmToPx(hMm) },
  };
}

// Online sizes are recommendations; check each platform's current guidance before release.
export const SIZE_PRESETS: SizePreset[] = [
  paper("2x3", "2x3 cm", "Hồ sơ, thẻ học sinh", 20, 30, "2:3"),
  paper("3x4", "3x4 cm", "CCCD, hồ sơ xin việc", 30, 40, "3:4"),
  paper("4x6", "4x6 cm", "Hộ chiếu, giấy tờ", 40, 60, "2:3"),
  {
    id: "square",
    name: "Vuông 1:1",
    group: "paper",
    use: "Ảnh đại diện chung",
    ratio: 1,
    ratioLabel: "1:1",
    px: { w: 800, h: 800 },
    minPx: { w: 400, h: 400 },
  },
  {
    id: "portrait45",
    name: "Chân dung 4:5",
    group: "paper",
    use: "CV dạng thiết kế, in ấn",
    ratio: 4 / 5,
    ratioLabel: "4:5",
    px: { w: 800, h: 1000 },
    minPx: { w: 400, h: 500 },
  },
  {
    id: "cv",
    name: "CV / Resume",
    group: "online",
    use: "Chèn vào Word, PDF",
    ratio: 3 / 4,
    ratioLabel: "3:4",
    px: { w: 600, h: 800 },
    minPx: { w: 300, h: 400 },
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    group: "online",
    use: "Ảnh hồ sơ",
    ratio: 1,
    ratioLabel: "1:1",
    px: { w: 800, h: 800 },
    minPx: { w: 400, h: 400 },
  },
  {
    id: "upwork",
    name: "Upwork",
    group: "online",
    use: "Ảnh hồ sơ",
    ratio: 1,
    ratioLabel: "1:1",
    px: { w: 800, h: 800 },
    minPx: { w: 250, h: 250 },
  },
  {
    id: "recruit",
    name: "Hồ sơ tuyển dụng",
    group: "online",
    use: "TopCV, VietnamWorks…",
    ratio: 3 / 4,
    ratioLabel: "3:4",
    px: { w: 600, h: 800 },
    minPx: { w: 300, h: 400 },
  },
];

export function getPreset(id: string): SizePreset {
  const p = SIZE_PRESETS.find((s) => s.id === id);
  if (!p) throw new Error(`Unknown size preset: ${id}`);
  return p;
}

export function isPrint(p: SizePreset) {
  return Boolean(p.mm);
}

export function formatPx(px: { w: number; h: number }) {
  return `${px.w} × ${px.h} px`;
}

export function specLine(p: SizePreset) {
  return p.mm ? `Tỷ lệ ${p.ratioLabel} · ${formatPx(p.px)} @300 DPI` : `Tỷ lệ ${p.ratioLabel} · ${formatPx(p.px)}`;
}

export const PAPERS = [
  { id: "4r", name: "10 × 15 cm (4R)", mm: { w: 152.4, h: 101.6 } },
  { id: "a4", name: "Khổ A4", mm: { w: 210, h: 297 } },
] as const;

export type PaperId = (typeof PAPERS)[number]["id"];
