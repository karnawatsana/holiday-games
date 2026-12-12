"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const SIZE = 600;

/**
 * Live selfie only. Opens the front camera and takes a square ~600px JPEG.
 * There is deliberately no gallery or file upload path.
 */
export function CameraCapture({
  onCapture,
  onCancel,
  busy,
}: {
  onCapture: (photo: Blob) => void;
  onCancel?: () => void;
  busy?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<"starting" | "live" | "error">("starting");
  const [error, setError] = useState("");
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(async (reset = true) => {
    if (reset) {
      setState("starting");
      setError("");
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("This browser can't open the camera. Please open the link in Safari or Chrome.");
      setState("error");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      const v = videoRef.current;
      if (v) {
        v.srcObject = stream;
        await v.play().catch(() => {});
      }
      setState("live");
    } catch {
      setError("We need your camera to take a selfie. Allow camera access for this site in your browser, then try again.");
      setState("error");
    }
  }, []);

  useEffect(() => {
    // Opening the camera is an external system; state updates follow its result.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    start(false);
    return stop;
  }, [start, stop]);

  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);

  function snap() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const side = Math.min(v.videoWidth, v.videoHeight); // centre square
    const sx = (v.videoWidth - side) / 2;
    const sy = (v.videoHeight - side) / 2;
    const c = document.createElement("canvas");
    c.width = c.height = Math.min(SIZE, side);
    c.getContext("2d")!.drawImage(v, sx, sy, side, side, 0, 0, c.width, c.height);
    c.toBlob(
      (blob) => {
        if (!blob) return;
        stop();
        setShot({ blob, url: URL.createObjectURL(blob) });
      },
      "image/jpeg",
      0.82,
    );
  }

  function retake() {
    setShot(null);
    start();
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center gap-5 overflow-y-auto bg-cranberry px-6 py-6">
      <h2 className="display text-4xl">
        Take your <em className="text-mustard">selfie</em>
      </h2>
      <p className="text-center text-lg">Your team will see this photo. Look at the camera and smile.</p>

      <div className="relative aspect-square w-full max-w-sm overflow-hidden rounded-full ring-4 ring-cream">
        {/* live preview is mirrored like a mirror; the saved photo is not */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`h-full w-full -scale-x-100 object-cover ${shot || state === "error" ? "hidden" : ""}`}
        />
        {shot && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shot.url} alt="Your selfie" className="h-full w-full object-cover" />
        )}
        {state === "starting" && !shot && (
          <p className="absolute inset-0 flex items-center justify-center text-lg">Opening camera…</p>
        )}
        {state === "error" && (
          <p role="alert" className="absolute inset-0 flex items-center justify-center bg-cream p-8 text-center text-lg text-navy">
            {error}
          </p>
        )}
      </div>

      <div className="mt-auto flex w-full max-w-sm flex-col gap-3">
        {!shot && state === "live" && (
          <button onClick={snap} className="btn label min-h-14 rounded-full bg-cream px-8 text-lg text-cranberry active:scale-95">
            Take photo
          </button>
        )}
        {!shot && state === "error" && (
          <button onClick={() => start()} className="btn label min-h-14 rounded-full bg-cream px-8 text-lg text-cranberry active:scale-95">
            Try again
          </button>
        )}
        {shot && (
          <>
            <button
              disabled={busy}
              onClick={() => onCapture(shot.blob)}
              className="btn label min-h-14 rounded-full bg-cream px-8 text-lg text-cranberry active:scale-95 disabled:opacity-50"
            >
              {busy ? "Saving…" : "Use this photo"}
            </button>
            <button disabled={busy} onClick={retake} className="label min-h-12 rounded-full border-2 border-cream px-8 text-base disabled:opacity-50">
              Retake
            </button>
          </>
        )}
        {onCancel && !shot && (
          <button onClick={() => { stop(); onCancel(); }} className="label min-h-12 px-4 text-base underline underline-offset-4">
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
