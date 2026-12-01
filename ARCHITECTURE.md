# Kiến trúc – Ảnh Hồ Sơ (Online CV Photo Maker)

Website chụp/tải ảnh, chọn kích thước, căn chỉnh và xuất ảnh hồ sơ (2x3, 3x4, 4x6, CV, LinkedIn, Upwork…).
**Toàn bộ xử lý ảnh chạy trong trình duyệt**: không có máy chủ ứng dụng, không có cơ sở dữ liệu, ảnh không bao giờ được gửi đi.

Sơ đồ trong file này viết bằng Mermaid, GitHub hiển thị trực tiếp.
Bản HTML có ảnh chụp từng màn hình (PC và điện thoại) và mô tả chi tiết: [docs/architecture.html](docs/architecture.html).

## 1. Tổng quan

| Thành phần | Công nghệ |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Giao diện | Tailwind CSS 4 (qua `@tailwindcss/turbopack`), font Be Vietnam Pro (`@fontsource`) |
| Xử lý ảnh | Web APIs: `getUserMedia`, `createImageBitmap`, Canvas 2D |
| Nén ZIP | `fflate` |
| Build | `output: "export"` – xuất ra trang tĩnh trong `out/` |
| Hosting | Vercel (phục vụ file tĩnh qua CDN) |

```mermaid
flowchart LR
    Dev["Lập trình viên<br/>git push / vercel deploy"] --> GH["GitHub<br/>Online-CV-Photo-Maker"]
    Dev --> Build["next build<br/>(static export)"]
    Build --> Vercel["Vercel CDN<br/>HTML · JS · CSS · font"]
    User["Người dùng<br/>PC / điện thoại"] -- "HTTPS: tải trang" --> Vercel
    subgraph Browser["Trình duyệt của người dùng"]
        App["App React<br/>(Studio)"]
        Cam["Camera<br/>getUserMedia"]
        Files["Ảnh trong máy<br/>input file / kéo thả"]
        Canvas["Canvas 2D<br/>cắt · xoay · in tờ"]
        Download["File tải về<br/>JPG / PNG / ZIP"]
        Cam --> App
        Files --> App
        App --> Canvas --> Download
    end
    User --- Browser
```

Không có mũi tên nào đi từ trình duyệt ngược về máy chủ: sau khi tải trang, ảnh chỉ nằm trong bộ nhớ của tab.

## 2. Cấu trúc thư mục

```
web/
├── next.config.ts          # output: "export", trailingSlash, Tailwind qua Turbopack
├── src/
│   ├── app/
│   │   ├── layout.tsx      # <html lang="vi">, metadata, viewport
│   │   ├── globals.css     # Tailwind + màu/font của hệ thiết kế (@theme)
│   │   ├── page.tsx        # Trang chủ (/): giới thiệu, nút "Chụp ảnh" / "Tải ảnh"
│   │   └── studio/page.tsx # /studio: bọc <Studio/> trong <Suspense>
│   ├── components/
│   │   ├── Logo.tsx, Portrait.tsx, icons.tsx   # thành phần dùng chung
│   │   └── studio/
│   │       ├── Studio.tsx        # máy trạng thái 4 bước, giữ toàn bộ state
│   │       ├── CaptureStep.tsx   # B1: camera / tải ảnh
│   │       ├── SizeStep.tsx      # B2: chọn một hay nhiều kích thước
│   │       ├── CropStep.tsx      # B3: căn chỉnh từng kích thước
│   │       ├── Cropper.tsx       #     khung cắt: kéo, pinch-zoom, bàn phím
│   │       ├── QualityPanel.tsx  #     cảnh báo độ phân giải / DPI
│   │       ├── ExportStep.tsx    # B4: ảnh đơn / tờ in / gói ZIP
│   │       ├── PhotoPreview.tsx  # xem trước ảnh đã cắt (dùng drawCropped)
│   │       ├── BitmapCanvas.tsx  # vẽ ImageBitmap lên canvas
│   │       └── StepHeader.tsx    # thanh bước (PC) và thanh dưới (mobile)
│   └── lib/
│       ├── sizes.ts        # danh sách kích thước, mm → px @300 DPI, khổ giấy
│       └── imaging.ts      # tải ảnh, phép biến đổi, render, DPI, ZIP, tải về
└── public/                 # tài nguyên tĩnh
```

## 3. Trang và luồng người dùng

Có hai route, đều được dựng sẵn thành HTML tĩnh:

- `/` – trang chủ. Các nút dẫn tới `/studio?mode=camera` hoặc `/studio?mode=upload`.
- `/studio` – ứng dụng chính, chạy hoàn toàn phía client (`"use client"`). `useSearchParams` đọc `mode` nên trang được bọc trong `<Suspense>`.

