"use client";

import { PhotoAngleKey } from "@/lib/types";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

// Full-screen live camera with a per-angle guide overlay, like a native
// camera app. getUserMedia requires HTTPS (or localhost) and user permission;
// on failure the parent falls back to file upload.

interface Props {
  angleKey: PhotoAngleKey;
  label: string;
  hint: string;
  onCapture: (file: File) => void;
  onClose: () => void;
}

type Facing = "user" | "environment";

const DEFAULT_FACING: Record<PhotoAngleKey, Facing> = {
  front: "user",
  crown: "environment",
  donor: "environment",
  left_temple: "user",
  right_temple: "user",
};

export default function CameraCapture({ angleKey, label, hint, onCapture, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<Facing>(DEFAULT_FACING[angleKey]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<{ url: string; blob: Blob } | null>(null);
  const [flash, setFlash] = useState(false);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setError(null);
    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: facing,
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setReady(true);
      } catch {
        if (!cancelled) {
          setError(
            "Couldn't access the camera. Allow camera permission in your browser, or use photo upload instead.",
          );
        }
      }
    }
    start();
    return () => {
      cancelled = true;
      stopStream();
    };
  }, [facing, stopStream]);

  // Revoke preview URL when replaced/unmounted
  useEffect(() => {
    return () => {
      if (snapshot) URL.revokeObjectURL(snapshot.url);
    };
  }, [snapshot]);

  function capture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    setFlash(true);
    setTimeout(() => setFlash(false), 180);
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setSnapshot({ url: URL.createObjectURL(blob), blob });
      },
      "image/jpeg",
      0.92,
    );
  }

  function accept() {
    if (!snapshot) return;
    stopStream();
    onCapture(new File([snapshot.blob], `${angleKey}.jpg`, { type: "image/jpeg" }));
  }

  const mirrored = facing === "user";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col bg-black"
    >
      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-5 py-4 text-white">
        <div>
          <p className="font-semibold">{label}</p>
          <p className="mt-0.5 max-w-xs text-xs text-white/70">{hint}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            stopStream();
            onClose();
          }}
          className="rounded-full bg-white/15 px-4 py-2 text-sm font-medium backdrop-blur hover:bg-white/25"
        >
          Close
        </button>
      </div>

      {/* Viewfinder */}
      <div className="relative flex-1 overflow-hidden">
        {error ? (
          <div className="flex h-full items-center justify-center px-8 text-center text-sm text-white/80">
            {error}
          </div>
        ) : (
          <>
            {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
            <video
              ref={videoRef}
              playsInline
              muted
              className={`absolute inset-0 h-full w-full object-cover ${mirrored ? "-scale-x-100" : ""} ${snapshot ? "invisible" : ""}`}
            />
            {snapshot && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={snapshot.url}
                alt="Captured preview"
                className={`absolute inset-0 h-full w-full object-cover ${mirrored ? "-scale-x-100" : ""}`}
              />
            )}
            {!snapshot && ready && <GuideOverlay angleKey={angleKey} />}
            <AnimatePresence>
              {flash && (
                <motion.div
                  initial={{ opacity: 0.9 }}
                  animate={{ opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="absolute inset-0 bg-white"
                />
              )}
            </AnimatePresence>
            {!ready && !snapshot && (
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="h-10 w-10 rounded-full border-2 border-white/20 border-t-white"
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom controls */}
      <div className="relative z-10 flex items-center justify-center gap-10 px-6 py-6">
        {snapshot ? (
          <>
            <button
              type="button"
              onClick={() => setSnapshot(null)}
              className="rounded-full bg-white/15 px-6 py-3 text-sm font-semibold text-white backdrop-blur hover:bg-white/25"
            >
              Retake
            </button>
            <motion.button
              type="button"
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              whileTap={{ scale: 0.95 }}
              onClick={accept}
              className="rounded-full bg-emerald-500 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/40 hover:bg-emerald-400"
            >
              Use this photo ✓
            </motion.button>
          </>
        ) : (
          <>
            <span className="w-14" />
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={capture}
              disabled={!ready}
              aria-label="Take photo"
              className="flex h-18 w-18 items-center justify-center rounded-full border-4 border-white/80 disabled:opacity-40"
              style={{ width: 72, height: 72 }}
            >
              <span className="block h-14 w-14 rounded-full bg-white" />
            </motion.button>
            <button
              type="button"
              onClick={() => setFacing(facing === "user" ? "environment" : "user")}
              aria-label="Flip camera"
              className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 9a8 8 0 0 1 14.2-3M20 15a8 8 0 0 1-14.2 3" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 2v4h-4M6 22v-4h4" />
              </svg>
            </button>
          </>
        )}
      </div>
    </motion.div>
  );
}

/** Dashed silhouette guide, positioned per angle. */
function GuideOverlay({ angleKey }: { angleKey: PhotoAngleKey }) {
  const caption: Record<PhotoAngleKey, string> = {
    front: "Align your face inside the outline, hair pushed back",
    crown: "Fill the frame with the top of your head",
    donor: "Fill the frame with the back of your head",
    left_temple: "Turn right — left temple inside the outline",
    right_temple: "Turn left — right temple inside the outline",
  };
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
      <motion.svg
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        viewBox="0 0 200 260"
        className="h-[62%] max-h-[420px]"
      >
        {angleKey === "front" ? (
          // Face oval + shoulders
          <>
            <ellipse cx="100" cy="110" rx="62" ry="82" fill="none" stroke="white" strokeWidth="2.5" strokeDasharray="8 7" opacity="0.85" />
            <path d="M30 250 Q100 195 170 250" fill="none" stroke="white" strokeWidth="2.5" strokeDasharray="8 7" opacity="0.6" />
          </>
        ) : angleKey === "crown" || angleKey === "donor" ? (
          // Round head from above/behind
          <circle cx="100" cy="125" r="78" fill="none" stroke="white" strokeWidth="2.5" strokeDasharray="8 7" opacity="0.85" />
        ) : (
          // Profile-ish oval, offset
          <ellipse
            cx={angleKey === "left_temple" ? 88 : 112}
            cy="115"
            rx="58"
            ry="80"
            fill="none"
            stroke="white"
            strokeWidth="2.5"
            strokeDasharray="8 7"
            opacity="0.85"
          />
        )}
      </motion.svg>
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mt-4 rounded-full bg-black/50 px-4 py-2 text-sm text-white backdrop-blur"
      >
        {caption[angleKey]}
      </motion.p>
    </div>
  );
}
