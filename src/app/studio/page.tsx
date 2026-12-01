import type { Metadata } from "next";
import { Suspense } from "react";
import { Studio } from "@/components/studio/Studio";

export const metadata: Metadata = {
  title: "Studio – Ảnh Hồ Sơ",
};

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="flex flex-1 items-center justify-center text-muted">Đang mở studio…</div>}>
      <Studio />
    </Suspense>
  );
}