`Studio.tsx` là một máy trạng thái 4 bước; mỗi bước là một component riêng nhận state và callback qua props:

```mermaid
stateDiagram-v2
    [*] --> Capture: /studio?mode=camera hoặc upload
    Capture --> Size: onSource(ảnh) – reset các phép căn chỉnh
    Size --> Capture: onBack
    Size --> Crop: onNext (≥ 1 kích thước)
    Crop --> Size: onBack
    Crop --> Export: onNext
    Export --> Crop: onBack
    Export --> Capture: onRestart – giải phóng ảnh
    Capture: B1 · Chụp / tải ảnh
    Size: B2 · Chọn kích thước
    Crop: B3 · Căn chỉnh
    Export: B4 · Xuất & tải
```

### State của Studio

| State | Kiểu | Ý nghĩa |
|---|---|---|
| `step` | `1 \| 2 \| 3 \| 4` | Bước đang hiển thị |
| `source` | `SourceImage \| null` | Ảnh gốc đã giải mã (`ImageBitmap`). Chỉ giữ một ảnh; ảnh cũ được `bitmap.close()` |
| `selected` | `string[]` | Các id kích thước đã chọn (mặc định `3x4`) |
| `transforms` | `Record<id, CropTransform>` | Căn chỉnh riêng cho **từng** kích thước |
| `active` | `string` | Kích thước đang căn chỉnh / xem trước |

Không dùng thư viện quản lý state, router hay lưu trữ: tải lại trang là bắt đầu lại.

## 4. Các bước

### B1 – Chụp / tải ảnh (`CaptureStep`)

```mermaid
flowchart TD
    A[Mở camera] --> B["getUserMedia<br/>4:3 theo hướng cầm máy"]
    B --> C["Đưa zoom về min<br/>(nếu hỗ trợ)"]
    C --> D["Thẻ video object-contain<br/>khung co theo tỉ lệ video"]
    D --> E["Khung oval + vạch vai + lưới<br/>nằm trong hình camera"]
    E --> F["Chụp (có hẹn giờ 3s)<br/>vẽ khung hình lên canvas → PNG"]
    G["Chọn file / kéo thả<br/>JPG · PNG · WEBP"] --> H
    F --> H["loadImageFile<br/>createImageBitmap(imageOrientation: from-image)"]
    H --> I[Xem lại → Dùng ảnh này]
```

- Xem trước camera hiển thị **toàn bộ** khung hình (không cắt), nên những gì thấy trên màn hình đúng là ảnh sẽ lưu.
- Camera trước được lật gương khi xem, nhưng ảnh lưu không lật.
- `imageOrientation: "from-image"` áp dụng hướng EXIF của ảnh chụp từ điện thoại.

### B2 – Chọn kích thước (`SizeStep` + `lib/sizes.ts`)

Mỗi `SizePreset` có tỉ lệ, kích thước xuất (px) và với ảnh in thì có cả kích thước thật (mm):

| Nhóm | Kích thước | Xuất |
|---|---|---|
| Ảnh in | 2x3, 3x4, 4x6 cm | Đúng px ở 300 DPI (`mmToPx`), ví dụ 3x4 → 354 × 472 px |
| Ảnh in | Vuông 1:1, Chân dung 4:5 | 800 × 800, 800 × 1000 px |
| Online | CV, LinkedIn, Upwork, Hồ sơ tuyển dụng | 600 × 800 hoặc 800 × 800 px, có ngưỡng tối thiểu `minPx` |

### B3 – Căn chỉnh (`CropStep`, `Cropper`, `QualityPanel`)

Mỗi kích thước có một `CropTransform` riêng:

```ts
{ zoom, panX, panY, rotation, flip }  // zoom 1 = ảnh vừa phủ kín khung; pan tính bằng pixel ảnh gốc
```

- `Cropper` cho kéo, pinch-zoom hai ngón, cuộn chuột và phím mũi tên / +/−; zoom giới hạn 0.5–5.
- `assessQuality` tính số pixel ảnh gốc thật sự nằm trong khung:
  - Ảnh in → DPI hiệu dụng: ≥ 300 tốt, ≥ 200 tạm, thấp hơn thì cảnh báo.
  - Ảnh online → so với `px` và `minPx`.

### B4 – Xuất (`ExportStep`)

Mỗi khi đổi tuỳ chọn, file thật được dựng lại (trễ 200 ms) để dung lượng và bản xem trước luôn chính xác.

