# Ảnh Hồ Sơ – Online CV Photo Maker

Website chụp/tải ảnh chân dung, chọn kích thước, căn chỉnh và xuất ảnh hồ sơ đúng 300 DPI.
Chạy hoàn toàn trên trình duyệt: không backend, không AI, không upload ảnh.

## Chạy thử

Cần Node.js 20.9 trở lên.

```bash
npm install
npm run dev        # http://localhost:3000
```

Camera chỉ hoạt động trên `localhost` hoặc trang `https://`.
Để thử camera trên điện thoại, hãy deploy (xem bên dưới) hoặc dùng một tunnel HTTPS.

## Build và deploy

```bash
npm run build      # xuất web tĩnh vào thư mục out/
```

Thư mục `out/` là web tĩnh, đưa lên bất kỳ host tĩnh nào (Vercel, Netlify, Cloudflare Pages, GitHub Pages, Nginx…).

## Cấu trúc

```
src/
  app/
    page.tsx              Trang chủ (landing)
    studio/page.tsx       Studio 4 bước
  components/studio/
    Studio.tsx            Trạng thái chung: ảnh, kích thước đã chọn, căn chỉnh từng cỡ
    CaptureStep.tsx       B1: camera trước/sau, hẹn giờ, lưới, tải ảnh / kéo thả, xem lại
    SizeStep.tsx          B2: chọn nhiều kích thước (ảnh giấy tờ / trực tuyến)
    CropStep.tsx          B3: căn chỉnh, kiểm tra độ phân giải, xem trước cỡ thật
    Cropper.tsx           Vùng căn chỉnh: kéo, cuộn/chụm để zoom, phím mũi tên
    ExportStep.tsx        B4: ảnh đơn, tờ in 10x15 / A4, gói .zip; JPG/PNG
  lib/
    sizes.ts              Danh sách kích thước, quy đổi mm → px ở 300 DPI
    imaging.ts            Cắt/vẽ ảnh bằng Canvas, tờ in, ghi DPI vào JPG/PNG, zip
```

## Nguyên tắc chất lượng

- Ảnh in (2x3, 3x4, 4x6) luôn xuất đúng số pixel ở 300 DPI và ghi 300 DPI vào file (JFIF cho JPG, pHYs cho PNG), nên phần mềm in đặt đúng kích thước.
- Ảnh trực tuyến không bao giờ bị phóng to giả: nếu ảnh gốc nhỏ hơn mức khuyến nghị, file xuất giữ đúng số pixel có thật.
- Khi vùng cắt không đủ pixel cho 300 DPI, giao diện báo rõ DPI thực tế và gợi ý cách khắc phục.
- Kích thước khuyến nghị cho LinkedIn, Upwork, CV nằm trong `src/lib/sizes.ts`; hãy đối chiếu hướng dẫn mới nhất của từng nền tảng trước khi phát hành.

## Thiết kế

- Figma: https://www.figma.com/design/TfiaoIUyWYnEtfGOxKASWw
- Font Be Vietnam Pro (đóng gói sẵn qua `@fontsource`, không cần tải từ Google lúc build)
