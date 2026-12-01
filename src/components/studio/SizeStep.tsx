"use client";

import { useState } from "react";
import { SIZE_PRESETS, specLine, type SizeGroup, type SizePreset } from "@/lib/sizes";
import type { SourceImage } from "@/lib/imaging";
import { IconCheck } from "../icons";
import { BitmapCanvas } from "./BitmapCanvas";
import { MobileBar, StepHeader } from "./StepHeader";

/** Small frame icon in the preset's aspect ratio. */
export function RatioIcon({ ratio, active = true }: { ratio: number; active?: boolean }) {
  const h = 26;
  const w = Math.min(26, Math.round(h * ratio));
  const hh = Math.round(w / ratio);
  return (
    <span
      aria-hidden="true"
      className={`block rounded-[3px] border-2 ${active ? "border-brand" : "border-slate-400"}`}
      style={{ width: w, height: hh }}
    />
  );
}

const TABS: { id: SizeGroup; label: string }[] = [
  { id: "paper", label: "Ảnh giấy tờ" },
  { id: "online", label: "Trực tuyến" },
];

function SizeCard({ p, on, onToggle }: { p: SizePreset; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      onClick={onToggle}
      className={`flex items-center gap-3.5 rounded-2xl bg-white p-3.5 text-left transition-colors ${
        on ? "ring-2 ring-brand" : "ring-1 ring-line hover:ring-slate-300"
      }`}
    >
      <span className="flex h-12 w-11 flex-none items-center justify-center rounded-[10px] bg-brand-soft">
        <RatioIcon ratio={p.ratio} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <strong className="text-[15px]">{p.name}</strong>
        <span className="text-xs text-muted">{p.use}</span>
        <span className="text-xs text-brand-dark tabular-nums">{specLine(p)}</span>
      </span>
      <span
        className={`flex size-6 flex-none items-center justify-center rounded-[7px] border-2 ${
          on ? "border-brand bg-brand text-white" : "border-slate-400 bg-white"
        }`}
      >
        {on && <IconCheck size={14} strokeWidth={3} />}
      </span>
    </button>
  );
}

export function SizeStep({
  source,
  selected,
  onChange,
  onBack,
  onNext,
}: {
  source: SourceImage;
  selected: string[];
  onChange: (ids: string[]) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [tab, setTab] = useState<SizeGroup>("paper");
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  const names = SIZE_PRESETS.filter((p) => selected.includes(p.id)).map((p) => p.name);
  const canNext = selected.length > 0;

  const list = (group: SizeGroup) =>
    SIZE_PRESETS.filter((p) => p.group === group).map((p) => (
      <SizeCard key={p.id} p={p} on={selected.includes(p.id)} onToggle={() => toggle(p.id)} />
    ));

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <StepHeader
        step={2}
        action={
          <button
            type="button"
            disabled={!canNext}
            onClick={onNext}
            className="rounded-[10px] bg-brand px-4 py-2.5 font-semibold text-white disabled:opacity-40"
          >
            Tiếp tục: Căn chỉnh
          </button>
        }
      />
      <MobileBar
        title="Chọn kích thước"
        subtitle="Bước 2/4 · chọn được nhiều cỡ"
        onBack={onBack}
        right={
          <div className="h-[52px] w-10 overflow-hidden rounded-md ring-1 ring-slate-300">
            <BitmapCanvas bitmap={source.bitmap} className="size-full bg-slate-100" />
          </div>
        }
      />

      {/* Mobile tabs */}
      <div className="border-b border-line bg-white px-4 pt-2 pb-3 lg:hidden">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-10 rounded-[9px] text-sm font-semibold ${
                tab === t.id ? "bg-white text-ink shadow-sm" : "text-muted"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-1 overflow-auto">
        <div className="flex flex-col gap-2.5 p-4 lg:hidden">{list(tab)}</div>

        <div className="mx-auto hidden max-w-6xl gap-8 p-8 lg:flex">
          <div className="flex flex-1 flex-col gap-8">
            <div>
              <h1 className="text-2xl font-bold">Chọn kích thước ảnh</h1>
              <p className="mt-1 text-muted">Chọn một hoặc nhiều cỡ. Mỗi cỡ được căn chỉnh riêng ở bước sau.</p>
            </div>
            {TABS.map((t) => (
              <section key={t.id} className="flex flex-col gap-3">
                <h2 className="text-sm font-bold tracking-wide text-muted uppercase">{t.label}</h2>
                <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">{list(t.id)}</div>
              </section>
            ))}
          </div>
          <aside className="flex w-[280px] flex-none flex-col gap-4 self-start rounded-[20px] border border-line bg-white p-5">
            <div className="aspect-[3/4] w-full overflow-hidden rounded-xl bg-slate-100">
              <BitmapCanvas bitmap={source.bitmap} className="size-full" />
            </div>
            <p className="text-xs text-muted">
              Ảnh gốc: {source.width} × {source.height} px
            </p>
            <button type="button" onClick={onBack} className="min-h-11 rounded-xl border border-slate-300 text-sm font-semibold">
              Đổi ảnh khác
            </button>
          </aside>
        </div>
      </main>

      <div className="sticky bottom-0 flex flex-col gap-2 border-t border-line bg-white px-4 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] lg:hidden">
        <span className="text-[13px] text-muted">
          Đã chọn: <strong className="text-ink">{names.length ? names.join(", ") : "chưa chọn"}</strong>
        </span>
        <button
          type="button"
          disabled={!canNext}
          onClick={onNext}
          className="min-h-[52px] rounded-[14px] bg-brand font-bold text-white disabled:opacity-40"
        >
          Tiếp tục căn chỉnh
        </button>
      </div>
    </div>
  );
}
