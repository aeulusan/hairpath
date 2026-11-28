"use client";

import CameraCapture from "@/components/CameraCapture";
import { assessPhotoQuality, PhotoQuality } from "@/lib/photo-quality";
import { PHOTO_ANGLES, PhotoAngleKey } from "@/lib/types";
import imageCompression from "browser-image-compression";
import { AnimatePresence, motion } from "motion/react";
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
      {PHOTO_ANGLES.map((angle, i) => (
        <motion.div
          key={angle.key}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: i * 0.07 }}
        >
          <AngleCard
            angleKey={angle.key}
            label={angle.label}
            hint={angle.hint}
            required={angle.required}
            photo={photos[angle.key]}
            onChange={(photo) => onChange(angle.key, photo)}
          />
        </motion.div>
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
  const [cameraOpen, setCameraOpen] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      // Compress + normalize to JPEG client-side: faster uploads on mobile
      // data, converts HEIC where the browser can decode it, strips EXIF/GPS.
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
    <div
      className={`rounded-2xl border p-4 transition-colors ${
        photo ? "border-emerald-200 bg-emerald-50/40" : "border-zinc-200"
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="flex items-center gap-1.5 font-medium text-zinc-900">
          {label}
          <AnimatePresence>
            {photo && (
              <motion.span
                initial={{ scale: 0, rotate: -90 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0 }}
                className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[11px] font-bold text-white"
              >
                ✓
              </motion.span>
            )}
          </AnimatePresence>
        </h3>
        <span className="text-xs text-zinc-500">{required ? "Required" : "Optional"}</span>
      </div>
      <p className="mt-1 text-sm text-zinc-500">{hint}</p>

      {photo ? (
        <div className="mt-3">
          <motion.img
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            src={photo.previewUrl}
            alt={`${label} preview`}
            className="h-40 w-full rounded-xl object-cover"
          />
          {photo.quality.warnings.length > 0 && (
            <ul className="mt-2 space-y-1">
              {photo.quality.warnings.map((w) => (
                <motion.li
                  key={w}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-sm text-amber-700"
                >
                  ⚠ {w}
                </motion.li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex gap-4">
            <button
              type="button"
              onClick={() => setCameraOpen(true)}
              className="text-sm font-medium text-emerald-700 hover:underline"
            >
              Retake with camera
            </button>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="text-sm font-medium text-zinc-500 hover:underline"
            >
              Upload instead
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-[1.4fr_1fr] gap-2">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            disabled={busy}
            onClick={() => setCameraOpen(true)}
            className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
              <path d="M4 8h2.2l1.4-2h8.8l1.4 2H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
              <circle cx="12" cy="13" r="3.4" />
            </svg>
            {busy ? "Processing…" : "Take photo"}
          </motion.button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-zinc-300 text-sm font-medium text-zinc-600 hover:border-emerald-500 hover:text-emerald-700 disabled:opacity-50"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0 4 4m-4-4-4 4M4 20h16" />
            </svg>
            Upload
          </motion.button>
        </div>
      )}

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <AnimatePresence>
        {cameraOpen && (
          <CameraCapture
            angleKey={angleKey}
            label={label}
            hint={hint}
            onClose={() => setCameraOpen(false)}
            onCapture={(file) => {
              setCameraOpen(false);
              handleFile(file);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