```mermaid
flowchart LR
    S["source + transform"] --> M{Chế độ}
    M -- Ảnh đơn --> R1["renderPhoto<br/>outputSize"]
    M -- "Tờ in (4R / A4)" --> R2["sheetLayout + renderSheet<br/>xếp lưới, vạch cắt"]
    M -- "Gói nhiều cỡ" --> R3["renderPhoto cho<br/>từng kích thước"]
    R1 --> E["encodeCanvas<br/>JPG/PNG + ghi 300 DPI"]
    R2 --> E
    R3 --> E2["encodeCanvas từng file"] --> Z["zipFiles (fflate, không nén lại)"]
    E --> D["downloadBlob"]
    Z --> D
```

## 5. Thư viện xử lý ảnh (`lib/imaging.ts`)

Một công thức duy nhất cho cả màn hình và file xuất, nên bản xem trước khớp với file tải về:

```mermaid
flowchart TD
    FS["frameScale(src, W, H, zoom, rotation)<br/>= max(W/sw, H/sh) × zoom<br/>(quay 90° thì đổi sw/sh)"]
    FS --> DC["drawCropped(ctx, src, t, x, y, W, H)<br/>clip → nền trắng → dịch tâm + pan<br/>→ xoay → lật → scale → drawImage"]
    DC --> PP["PhotoPreview (màn hình)"]
    DC --> RP["renderPhoto (một ảnh)"]
    DC --> RS["renderSheet (tờ in)"]
    FS --> CSW["cropSourceWidth"] --> AQ["assessQuality"]
    CSW --> OS["outputSize<br/>ảnh in: đúng px 300 DPI<br/>online: không phóng to quá ảnh gốc"]
```

| Hàm | Việc làm |
|---|---|
| `loadImageFile` | Kiểm tra định dạng, giải mã thành `ImageBitmap` theo hướng EXIF |
| `frameScale`, `cropSourceWidth` | Tỉ lệ pixel xuất / pixel gốc cho một khung |
| `assessQuality` | Mức chất lượng `good / ok / low` và DPI hiệu dụng |
| `outputSize`, `renderPhoto` | Kích thước và canvas của một ảnh |
| `sheetLayout`, `renderSheet` | Xếp nhiều ảnh lên khổ 10×15 cm hoặc A4 (lề 4 mm, khe 2 mm), thử cả hai chiều giấy |
| `setJpegDpi`, `setPngDpi` | Ghi DPI vào header JFIF / chunk `pHYs` (tự tính CRC32) để máy in nhận đúng cỡ |
| `encodeCanvas` | Canvas → Blob JPG/PNG có DPI |
| `zipFiles`, `downloadBlob`, `fileName` | Đóng gói ZIP, tải về, đặt tên file (`anh-the-3x4cm-300dpi.jpg`…) |

## 6. Giao diện và responsive

- Hệ thiết kế khai báo trong `globals.css` (`@theme`): màu nhấn `#1D4ED8`, chữ `#0F172A`, nền `#F6F7F9`, nền studio tối `#0B0F17`.
- Mobile-first: mỗi bước có bố cục mobile (nền tối, thanh dưới `MobileBar`) và bố cục PC từ breakpoint `lg` (nền sáng, `StepHeader` với các bước, panel bên phải).
- Nút chạm tối thiểu 44 px; chú thích `aria-*` cho các nút chỉ có icon.

## 7. Bảo mật và quyền riêng tư

- Không có API, không có cookie hay tài khoản; ảnh không được tải lên đâu cả.
- Camera cần HTTPS (Vercel) hoặc `localhost`; người dùng có thể từ chối và tải ảnh lên thay thế.
- Bộ nhớ: chỉ giữ một `ImageBitmap`, ảnh cũ được `close()`; URL xem trước được `revokeObjectURL`.
- Biến môi trường: app không cần biến nào. `.env*` và `.vercel/` nằm trong `.gitignore` và không được commit.

## 8. Phát triển và triển khai

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # kiểm tra build, xuất trang tĩnh ra out/
npm run lint
npx vercel deploy --prod   # triển khai lên Vercel
```

```mermaid
sequenceDiagram
    participant Dev as Lập trình viên
    participant Git as GitHub
    participant CLI as Vercel CLI
    participant V as Vercel
    Dev->>Git: git push origin main
    Dev->>CLI: vercel deploy --prod
    CLI->>V: tải mã nguồn
    V->>V: npm install · next build (static export)
    V-->>Dev: https://online-cv-photo-maker.vercel.app
```

Repo chưa được nối với Vercel qua GitHub, nên mỗi lần cập nhật cần chạy `vercel deploy --prod`. Nối repo trong trang Vercel thì mỗi lần push sẽ tự deploy.
