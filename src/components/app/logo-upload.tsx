"use client";

import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";

const MAX_SIDE = 1080; // largest allowed upload
const STORE_SIDE = 400; // shrink to this to keep it light

/** "Add business logo" box. Gives back a small image (data URL) or null. */
export function LogoUpload({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFile(file: File) {
    setError(null);
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setError("Please choose a PNG or JPEG file.");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (img.width > MAX_SIDE || img.height > MAX_SIDE) {
        setError(`That image is ${img.width}×${img.height}px. Please use one up to 1080×1080px.`);
        return;
      }
      const scale = Math.min(1, STORE_SIDE / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      onChange(canvas.toDataURL(file.type === "image/png" ? "image/png" : "image/jpeg", 0.9));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError("Couldn't read that image. Please try another.");
    };
    img.src = url;
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
      {value ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Your business logo" className="max-h-28 max-w-full object-contain" />
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
              Change
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex min-h-40 w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border bg-card p-5 text-center transition-colors hover:border-primary hover:bg-brand-soft"
        >
          <ImagePlus className="size-7 text-primary" aria-hidden="true" />
          <span className="font-heading text-lg font-semibold">Add business logo</span>
          <span className="text-[14px] text-muted-foreground">Up to 1080×1080px. PNG or JPEG file.</span>
        </button>
      )}
      {error && (
        <p role="alert" className="mt-2 text-[14px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
