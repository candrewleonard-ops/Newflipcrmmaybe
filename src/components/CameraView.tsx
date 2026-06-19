import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, RefreshCw, X, CameraOff } from "lucide-react";
import { Spinner } from "./Spinner";

type Facing = "environment" | "user";
type Status = "starting" | "live" | "denied" | "unsupported";

/**
 * Live camera surface with a graceful path to the system file picker.
 *
 * getUserMedia only works on secure origins and needs permission, so whenever
 * it isn't available we fall back to a native `capture` file input — meaning
 * "take a photo" always works, on any device, which is the whole point.
 */
export function CameraView({
  onCapture,
  onClose,
}: {
  onCapture: (blob: Blob) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [facing, setFacing] = useState<Facing>("environment");
  const [status, setStatus] = useState<Status>("starting");
  const [flash, setFlash] = useState(false);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(
    async (mode: Facing) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("unsupported");
        return;
      }
      setStatus("starting");
      stop();
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setStatus("live");
      } catch {
        setStatus("denied");
      }
    },
    [stop],
  );

  useEffect(() => {
    start(facing);
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facing]);

  const capture = useCallback(() => {
    const video = videoRef.current;
    if (!video || status !== "live") return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (facing === "user") {
      // Un-mirror selfie cam so the saved image matches reality.
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    setFlash(true);
    setTimeout(() => setFlash(false), 380);
    canvas.toBlob(
      (blob) => blob && onCapture(blob),
      "image/jpeg",
      0.92,
    );
  }, [facing, status, onCapture]);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onCapture(file);
    e.target.value = "";
  };

  const liveCamera = status === "live" || status === "starting";

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-black">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onFile}
      />

      {flash && (
        <div className="pointer-events-none absolute inset-0 z-20 animate-shutter bg-white" />
      )}

      {/* Top bar */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4 pt-[calc(1rem+var(--safe-top))]">
        <button
          onClick={onClose}
          className="grid h-10 w-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur"
          aria-label="Close camera"
        >
          <X size={22} />
        </button>
        {status === "live" && (
          <button
            onClick={() =>
              setFacing((f) => (f === "environment" ? "user" : "environment"))
            }
            className="grid h-10 w-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur"
            aria-label="Switch camera"
          >
            <RefreshCw size={20} />
          </button>
        )}
      </div>

      {/* Viewport */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        {liveCamera && (
          <video
            ref={videoRef}
            playsInline
            muted
            className={`h-full w-full object-cover ${
              facing === "user" ? "-scale-x-100" : ""
            }`}
          />
        )}

        {status === "starting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/70">
            <Spinner size={28} className="text-white" />
            <p className="text-sm">Starting camera…</p>
          </div>
        )}

        {(status === "denied" || status === "unsupported") && (
          <div className="flex flex-col items-center justify-center gap-4 px-10 text-center text-white">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/10">
              <CameraOff size={30} />
            </div>
            <div>
              <p className="font-semibold">
                {status === "denied"
                  ? "Camera access blocked"
                  : "Live camera not available"}
              </p>
              <p className="mt-1 text-sm text-white/60">
                No problem — pick a photo from your device instead.
              </p>
            </div>
            <button
              onClick={() => fileRef.current?.click()}
              className="btn bg-white text-slate-900"
            >
              <ImagePlus size={18} /> Choose photo
            </button>
          </div>
        )}
      </div>

      {/* Controls */}
      {status === "live" && (
        <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between px-8 pb-[calc(2rem+var(--safe-bottom))] pt-6">
          <button
            onClick={() => fileRef.current?.click()}
            className="grid h-12 w-12 place-items-center rounded-xl bg-white/15 text-white backdrop-blur"
            aria-label="Upload from library"
          >
            <ImagePlus size={22} />
          </button>

          <button
            onClick={capture}
            className="group grid h-20 w-20 place-items-center rounded-full ring-4 ring-white/80 active:scale-95"
            aria-label="Take photo"
          >
            <span className="grid h-16 w-16 place-items-center rounded-full bg-white text-slate-900 transition group-active:bg-slate-200">
              <Camera size={26} />
            </span>
          </button>

          {/* Spacer to keep the shutter centered */}
          <div className="h-12 w-12" />
        </div>
      )}
    </div>
  );
}
