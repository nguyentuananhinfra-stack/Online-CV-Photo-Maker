import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Portrait } from "@/components/Portrait";
import { IconCamera, IconUpload } from "@/components/icons";
import { SIZE_PRESETS, formatPx } from "@/lib/sizes";

const STEPS = [
  { t: "Chụp hoặc tải ảnh", d: "Dùng camera trước/sau, có khung gợi ý vị trí đầu và vai." },
  { t: "Chọn kích thước", d: "Ảnh thẻ 2x3, 3x4, 4x6 hoặc ảnh cho CV, LinkedIn, Upwork." },
  { t: "Căn chỉnh", d: "Kéo, phóng to, xoay. Đường chỉ dẫn giữ đầu và vai trong khung." },
  { t: "Tải về", d: "PNG hoặc JPG 300 DPI, ảnh đơn hoặc tờ in nhiều ảnh." },
];

const PREVIEWS = [
  { cls: "w-16 h-24 sm:w-24 sm:h-36", label: "2x3 cm" },
  { cls: "w-20 h-[106px] sm:w-[120px] sm:h-40", label: "3x4 cm" },
  { cls: "w-[88px] h-[132px] sm:w-[140px] sm:h-[210px]", label: "4x6 cm" },
];

export default function Home() {
  return (
    <div className="flex min-h-full flex-col pb-24 md:pb-0">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-6 text-[15px]">
            <a href="#sizes" className="hidden text-slate-700 hover:text-ink md:inline">
              Kích thước
            </a>
            <a href="#how" className="hidden text-slate-700 hover:text-ink md:inline">
              Cách dùng
            </a>
            <a href="#privacy" className="hidden text-slate-700 hover:text-ink md:inline">
              Riêng tư
            </a>
            <Link
              href="/studio"
              className="rounded-[10px] bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-dark"
            >
              Bắt đầu
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto flex max-w-6xl flex-wrap items-center gap-10 px-4 pt-10 pb-12 sm:px-6 md:pt-[72px] md:gap-14">
          <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-5 md:gap-6">
            <span className="self-start rounded-full bg-indigo-100 px-3 py-1.5 text-xs font-semibold text-brand-dark sm:text-[13px]">
              Miễn phí · Không đăng ký · Ảnh không rời khỏi máy bạn
            </span>
            <h1 className="text-[32px] leading-[1.15] font-extrabold tracking-tight md:text-[52px] md:leading-[1.1]">
              Chụp một lần, có đủ ảnh 2x3, 3x4, 4x6 cho hồ sơ
            </h1>
            <p className="text-base leading-relaxed text-muted md:text-lg">
              Chụp bằng camera hoặc tải ảnh lên, chọn kích thước, căn khuôn mặt vào khung rồi tải về file đúng
              300 DPI để in hoặc chèn vào CV.
            </p>
            <div className="hidden flex-wrap gap-3 md:flex">
              <Link
                href="/studio?mode=camera"
                className="inline-flex items-center gap-2.5 rounded-xl bg-brand px-6 py-4 font-semibold text-white hover:bg-brand-dark"
              >
                <IconCamera /> Chụp ảnh ngay
              </Link>
              <Link
                href="/studio?mode=upload"
                className="inline-flex items-center gap-2.5 rounded-xl border border-slate-300 bg-white px-6 py-4 font-semibold hover:border-slate-400"
              >
                <IconUpload /> Tải ảnh có sẵn
              </Link>
            </div>
            <p className="text-sm text-muted">Hỗ trợ JPG, PNG, WEBP · Xuất JPG, PNG · Tờ in 10x15 cm</p>
          </div>
          <div className="flex min-w-0 flex-[1_1_380px] items-end justify-center gap-4 rounded-[20px] border border-line bg-white px-4 py-8 sm:gap-5 md:py-10">
            {PREVIEWS.map((p) => (
              <div key={p.label} className="flex flex-col items-center gap-2.5">
                <Portrait className={`${p.cls} rounded shadow-sm`} />
                <span className="text-xs font-semibold sm:text-sm">{p.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-14 sm:px-6">
          <h2 className="mb-5 text-[22px] font-bold md:text-[28px]">4 bước, khoảng 1 phút</h2>
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
            {STEPS.map((s, i) => (
              <li
                key={s.t}
                className="flex gap-3 rounded-2xl border border-line bg-white p-4 lg:flex-col lg:gap-2.5 lg:p-6"
              >
                <span className="flex size-9 flex-none items-center justify-center rounded-full bg-brand-soft font-bold text-brand">
                  {i + 1}
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="text-[15px] font-bold lg:text-lg">{s.t}</h3>
                  <p className="text-sm leading-relaxed text-muted lg:text-[15px]">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="sizes" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-14 sm:px-6">
          <h2 className="mb-2 text-[22px] font-bold md:text-[28px]">Kích thước có sẵn</h2>
          <p className="mb-5 text-sm text-muted md:text-base">
            Mỗi cỡ ghi rõ kích thước in, tỷ lệ và số pixel. Ảnh in được xuất đúng 300 DPI.
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SIZE_PRESETS.map((z) => (
              <li
                key={z.id}
                className="flex items-center justify-between gap-3 rounded-[14px] border border-line bg-white px-4 py-3.5"
              >
                <div className="flex flex-col gap-0.5">
                  <strong className="text-[15px]">{z.name}</strong>
                  <span className="text-xs text-muted">{z.use}</span>
                </div>
                <div className="flex flex-col items-end gap-0.5 text-right">
                  <span className="text-xs font-semibold text-brand-dark">{z.ratioLabel}</span>
                  <span className="text-xs text-muted tabular-nums">{formatPx(z.px)}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="privacy" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-20 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-[20px] bg-ink p-6 text-slate-50 md:p-10">
            <div className="flex max-w-2xl flex-col gap-2.5">
              <h2 className="text-xl font-bold md:text-[26px]">Ảnh của bạn ở yên trên máy bạn</h2>
              <p className="text-sm leading-relaxed text-slate-300 md:text-base">
                Mọi thao tác chụp, cắt, xuất đều chạy trong trình duyệt. Không có máy chủ, không lưu ảnh, không cần
                tài khoản.
              </p>
            </div>
            <Link href="/studio" className="rounded-xl bg-white px-5 py-3.5 font-semibold text-ink">
              Mở studio
            </Link>
          </div>
        </section>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-2 gap-2.5 border-t border-line bg-white px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden">
        <Link
          href="/studio?mode=upload"
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] border border-slate-300 font-semibold"
        >
          <IconUpload size={18} /> Tải ảnh lên
        </Link>
        <Link
          href="/studio?mode=camera"
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] bg-brand font-bold text-white"
        >
          <IconCamera size={18} /> Chụp ảnh
        </Link>
      </div>
    </div>
  );
}
