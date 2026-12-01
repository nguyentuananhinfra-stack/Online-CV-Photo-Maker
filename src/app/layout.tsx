import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ảnh Hồ Sơ – Tạo ảnh thẻ 2x3, 3x4, 4x6 và ảnh CV online",
  description:
    "Chụp hoặc tải ảnh, chọn kích thước, căn chỉnh và tải về ảnh hồ sơ đúng 300 DPI. Miễn phí, không đăng ký, ảnh không rời khỏi máy bạn.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1d4ed8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
