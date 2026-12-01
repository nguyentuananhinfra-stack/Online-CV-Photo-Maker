import type { Quality } from "@/lib/imaging";
import type { SizePreset } from "@/lib/sizes";
import { IconCheck, IconWarn } from "../icons";

export function qualityText(q: Quality, p: SizePreset) {
  if (p.mm) {
    if (q.level === "good") return { title: "Đủ nét để in", body: `Ảnh gốc đủ pixel cho ${p.name} ở 300 DPI.` };
    if (q.level === "ok")
      return {
        title: "Tạm được khi in",
        body: `In ${p.name} đạt khoảng ${q.effectiveDpi} DPI, thấp hơn mức 300 DPI khuyến nghị. Thu nhỏ ảnh để lấy vùng rộng hơn sẽ nét hơn.`,
      };
    return {
      title: "Có thể bị nhòe khi in",
      body: `Vùng cắt chỉ có ${q.available.w} × ${q.available.h} px, in ${p.name} sẽ đạt khoảng ${q.effectiveDpi} DPI. Hãy thu nhỏ ảnh hoặc chụp lại gần hơn. Vẫn dùng được cho CV và web.`,
    };
  }
  if (q.level === "good") return { title: "Đủ nét", body: `Xuất đúng ${q.required.w} × ${q.required.h} px.` };
  if (q.level === "ok")
    return {
      title: "Dùng được",
      body: `Ảnh sẽ xuất ở ${q.available.w} × ${q.available.h} px (không phóng to giả), vẫn trên mức tối thiểu.`,
    };
  return {
    title: "Ảnh hơi nhỏ",
    body: `Vùng cắt chỉ có ${q.available.w} × ${q.available.h} px, dưới mức nên dùng. Hãy thu nhỏ ảnh hoặc dùng ảnh gốc lớn hơn.`,
  };
}

const TONE = {
  good: "bg-green-100 text-green-900 ring-green-200",
  ok: "bg-amber-50 text-amber-900 ring-amber-200",
  low: "bg-amber-50 text-amber-900 ring-amber-300",
} as const;

export function QualityNote({ q, p }: { q: Quality; p: SizePreset }) {
  const t = qualityText(q, p);
  return (
    <div role="status" className={`flex gap-2.5 rounded-xl p-3 ring-1 ${TONE[q.level]}`}>
      <span className="mt-0.5 flex-none">{q.level === "good" ? <IconCheck size={18} /> : <IconWarn size={18} />}</span>
      <div className="flex flex-col gap-1">
        <strong className="text-sm">{t.title}</strong>
        <span className="text-[13px] leading-relaxed">{t.body}</span>
      </div>
    </div>
  );
}

export function QualityTable({ q, p }: { q: Quality; p: SizePreset }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 text-[13px]">
      <dt className="text-muted">Vùng cắt từ ảnh gốc</dt>
      <dd className="text-right font-bold tabular-nums">
        {q.available.w} × {q.available.h} px
      </dd>
      <dt className="text-muted">{p.mm ? `Cần cho ${p.name} @300 DPI` : `Khuyến nghị cho ${p.name}`}</dt>
      <dd className="text-right font-bold tabular-nums">
        {q.required.w} × {q.required.h} px
      </dd>
      {q.effectiveDpi !== undefined && (
        <>
          <dt className="text-muted">Độ phân giải khi in</dt>
          <dd className="text-right font-bold tabular-nums">
            ≈ {q.effectiveDpi} DPI{q.effectiveDpi < 300 ? " (thiếu)" : ""}
          </dd>
        </>
      )}
    </dl>
  );
}
