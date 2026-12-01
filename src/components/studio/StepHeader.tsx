import { Logo } from "../Logo";

const LABELS = ["Ảnh", "Kích thước", "Căn chỉnh", "Xuất"];

/** Desktop top bar with the 4-step progress and the main action. */
export function StepHeader({ step, action }: { step: number; action?: React.ReactNode }) {
  return (
    <header className="hidden items-center justify-between gap-6 border-b border-line bg-white px-6 py-3 lg:flex">
      <Logo />
      <ol className="flex items-center gap-2 text-sm font-semibold" aria-label="Các bước">
        {LABELS.map((label, i) => {
          const n = i + 1;
          const state = n < step ? "done" : n === step ? "now" : "todo";
          return (
            <li
              key={label}
              aria-current={state === "now" ? "step" : undefined}
              className={`flex items-center gap-2 rounded-full px-3 py-1.5 ${
                state === "now" ? "bg-brand-soft text-ink" : state === "done" ? "text-ink" : "text-muted"
              }`}
            >
              <span
                className={`flex size-[22px] items-center justify-center rounded-full text-xs text-white ${
                  state === "done" ? "bg-green-700" : state === "now" ? "bg-brand" : "bg-slate-400"
                }`}
              >
                {n}
              </span>
              {label}
            </li>
          );
        })}
      </ol>
      <div className="flex min-w-[180px] justify-end">{action}</div>
    </header>
  );
}

/** Mobile top bar: back, title, optional right action. */
export function MobileBar({
  title,
  subtitle,
  onBack,
  right,
  dark = false,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-2 px-3 pt-3 pb-2 lg:hidden ${
        dark ? "text-white" : "border-b border-line bg-white text-ink"
      }`}
    >
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Quay lại"
          className={`flex size-11 items-center justify-center rounded-full ${dark ? "bg-white/10" : ""}`}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        </button>
      ) : (
        <span className="size-11" />
      )}
      <div className={`flex min-w-0 flex-1 flex-col ${dark ? "items-center text-center" : ""}`}>
        <strong className="truncate text-[16px]">{title}</strong>
        {subtitle && <span className={`text-xs ${dark ? "text-slate-300" : "text-muted"}`}>{subtitle}</span>}
      </div>
      <div className="flex min-w-11 justify-end">{right}</div>
    </div>
  );
}
