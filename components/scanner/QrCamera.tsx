"use client";

import { useEffect, useRef, useState } from "react";

type Detector = {
  detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]>;
};

/**
 * Caméra arrière + détection QR. BarcodeDetector natif (Chrome Android) sinon jsQR chargé
 * à la demande. `paused` suspend l'analyse pendant l'affichage d'un résultat.
 */
export function QrCamera({
  onCode,
  paused,
}: {
  onCode: (value: string) => void;
  paused: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const pausedRef = useRef(paused);
  const onCodeRef = useRef(onCode);
  useEffect(() => {
    pausedRef.current = paused;
    onCodeRef.current = onCode;
  });

  useEffect(() => {
    let stream: MediaStream | null = null;
    let stopped = false;
    let timer = 0;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let detector: Detector | null = null;
    let jsqr:
      | ((
          d: Uint8ClampedArray,
          w: number,
          h: number,
        ) => { data: string } | null)
      | null = null;

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
          },
          audio: false,
        });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        const v = video.current!;
        v.srcObject = stream;
        await v.play();
        const BD = (
          globalThis as unknown as {
            BarcodeDetector?: new (o: { formats: string[] }) => Detector;
          }
        ).BarcodeDetector;
        if (BD) detector = new BD({ formats: ["qr_code"] });
        else jsqr = (await import("jsqr")).default;
        loop();
      } catch {
        setError(
          "Impossible d'accéder à la caméra. Autorisez-la dans les réglages du navigateur, ou utilisez la recherche par nom.",
        );
      }
    }

    async function tick() {
      const v = video.current;
      if (!v || v.readyState < 2 || pausedRef.current) return;
      if (detector) {
        const codes = await detector.detect(v);
        if (codes[0]?.rawValue) onCodeRef.current(codes[0].rawValue);
      } else if (jsqr && ctx) {
        const w = 480;
        const h = Math.round((v.videoHeight / v.videoWidth) * w) || 480;
        canvas.width = w;
        canvas.height = h;
        ctx.drawImage(v, 0, 0, w, h);
        const res = jsqr(ctx.getImageData(0, 0, w, h).data, w, h);
        if (res?.data) onCodeRef.current(res.data);
      }
    }

    function loop() {
      if (stopped) return;
      tick()
        .catch(() => {})
        .finally(() => {
          timer = window.setTimeout(loop, 200);
        });
    }

    start();
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-black">
      <video
        ref={video}
        className="size-full object-cover"
        playsInline
        muted
        aria-label="Caméra du scanner"
      />
      <div
        className="pointer-events-none absolute inset-[14%] rounded-2xl border-4 border-white/80 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]"
        aria-hidden="true"
      />
      {error ? (
        <p className="absolute inset-x-4 bottom-4 rounded-xl bg-black/80 p-3 text-center text-sm text-white">
          {error}
        </p>
      ) : null}
    </div>
  );
}
