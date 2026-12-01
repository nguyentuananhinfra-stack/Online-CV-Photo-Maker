"use client";

import { useState } from "react";
import { assessQuality, DEFAULT_TRANSFORM, ZOOM_MAX, ZOOM_MIN, type CropTransform, type SourceImage } from "@/lib/imaging";
import { getPreset, type SizePreset } from "@/lib/sizes";
import { IconCenter, IconCheck, IconFlip, IconReset, IconRotate, IconWarn } from "../icons";
import { Cropper } from "./Cropper";
import { PhotoPreview } from "./PhotoPreview";
import { QualityNote, QualityTable, qualityText } from "./QualityPanel";
import { RatioIcon } from "./SizeStep";
import { StepHeader } from "./StepHeader";

function splitRotation(rotation: number) {
  const base = Math.round(rotation / 90) * 90;
  return { base, tilt: rotation - base };
}

function realSize(p: SizePreset) {
  if (p.mm) return { w: `${p.mm.w / 10}cm`, h: `${p.mm.h / 10}cm` };
  // Online sizes have no physical size; show a small 3 cm wide preview.
  return { w: "3cm", h: `${3 / p.ratio}cm` };
}

export function CropStep({
  source,
  selected,
  active,
  onActive,
  transformFor,
  setTransform,
  onBack,
  onNext,
}: {
  source: SourceImage;
  selected: string[];
  active: string;
  onActive: (id: string) => void;
  transformFor: (id: string) => CropTransform;
  setTransform: (id: string, t: CropTransform) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [sheet, setSheet] = useState(false);
  const preset = getPreset(active);
  const t = transformFor(active);
  const set = (next: CropTransform) => setTransform(active, next);
  const q = assessQuality(source, preset, t);
  const { base, tilt } = splitRotation(t.rotation);
  const presets = selected.map(getPreset);
  const size = realSize(preset);

  const tools = [
    { label: "Xoay 90°", icon: <IconRotate size={20} />, run: () => set({ ...t, rotation: t.rotation - 90 }) },
    { label: "Lật ngang", icon: <IconFlip size={20} />, run: () => set({ ...t, flip: !t.flip }) },
    { label: "Căn giữa", icon: <IconCenter size={20} />, run: () => set({ ...t, panX: 0, panY: 0 }) },
    { label: "Đặt lại", icon: <IconReset size={20} />, run: () => set(DEFAULT_TRANSFORM) },
  ];

  const zoomSlider = (dark: boolean) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`zoom-${dark ? "m" : "d"}`} className={`flex justify-between text-[13px] ${dark ? "text-slate-300" : "font-semibold"}`}>
        Thu phóng <span className={dark ? "" : "font-medium text-muted"}>{Math.round(t.zoom * 100)}%</span>
      </label>
      <input
        id={`zoom-${dark ? "m" : "d"}`}
        type="range"
        min={ZOOM_MIN}
        max={ZOOM_MAX}
        step={0.01}
        value={t.zoom}
        onChange={(e) => set({ ...t, zoom: Number(e.target.value) })}
        className={`w-full ${dark ? "dark-range" : ""}`}
      />
    </div>
  );

  const tiltSlider = (dark: boolean) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`tilt-${dark ? "m" : "d"}`} className={`flex justify-between text-[13px] ${dark ? "text-slate-300" : "font-semibold"}`}>
        Xoay nghiêng <span className={dark ? "" : "font-medium text-muted"}>{tilt.toFixed(1).replace(".0", "")}°</span>
      </label>
      <input
        id={`tilt-${dark ? "m" : "d"}`}
        type="range"
        min={-15}
        max={15}
        step={0.5}
        value={tilt}
        onChange={(e) => set({ ...t, rotation: base + Number(e.target.value) })}
        className={`w-full ${dark ? "dark-range" : ""}`}
      />
    </div>
  );

  return (
    <div className="flex h-dvh flex-col bg-studio text-white lg:bg-canvas lg:text-ink">
      <StepHeader
        step={3}
        action={
          <button type="button" onClick={onNext} className="rounded-[10px] bg-brand px-4 py-2.5 font-semibold text-white">
            Tiếp tục: Xuất ảnh
          </button>
        }
      />

      {/* Mobile top bar */}
      <div className="flex items-center justify-between px-3 pt-3 pb-1 lg:hidden">
        <button type="button" onClick={onBack} className="min-h-11 px-2 text-[15px]">
          Quay lại
        </button>
        <span className="text-[15px] font-semibold">Bước 3/4 · Căn chỉnh</span>
        <button type="button" onClick={onNext} className="min-h-11 px-2 text-[15px] font-bold text-yellow-400">
          Xong
        </button>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Desktop: selected sizes */}
        <aside className="hidden w-[280px] flex-none flex-col gap-2.5 overflow-auto border-r border-line bg-white p-5 lg:flex">
          <h2 className="text-[13px] font-bold tracking-wide text-muted uppercase">Kích thước đã chọn</h2>
          {presets.map((p) => {
            const on = p.id === active;
            const pq = assessQuality(source, p, transformFor(p.id));
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => onActive(p.id)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left ${
                  on ? "bg-brand-soft ring-2 ring-brand" : "bg-white ring-1 ring-line hover:ring-slate-300"
                }`}
              >
                <span className="flex h-10 w-8 items-center justify-center">
                  <RatioIcon ratio={p.ratio} />
                </span>
                <span className="flex flex-1 flex-col">
                  <strong className="text-[15px]">{p.name}</strong>
                  <span className="text-xs text-muted">
                    {p.ratioLabel} · {p.px.w}×{p.px.h} px
                  </span>
                </span>
                <span className={pq.level === "good" ? "text-green-700" : "text-amber-600"} aria-label={qualityText(pq, p).title}>
                  {pq.level === "good" ? <IconCheck size={16} /> : <IconWarn size={16} />}
                </span>
              </button>
            );
          })}
          <button type="button" onClick={onBack} className="mt-2 min-h-11 rounded-xl text-sm font-semibold text-brand">
            + Thêm / bớt kích thước
          </button>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col bg-studio">
          {/* Mobile: size chips */}
          <div className="flex gap-2 overflow-x-auto px-4 pt-1 pb-2 lg:hidden" role="tablist" aria-label="Kích thước">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={p.id === active}
                onClick={() => onActive(p.id)}
                className={`min-h-9 flex-none rounded-full px-3.5 text-[13px] font-semibold ${
                  p.id === active
                    ? "bg-yellow-400/15 text-yellow-200 ring-1 ring-yellow-400"
                    : "text-slate-200 ring-1 ring-white/25"
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1">
            <Cropper
              key={active}
              source={source}
              ratio={preset.ratio}
              value={t}
              onChange={set}
              label={`Vùng cắt ${preset.name}`}
              padding={20}
            />
          </div>

          <div className="flex flex-col items-center gap-3 px-4 pt-3 pb-4 lg:pb-6">
            <button
              type="button"
              onClick={() => setSheet(true)}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold lg:hidden ${
                q.level === "good" ? "bg-green-700/25 text-green-200" : "bg-amber-500/20 text-amber-200"
              }`}
            >
              {q.level === "good" ? <IconCheck size={14} /> : <IconWarn size={14} />}
              {qualityText(q, preset).title} · Chi tiết
            </button>
            <div className="w-full max-w-md lg:hidden">{zoomSlider(true)}</div>
            <div className="grid w-full max-w-md grid-cols-4 gap-2 lg:flex lg:w-auto lg:max-w-none lg:gap-2">
              {tools.map((tool) => (
                <button
                  key={tool.label}
                  type="button"
                  onClick={tool.run}
                  className="flex flex-col items-center gap-1.5 text-xs text-slate-100 lg:h-11 lg:flex-row lg:rounded-[10px] lg:bg-gray-800 lg:px-4 lg:text-sm lg:ring-1 lg:ring-gray-700"
                >
                  <span className="flex size-11 items-center justify-center rounded-full bg-white/10 lg:size-auto lg:bg-transparent">
                    {tool.icon}
                  </span>
                  {tool.label}
                </button>
              ))}
            </div>
            <p className="hidden text-[13px] text-gray-300 lg:block">
              Kéo ảnh để di chuyển · Cuộn chuột để phóng to · Phím mũi tên để chỉnh từng chút
            </p>
          </div>
        </section>

        {/* Desktop: controls and checks */}
        <aside className="hidden w-[320px] flex-none flex-col gap-5 overflow-auto border-l border-line bg-white p-5 lg:flex">
          {zoomSlider(false)}
          {tiltSlider(false)}
          <div className="flex flex-col gap-3 rounded-[14px] border border-line p-4">
            <h3 className="text-sm font-bold">Kiểm tra độ phân giải</h3>
            <QualityTable q={q} p={preset} />
            <QualityNote q={q} p={preset} />
          </div>
          <div className="mt-auto flex flex-col gap-2">
            <h3 className="text-sm font-bold">Xem trước {preset.mm ? "cỡ thật" : ""}</h3>
            <div className="flex items-end gap-3">
              <PhotoPreview
                source={source}
                transform={t}
                width={size.w}
                height={size.h}
                className="rounded-[2px] ring-1 ring-slate-300"
              />
              <span className="text-xs leading-relaxed text-muted">
                {preset.name}
                <br />
                {preset.px.w} × {preset.px.h} px
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile: resolution bottom sheet */}
      {sheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quality-title"
          className="fixed inset-0 z-30 flex items-end bg-black/50 lg:hidden"
          onClick={() => setSheet(false)}
        >
          <div className="flex w-full flex-col gap-3.5 rounded-t-3xl bg-white p-5 pb-8 text-ink" onClick={(e) => e.stopPropagation()}>
            <span className="mx-auto block h-1.5 w-10 rounded-full bg-slate-300" />
            <h2 id="quality-title" className="text-lg font-bold">
              Kiểm tra độ phân giải
            </h2>
            <div className="rounded-[14px] bg-slate-50 p-3.5">
              <QualityTable q={q} p={preset} />
            </div>
            <QualityNote q={q} p={preset} />
            {tiltSlider(false)}
            <div className="flex items-center gap-3.5">
              <PhotoPreview source={source} transform={t} width={size.w} height={size.h} className="flex-none rounded-[2px] ring-1 ring-slate-300" />
              <span className="text-xs leading-relaxed text-muted">
                Xem trước gần cỡ thật. Ảnh sẽ không bị phóng to giả để đạt 300 DPI.
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={onBack} className="min-h-12 rounded-xl ring-1 ring-slate-300 text-sm font-semibold">
                Đổi kích thước
              </button>
              <button type="button" onClick={() => setSheet(false)} className="min-h-12 rounded-xl bg-brand text-sm font-bold text-white">
                Tiếp tục căn chỉnh
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
