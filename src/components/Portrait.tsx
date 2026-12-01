/** Neutral head-and-shoulders placeholder used in previews and the landing page. */
export function Portrait({ className, bg = "#DBEAFE" }: { className?: string; bg?: string }) {
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <rect width="300" height="400" fill={bg} />
      <circle cx="150" cy="150" r="68" fill="#64748B" />
      <path d="M30 400c0-110 60-170 120-170s120 60 120 170z" fill="#334155" />
    </svg>
  );
}
