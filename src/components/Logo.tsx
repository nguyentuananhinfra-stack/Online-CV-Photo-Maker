import Link from "next/link";
import { IconLogo } from "./icons";

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link
      href="/"
      className={`flex items-center gap-2.5 text-[17px] font-bold ${dark ? "text-white" : "text-ink"}`}
      aria-label="Ảnh Hồ Sơ – Trang chủ"
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-white">
        <IconLogo size={17} />
      </span>
      Ảnh Hồ Sơ
    </Link>
  );
}
