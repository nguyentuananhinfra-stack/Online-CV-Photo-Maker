"use client";

import { useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DEFAULT_TRANSFORM, type CropTransform, type SourceImage } from "@/lib/imaging";
import { CaptureStep } from "./CaptureStep";
import { SizeStep } from "./SizeStep";
import { CropStep } from "./CropStep";
import { ExportStep } from "./ExportStep";

export type Step = 1 | 2 | 3 | 4;

export interface StudioState {
  source: SourceImage | null;
  selected: string[];
  transforms: Record<string, CropTransform>;
  active: string;
}

export function Studio() {
  const params = useSearchParams();
  const initialMode = params.get("mode") === "upload" ? "upload" : "camera";
  const [step, setStep] = useState<Step>(1);
  const [source, setSource] = useState<SourceImage | null>(null);
  const [selected, setSelected] = useState<string[]>(["3x4"]);
  const [transforms, setTransforms] = useState<Record<string, CropTransform>>({});
  const [active, setActive] = useState("3x4");

  const onSource = useCallback((img: SourceImage) => {
    // Free the previous decoded photo; only one is kept in memory.
    setSource((prev) => {
      if (prev && prev !== img) prev.bitmap.close();
      return img;
    });
    setTransforms({});
    setStep(2);
  }, []);

  const transformFor = useCallback((id: string) => transforms[id] ?? DEFAULT_TRANSFORM, [transforms]);
  const setTransform = useCallback(
    (id: string, t: CropTransform) => setTransforms((all) => ({ ...all, [id]: t })),
    [],
  );

  const goCrop = () => {
    if (!selected.includes(active)) setActive(selected[0]);
    setStep(3);
  };

  if (step === 1 || !source) {
    return <CaptureStep initialMode={initialMode} current={source} onSource={onSource} onNext={() => setStep(2)} />;
  }
  if (step === 2) {
    return (
      <SizeStep
        source={source}
        selected={selected}
        onChange={setSelected}
        onBack={() => setStep(1)}
        onNext={goCrop}
      />
    );
  }
  if (step === 3) {
    return (
      <CropStep
        source={source}
        selected={selected}
        active={selected.includes(active) ? active : selected[0]}
        onActive={setActive}
        transformFor={transformFor}
        setTransform={setTransform}
        onBack={() => setStep(2)}
        onNext={() => setStep(4)}
      />
    );
  }
  return (
    <ExportStep
      source={source}
      selected={selected}
      active={selected.includes(active) ? active : selected[0]}
      onActive={setActive}
      transformFor={transformFor}
      onBack={() => setStep(3)}
      onRestart={() => {
        setSource((prev) => {
          prev?.bitmap.close();
          return null;
        });
        setStep(1);
      }}
    />
  );
}
