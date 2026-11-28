"use client";

import { assessPhotoQuality, PhotoQuality } from "@/lib/photo-quality";
import { PHOTO_ANGLES, PhotoAngleKey } from "@/lib/types";
import imageCompression from "browser-image-compression";
import { useRef, useState } from "react";

export interface CapturedPhoto {
  file: File;
  previewUrl: string;
  quality: PhotoQuality;
}

export type PhotoMap = Partial<Record<PhotoAngleKey, CapturedPhoto>>;

interface Props {
  photos: PhotoMap;
  onChange: (angle: PhotoAngleKey, photo: CapturedPhoto | null) => void;
}

export default function PhotoCapture({ photos, onChange }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {PHOTO_ANGLES.map((angle) => (
        <AngleCard
          key={angle.key}
          angleKey={angle.key}
          label={angle.label}
          hint={angle.hint}
          required={angle.required}
          photo={photos[angle.key]}
          onChange={(photo) => onChange(angle.key, photo)}
        />
      ))}
    </div>
  );
}

function AngleCard({
  angleKey,
  label,
  hint,
  required,
  photo,
  onChange,
}: {
  angleKey: PhotoAngleKey;
  label: string;
  hint: string;
  required: boolean;
  photo: CapturedPhoto | undefined;
  onChange: (photo: CapturedPhoto | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      // Compress + normalize to JPEG client-side: faster uploads on mobile
      // data, and converts HEIC on browsers that can decode it.
      const compressed = await imageCompression(file, {
        maxWidthOrHeight: 1600,
        maxSizeMB: 1.5,
        fileType: "image/jpeg",
        useWebWorker: true,
      });
      const quality = await assessPhotoQuality(compressed);
      if (photo) URL.revokeObjectURL(photo.previewUrl);
      onChange({
        file: compressed,
        previewUrl: URL.createObjectURL(compressed),
        quality,
      });
    } catch {
      setError(
        "Couldn't read this image. Try a JPEG or PNG, or take a new photo with your camera.",
      );
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="rounded-xl border border-zinc-200 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-medium text-zinc-900">{label}</h3>
        <span className="text-xs text-zinc-500">
          {required ? "Required" : "Optional"}
        </span>
      </div>
      <p className="mt-1 text-sm text-zinc-500">{hint}</p>

      {photo ? (
        <div className="mt-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.previewUrl}
            alt={`${label} preview`}
            className="h-40 w-full rounded-lg object-cover"
          />
          {photo.quality.warnings.length > 0 && (
            <ul className="mt-2 space-y-1">
              {photo.quality.warnings.map((w) => (
                <li key={w} className="text-sm text-amber-700">
                  ⚠ {w}
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-2 text-sm font-medium text-emerald-700 hover:underline"
          >
            Retake photo
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="mt-3 flex h-24 w-full items-center justify-center rounded-lg border-2 border-dashed border-zinc-300 text-sm font-medium text-zinc-600 hover:border-emerald-500 hover:text-emerald-700 disabled:opacity-50"
        >
          {busy ? "Processing…" : "Add photo"}
        </button>
      )}

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture={angleKey === "front" ? "user" : undefined}
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  );
}
