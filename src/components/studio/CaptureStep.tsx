"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ACCEPTED_TYPES, loadImageFile, type SourceImage } from "@/lib/imaging";
import {
  IconCamera,
  IconCheck,
  IconClose,
  IconGrid,
  IconHelp,
  IconImage,
  IconSwitchCamera,
  IconTimer,
  IconUpload,
} from "../icons";
import Link from "next/link";
import { BitmapCanvas } from "./BitmapCanvas";
import { StepHeader } from "./StepHeader";

type Facing = "user" | "environment";
type CamState = "off" | "starting" | "on" | "error";

const TIPS = [
  { t: "Ánh sáng", d: "Đứng trước cửa sổ hoặc đèn, ánh sáng chiếu đều lên mặt, tránh bóng đổ." },
  { t: "Phông nền", d: "Đứng trước tường trơn sáng màu, cách tường 0,5–1 m." },
  { t: "Tư thế", d: "Nhìn thẳng vào camera, vai thẳng, biểu cảm tự nhiên, không đội mũ." },
  { t: "Khoảng cách", d: "Đầu và vai nằm trọn trong khung, đỉnh đầu cách mép trên một chút." },
];

export function CaptureStep({
  initialMode,
  current,
  onSource,
  onNext,
}: {
  initialMode: "camera" | "upload";
  current: SourceImage | null;
  onSource: (img: SourceImage) => void;
  onNext: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [cam, setCam] = useState<CamState>("off");
  const [camError, setCamError] = useState("");
  const [facing, setFacing] = useState<Facing>("user");
  const [hasMultipleCams, setHasMultipleCams] = useState(false);
  const [timer, setTimer] = useState(false);
  const [grid, setGrid] = useState(true);
  const [countdown, setCountdown] = useState(0);
  const [pending, setPending] = useState<SourceImage | null>(current);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [showTips, setShowTips] = useState(false);
  // The preview shows the whole camera frame (no cropping), so it is sized to the
  // video's aspect ratio and fitted inside the available area.
  const areaRef = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [videoRatio, setVideoRatio] = useState(0);

  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setArea({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [pending]);

  const frame = (() => {
    if (!videoRatio || !area.w || !area.h) return null;
    const w = Math.min(area.w, area.h * videoRatio);
    return { width: Math.floor(w), height: Math.floor(w / videoRatio) };
  })();

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCam("off");
  }, []);

  const startCamera = useCallback(
    async (face: Facing) => {
      setError("");
      if (!navigator.mediaDevices?.getUserMedia) {
        setCam("error");
        setCamError("Trình duyệt này không hỗ trợ camera. Bạn có thể tải ảnh có sẵn lên.");
        return;
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      setCam("starting");
      try {
        // Ask for 4:3, the full field of view of phone sensors (16:9 and 4K modes are
        // cropped, which looks zoomed in), turned to match how the screen is held.
        const portrait = window.matchMedia("(orientation: portrait)").matches;
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: face,
            width: { ideal: portrait ? 1440 : 1920 },
            height: { ideal: portrait ? 1920 : 1440 },
          },
          audio: false,
        });
        streamRef.current = stream;
        // Some phones open the camera with a digital zoom applied: reset it to the widest.
        const track = stream.getVideoTracks()[0];
        const zoom = (track?.getCapabilities?.() as { zoom?: { min: number } } | undefined)?.zoom;
        if (track && zoom) {
          await track
            .applyConstraints({ advanced: [{ zoom: zoom.min } as MediaTrackConstraintSet] })
            .catch(() => {});
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        const devices = await navigator.mediaDevices.enumerateDevices();
        setHasMultipleCams(devices.filter((d) => d.kind === "videoinput").length > 1);
        setCam("on");
      } catch (e) {
        const name = e instanceof DOMException ? e.name : "";
        setCam("error");
        setCamError(
          name === "NotAllowedError"
            ? "Bạn chưa cho phép dùng camera. Hãy bật quyền camera trong trình duyệt, hoặc tải ảnh có sẵn lên."
            : name === "NotFoundError"
              ? "Không tìm thấy camera trên thiết bị này. Bạn có thể tải ảnh có sẵn lên."
              : "Không mở được camera. Bạn có thể thử lại hoặc tải ảnh có sẵn lên.",
        );
      }
    },
    [],
  );

  useEffect(() => {
    // Start after mount; the camera is an external system.
    if (!current && initialMode === "camera") void Promise.resolve().then(() => startCamera("user"));
    return () => streamRef.current?.getTracks().forEach((t) => t.stop());
    // Only on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const takePhoto = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // Save the photo as others see you (not mirrored).
    ctx.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (!blob) return;
    const img = await loadImageFile(blob, "camera");
    stopCamera();
    setPending(img);
  }, [stopCamera]);

  const shoot = useCallback(() => {
    if (!timer) {
      takePhoto();
      return;
    }
    let n = 3;
    setCountdown(n);
    const id = setInterval(() => {
      n -= 1;
      if (n <= 0) {
        clearInterval(id);
        setCountdown(0);
        takePhoto();
      } else setCountdown(n);
    }, 1000);
  }, [timer, takePhoto]);

  const onFiles = useCallback(
    async (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;
      setError("");
      setBusy(true);
      try {
        const img = await loadImageFile(file, file.name.replace(/\.[^.]+$/, ""));
        stopCamera();
        setPending(img);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Không đọc được ảnh này.");
      } finally {
        setBusy(false);
        if (fileRef.current) fileRef.current.value = "";
      }
    },
    [stopCamera],
  );

  const confirm = () => {
    if (!pending) return;
    if (pending === current) onNext();
    else onSource(pending);
  };

  const switchCam = () => {
    const next: Facing = facing === "user" ? "environment" : "user";
    setFacing(next);
    startCamera(next);
  };

  const fileInput = (
    <input
      ref={fileRef}
      type="file"
      accept={ACCEPTED_TYPES.join(",")}
      className="sr-only"
      aria-label="Chọn ảnh từ máy"
      onChange={(e) => onFiles(e.target.files)}
    />
  );

  const tipsPanel = (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-bold">Hướng dẫn chụp ảnh</h2>
      <ul className="flex flex-col gap-3">
        {TIPS.map((t) => (
          <li key={t.t} className="flex gap-3">
            <span className="mt-0.5 flex size-6 flex-none items-center justify-center rounded-full bg-brand-soft text-brand">
              <IconCheck size={14} />
            </span>
            <div>
              <strong className="text-sm">{t.t}</strong>
              <p className="text-sm leading-relaxed text-muted">{t.d}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );

  // ----- Preview of the captured / uploaded photo -----
  if (pending) {
    return (
      <div className="flex min-h-dvh flex-col bg-studio text-white lg:bg-canvas lg:text-ink">
        <StepHeader
          step={1}
          action={
            <button type="button" onClick={confirm} className="rounded-[10px] bg-brand px-4 py-2.5 font-semibold text-white">
              Dùng ảnh này
            </button>
          }
        />
        <div className="flex items-center justify-between px-4 pt-4 lg:hidden">
          <span className="text-[15px] font-semibold">Bước 1/4 · Xem lại ảnh</span>
        </div>
        <main className="flex flex-1 flex-col items-center justify-center gap-5 p-4 lg:p-8">
          <div className="flex h-[60dvh] w-full max-w-3xl items-center justify-center overflow-hidden rounded-3xl bg-black/40 lg:h-[64vh] lg:bg-studio">
            <BitmapCanvas bitmap={pending.bitmap} className="size-full" />
          </div>
          <p className="text-sm text-slate-300 lg:text-muted">
            {pending.width} × {pending.height} px · kiểm tra ảnh rõ nét, đủ sáng trước khi tiếp tục
          </p>
          <div className="grid w-full max-w-md grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setPending(null);
                setCam("off");
              }}
              className="min-h-[52px] rounded-[14px] border border-white/30 font-semibold lg:border-slate-300"
            >
              Chụp / chọn lại
            </button>
            <button type="button" onClick={confirm} className="min-h-[52px] rounded-[14px] bg-brand font-bold text-white">
              Dùng ảnh này
            </button>
          </div>
        </main>
      </div>
    );
  }

  const camActive = cam === "on" || cam === "starting";

  return (
    <div className="flex min-h-dvh flex-col bg-studio text-white lg:bg-canvas lg:text-ink">
      <StepHeader step={1} />
      {fileInput}

      {/* Mobile top bar */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3 lg:hidden">
        <Link href="/" aria-label="Đóng" className="flex size-11 items-center justify-center rounded-full bg-white/10">
          <IconClose />
        </Link>
        <span className="text-[15px] font-semibold">Bước 1/4 · Chụp ảnh</span>
        <button
          type="button"
          aria-label="Hướng dẫn chụp"
          onClick={() => setShowTips((v) => !v)}
          className="flex size-11 items-center justify-center rounded-full bg-white/10"
        >
          <IconHelp />
        </button>
      </div>

      <main className="flex flex-1 flex-col gap-6 lg:mx-auto lg:w-full lg:max-w-6xl lg:flex-row lg:items-start lg:p-8">
        <section className="flex min-w-0 flex-1 flex-col">
          <div
            ref={areaRef}
            className={`relative mx-4 flex flex-1 items-center justify-center overflow-hidden rounded-3xl bg-slate-800 lg:mx-0 lg:h-[64vh] lg:flex-none ${
              dragOver ? "ring-4 ring-brand" : ""
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              onFiles(e.dataTransfer.files);
            }}
          >
            {/* The whole camera frame, exactly what will be saved. Guides sit inside it. */}
            <div
              className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden ${camActive ? "" : "hidden"}`}
              style={frame ?? { width: "100%", height: "100%" }}
            >
              <video
                ref={videoRef}
                playsInline
                muted
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  if (v.videoWidth && v.videoHeight) setVideoRatio(v.videoWidth / v.videoHeight);
                }}
                onResize={(e) => {
                  const v = e.currentTarget;
                  if (v.videoWidth && v.videoHeight) setVideoRatio(v.videoWidth / v.videoHeight);
                }}
                className={`size-full object-contain ${facing === "user" ? "-scale-x-100" : ""}`}
              />
              {camActive && (
                <>
                  <div className="pointer-events-none absolute top-[13%] left-1/2 aspect-[3/4] h-[46%] max-w-[80%] -translate-x-1/2 rounded-[50%] border-[3px] border-green-400" />
                  <div className="pointer-events-none absolute top-[62%] right-[10%] left-[10%] border-t-2 border-dashed border-white/80" />
                  {grid && (
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                      {Array.from({ length: 9 }).map((_, i) => (
                        <div key={i} className="border-[0.5px] border-white/25" />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {camActive && (
              <>
                <div className="absolute inset-x-3 bottom-3 rounded-[14px] bg-black/60 px-3 py-2.5 text-[13px] leading-snug text-white">
                  Đặt khuôn mặt vào khung oval, vai chạm vạch đứt. Nhìn thẳng, ánh sáng chiếu từ phía trước.
                </div>
                {countdown > 0 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 text-8xl font-bold text-white" aria-live="assertive">
                    {countdown}
                  </div>
                )}
                {cam === "starting" && (
                  <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-200">Đang mở camera…</div>
                )}
              </>
            )}

            {!camActive && (
              <div className="flex max-w-md flex-col items-center gap-5 px-6 py-10 text-center text-white">
                <span className="flex size-16 items-center justify-center rounded-2xl bg-white/10">
                  <IconImage size={30} />
                </span>
                <div className="flex flex-col gap-2">
                  <h1 className="text-xl font-bold">Chụp ảnh hoặc tải ảnh có sẵn</h1>
                  <p className="text-sm text-slate-300">
                    {cam === "error" ? camError : "Kéo thả ảnh vào đây, hoặc chọn một cách bên dưới. Hỗ trợ JPG, PNG, WEBP."}
                  </p>
                </div>
                <div className="flex w-full flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => startCamera(facing)}
                    className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-[14px] bg-brand font-bold"
                  >
                    <IconCamera size={18} /> Mở camera
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-[14px] border border-white/30 font-semibold"
                  >
                    <IconUpload size={18} /> Tải ảnh lên
                  </button>
                </div>
              </div>
            )}

            {busy && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm">Đang đọc ảnh…</div>
            )}
          </div>

          {error && (
            <p role="alert" className="mx-4 mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 lg:mx-0">
              {error}
            </p>
          )}

          {camActive && (
            <>
              <div className="flex justify-center gap-2 pt-4 pb-2 text-[13px]">
                <button
                  type="button"
                  aria-pressed={timer}
                  onClick={() => setTimer((v) => !v)}
                  className={`flex min-h-9 items-center gap-1.5 rounded-full px-3 font-semibold ${
                    timer ? "bg-white/15 lg:bg-brand-soft lg:text-brand" : "text-slate-300 lg:text-muted"
                  }`}
                >
                  <IconTimer size={15} /> Hẹn giờ 3s
                </button>
                <button
                  type="button"
                  aria-pressed={grid}
                  onClick={() => setGrid((v) => !v)}
                  className={`flex min-h-9 items-center gap-1.5 rounded-full px-3 font-semibold ${
                    grid ? "bg-white/15 lg:bg-brand-soft lg:text-brand" : "text-slate-300 lg:text-muted"
                  }`}
                >
                  <IconGrid size={15} /> Lưới căn
                </button>
              </div>
              <div className="flex items-center justify-between px-9 pt-2 pb-8 lg:justify-center lg:gap-14 lg:pb-0">
                <button
                  type="button"
                  aria-label="Chọn ảnh từ thư viện"
                  onClick={() => fileRef.current?.click()}
                  className="flex size-[52px] items-center justify-center rounded-[14px] bg-white/10 lg:bg-white lg:shadow-sm lg:ring-1 lg:ring-line"
                >
                  <IconImage size={24} />
                </button>
                <button
                  type="button"
                  aria-label="Chụp ảnh"
                  onClick={shoot}
                  disabled={cam !== "on" || countdown > 0}
                  className="flex size-[78px] items-center justify-center rounded-full border-4 border-white disabled:opacity-50 lg:border-brand"
                >
                  <span className="size-[62px] rounded-full bg-white lg:bg-brand" />
                </button>
                <button
                  type="button"
                  aria-label="Đổi camera trước/sau"
                  onClick={switchCam}
                  disabled={!hasMultipleCams}
                  className="flex size-[52px] items-center justify-center rounded-full bg-white/10 disabled:opacity-40 lg:bg-white lg:shadow-sm lg:ring-1 lg:ring-line"
                >
                  <IconSwitchCamera size={24} />
                </button>
              </div>
            </>
          )}
        </section>

        <aside className="hidden w-[320px] flex-none flex-col gap-6 rounded-[20px] border border-line bg-white p-6 lg:flex">
          {tipsPanel}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 font-semibold"
          >
            <IconUpload size={18} /> Tải ảnh có sẵn
          </button>
        </aside>
      </main>

      {showTips && (
        <div role="dialog" aria-label="Hướng dẫn chụp ảnh" className="fixed inset-0 z-30 flex items-end bg-black/50 lg:hidden" onClick={() => setShowTips(false)}>
          <div className="w-full rounded-t-3xl bg-white p-5 pb-8 text-ink" onClick={(e) => e.stopPropagation()}>
            <span className="mx-auto mb-4 block h-1.5 w-10 rounded-full bg-slate-300" />
            {tipsPanel}
            <button type="button" onClick={() => setShowTips(false)} className="mt-5 min-h-12 w-full rounded-xl bg-brand font-bold text-white">
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
