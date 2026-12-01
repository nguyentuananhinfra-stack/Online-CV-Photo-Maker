"use client";

import { useEffect, useMemo, useState } from "react";
import {
  assessQuality,
  downloadBlob,
  encodeCanvas,
  fileName,
  formatBytes,
  outputSize,
  renderPhoto,
  renderSheet,
  sheetLayout,
  zipFiles,
  type CropTransform,
  type OutputFormat,
  type SourceImage,
} from "@/lib/imaging";
import { getPreset, PAPERS, PRINT_DPI, type PaperId } from "@/lib/sizes";
import { IconBack, IconDownload } from "../icons";
import { Logo } from "../Logo";
import { PhotoPreview } from "./PhotoPreview";
import { QualityNote } from "./QualityPanel";

type Mode = "single" | "sheet" | "pack";

interface Built {
  blob: Blob;
  name: string;
  url: string;
  info: { print: string; px: string };
}

export function ExportStep({
  source,
  selected,
  active,
  onActive,
  transformFor,
  onBack,
  onRestart,
}: {
  source: SourceImage;
  selected: string[];
  active: string;
  onActive: (id: string) => void;
  transformFor: (id: string) => CropTransform;
  onBack: () => void;
  onRestart: () => void;
}) {
  const preset = getPreset(active);
  const canSheet = Boolean(preset.mm);
  const [modeChoice, setMode] = useState<Mode>(canSheet ? "sheet" : "single");
  const mode: Mode = modeChoice === "sheet" && !canSheet ? "single" : modeChoice;
  const [format, setFormat] = useState<OutputFormat>("jpg");
  const [quality, setQuality] = useState(92);
  const [paperId, setPaperId] = useState<PaperId>("4r");
  const [built, setBuilt] = useState<Built | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const t = transformFor(active);
  const q = assessQuality(source, preset, t);
  const paper = PAPERS.find((p) => p.id === paperId)!;
  const layout = useMemo(() => sheetLayout(preset, paper.mm), [preset, paper]);
  const presets = selected.map(getPreset);
  const transformsKey = JSON.stringify(selected.map((id) => transformFor(id)));

  // Build the real file whenever options change, so size and preview are exact.
  useEffect(() => {
    let cancelled = false;
    let url = "";
    const timer = setTimeout(async () => {
      setBusy(true);
      setError("");
      try {
        const qv = quality / 100;
        let result: Omit<Built, "url">;
        if (mode === "single") {
          const canvas = renderPhoto(source, preset, t);
          const size = outputSize(source, preset, t);
          result = {
            blob: await encodeCanvas(canvas, format, qv),
            name: fileName(preset, format),
            info: {
              print: preset.mm ? `${preset.mm.w / 10} × ${preset.mm.h / 10} cm` : "Dùng trên web",
              px: `${size.w} × ${size.h} px`,
            },
          };
        } else if (mode === "sheet") {
          const sheet = renderSheet(source, preset, t, paper.mm);
          if (!sheet) throw new Error("Kích thước này không vừa khổ giấy đã chọn.");
          result = {
            blob: await encodeCanvas(sheet.canvas, format, qv),
            name: fileName(preset, format, `-to-in-${paper.id}-${sheet.layout.count}anh`),
            info: {
              print: `${paper.name} · ${sheet.layout.count} ảnh`,
              px: `${sheet.layout.paperPx.w} × ${sheet.layout.paperPx.h} px`,
            },
          };
        } else {
          const files = [];
          for (const id of selected) {
            const p = getPreset(id);
            const tr = transformFor(id);
            files.push({ name: fileName(p, format), blob: await encodeCanvas(renderPhoto(source, p, tr), format, qv) });
          }
          result = {
            blob: await zipFiles(files),
            name: `anh-ho-so-${selected.length}-kich-thuoc.zip`,
            info: { print: presets.map((p) => p.name).join(", "), px: `${files.length} file` },
          };
        }
        if (cancelled) return;
        url = URL.createObjectURL(result.blob);
        setBuilt({ ...result, url });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Không xuất được ảnh.");
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
    // transformsKey covers the per-size transforms.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, format, quality, paperId, active, source, transformsKey]);

  const download = () => built && downloadBlob(built.blob, built.name);

  const modes: { id: Mode; label: string; hint: string; disabled?: boolean }[] = [
    { id: "single", label: `Ảnh đơn ${preset.name}`, hint: "Dùng để gửi hoặc in lẻ" },
    {
      id: "sheet",
      label: layout ? `Tờ in ${paper.name} · ${layout.count} ảnh` : "Tờ in nhiều ảnh",
      hint: canSheet ? "Mang ra tiệm in, có vạch cắt" : "Chỉ dành cho ảnh in (2x3, 3x4, 4x6)",
      disabled: !canSheet,
    },
    {
      id: "pack",
      label: `Tất cả cỡ đã chọn (.zip)`,
      hint: presets.map((p) => p.name).join(" + "),
    },
  ];

  const ctaLabel =
    mode === "single" ? "Tải ảnh" : mode === "sheet" ? "Tải tờ in" : "Tải file .zip";

  const controls = (
    <div className="flex flex-col gap-5">
      {presets.length > 1 && mode !== "pack" && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold">Kích thước</span>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p.id === active}
                onClick={() => onActive(p.id)}
                className={`min-h-9 rounded-full px-3.5 text-[13px] font-semibold ring-1 ${
                  p.id === active ? "bg-brand text-white ring-brand" : "bg-white ring-slate-300"
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-bold">Kiểu tải</legend>
        {modes.map((m) => (
          <label
            key={m.id}
            className={`flex cursor-pointer items-center gap-3 rounded-[14px] bg-white px-3.5 py-3 ${
              mode === m.id ? "ring-2 ring-brand" : "ring-1 ring-line"
            } ${m.disabled ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <input
              type="radio"
              name="mode"
              value={m.id}
              checked={mode === m.id}
              disabled={m.disabled}
              onChange={() => setMode(m.id)}
              className="size-5 accent-brand"
            />
            <span className="flex flex-col">
              <strong className="text-[15px]">{m.label}</strong>
              <span className="text-xs text-muted">{m.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {mode === "sheet" && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold">Khổ giấy</span>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {PAPERS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={paperId === p.id}
                onClick={() => setPaperId(p.id)}
                className={`min-h-10 rounded-[9px] text-sm font-semibold ${paperId === p.id ? "bg-white shadow-sm" : "text-muted"}`}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-sm font-bold">Định dạng</span>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          {(["jpg", "png"] as const).map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={format === f}
              onClick={() => setFormat(f)}
              className={`flex min-h-12 flex-col items-center justify-center rounded-[9px] ${format === f ? "bg-white shadow-sm" : "text-muted"}`}
            >
              <strong className="text-[15px] text-ink">{f.toUpperCase()}</strong>
              <span className="text-xs text-muted">{f === "jpg" ? "Nhẹ, hợp để in và gửi" : "Không nén mất dữ liệu"}</span>
            </button>
          ))}
        </div>
      </div>

      {format === "jpg" && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="jpg-quality" className="flex justify-between text-sm font-bold">
            Chất lượng JPG
            <span className="font-medium text-muted">
              {quality} · {quality >= 90 ? "Cao" : quality >= 80 ? "Khá" : "Vừa"}
            </span>
          </label>
          <input
            id="jpg-quality"
            type="range"
            min={60}
            max={100}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
          />
          <span className="text-xs text-muted">Khuyên dùng 90–95 khi in, 80–85 khi tải lên web.</span>
        </div>
      )}

      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2.5 rounded-[14px] bg-slate-50 p-4 text-sm">
        <dt className="text-muted">Kích thước in</dt>
        <dd className="text-right font-bold">{built?.info.print ?? "…"}</dd>
        <dt className="text-muted">Kích thước pixel</dt>
        <dd className="text-right font-bold tabular-nums">{built?.info.px ?? "…"}</dd>
        <dt className="text-muted">Độ phân giải</dt>
        <dd className="text-right font-bold">{PRINT_DPI} DPI</dd>
        <dt className="text-muted">Dung lượng</dt>
        <dd className="text-right font-bold">{built ? formatBytes(built.blob.size) : "…"}</dd>
      </dl>

      {mode !== "pack" && <QualityNote q={q} p={preset} />}
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );

  const downloadButton = (
    <button
      type="button"
      onClick={download}
      disabled={!built || busy}
      className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-[14px] bg-brand font-bold text-white disabled:opacity-50"
    >
      <IconDownload size={20} />
      {busy ? "Đang chuẩn bị…" : `${ctaLabel} (${format.toUpperCase()})`}
    </button>
  );

  const preview = (
    <div className="flex min-h-[220px] w-full items-center justify-center rounded-[18px] bg-slate-200 p-4 lg:min-h-[460px] lg:p-10">
      {mode === "pack" ? (
        <div className="flex flex-wrap items-end justify-center gap-5">
          {presets.map((p) => {
            const tr = transformFor(p.id);
            const h = 150;
            return (
              <div key={p.id} className="flex flex-col items-center gap-2">
                <PhotoPreview source={source} transform={tr} width={`${h * p.ratio}px`} height={`${h}px`} className="shadow-md" />
                <span className="text-xs font-semibold">{p.name}</span>
              </div>
            );
          })}
        </div>
      ) : built ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={built.url}
          alt={mode === "sheet" ? "Xem trước tờ in" : "Xem trước ảnh xuất"}
          className={`max-h-[56vh] max-w-full bg-white object-contain shadow-lg ${mode === "single" ? "max-h-[40vh] lg:max-h-[50vh]" : ""}`}
        />
      ) : (
        <span className="text-sm text-muted">Đang tạo bản xem trước…</span>
      )}
    </div>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex items-center justify-between gap-4 border-b border-line bg-white px-3 py-2.5 lg:px-6 lg:py-3">
        <button type="button" onClick={onBack} className="flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-slate-700">
          <IconBack size={20} /> <span className="hidden sm:inline">Quay lại căn chỉnh</span>
        </button>
        <strong className="text-[16px]">
          <span className="hidden lg:inline">Bước 4 / 4 · </span>Xuất ảnh
        </strong>
        <div className="flex items-center gap-4">
          <button type="button" onClick={onRestart} className="text-sm text-muted">
            Làm ảnh mới
          </button>
          <span className="hidden lg:block">
            <Logo />
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 pb-28 lg:flex-row lg:items-start lg:gap-8 lg:p-8">
        <section className="flex min-w-0 flex-1 flex-col gap-3">
          {preview}
          {mode === "sheet" && (
            <p className="text-[13px] text-muted">
              Khi in, chọn “Kích thước thực / 100%”, không chọn “Vừa trang”, để mỗi ảnh đúng {preset.name}.
            </p>
          )}
        </section>
        <aside className="flex w-full flex-col gap-5 lg:w-[390px] lg:flex-none lg:rounded-[20px] lg:border lg:border-line lg:bg-white lg:p-6">
          {controls}
          <div className="hidden lg:block">{downloadButton}</div>
        </aside>
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-white px-4 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] lg:hidden">
        {downloadButton}
      </div>
    </div>
  );
}
