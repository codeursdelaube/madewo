"use client";

import { useEffect, useRef } from "react";

type Petal = {
  x: number;
  y: number;
  size: number;
  speed: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rotation: number;
  spin: number;
  flipSpeed: number;
  color: string;
};

const COLORS = ["#C8102E", "#B3122F", "#D92B45", "#9E0B24", "#E5485F"];

/**
 * Pluie de pétales de rose sur un canvas.
 * - 30 pétales sur mobile, 45 sur grand écran.
 * - Désactivée si « réduire les animations » est activé.
 * - En pause quand le hero sort de l'écran ou que l'onglet est caché.
 * - Démarre après le premier rendu (requestIdleCallback) pour ne pas retarder l'affichage.
 */
export function PetalRain({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduceQuery.matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let petals: Petal[] = [];
    let raf = 0;
    let last = 0;
    let visible = true;
    let running = false;

    const random = (min: number, max: number) =>
      min + Math.random() * (max - min);

    const makePetal = (initial: boolean): Petal => ({
      x: random(0, width),
      y: initial ? random(-height, height) : random(-60, -20),
      size: random(7, 15),
      speed: random(28, 70), // px/s
      swayAmp: random(12, 40),
      swayFreq: random(0.4, 1.1),
      phase: random(0, Math.PI * 2),
      rotation: random(0, Math.PI * 2),
      spin: random(-1.2, 1.2),
      flipSpeed: random(1, 2.6),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = width < 640 ? 30 : 45;
      petals = Array.from({ length: count }, () => makePetal(true));
    };

    const drawPetal = (p: Petal, t: number) => {
      const flip = Math.cos(t * p.flipSpeed + p.phase); // simule la rotation 3D du pétale
      ctx.save();
      ctx.translate(p.x + Math.sin(t * p.swayFreq + p.phase) * p.swayAmp, p.y);
      ctx.rotate(p.rotation);
      ctx.scale(1, 0.35 + Math.abs(flip) * 0.65);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = p.color;
      const s = p.size;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.9, -s * 0.9, s * 0.8, s * 0.6, 0, s);
      ctx.bezierCurveTo(-s * 0.8, s * 0.6, -s * 0.9, -s * 0.9, 0, -s);
      ctx.fill();
      // reflet
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(-s * 0.2, -s * 0.3, s * 0.18, s * 0.45, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, width, height);
      for (const p of petals) {
        p.y += p.speed * dt;
        p.rotation += p.spin * dt;
        if (p.y > height + 30) Object.assign(p, makePetal(false));
        drawPetal(p, t);
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || !visible || document.hidden) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    const onVisibility = () => (document.hidden ? stop() : start());
    const onReduceChange = () => {
      if (reduceQuery.matches) {
        stop();
        ctx.clearRect(0, 0, width, height);
      } else start();
    };

    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const boot = () => {
      resize();
      observer.observe(canvas);
      canvas.style.opacity = "1";
      start();
    };
    // Démarre une fois la page chargée et le fil principal libre : ne retarde ni
    // l'affichage ni l'interactivité (important sur Android d'entrée de gamme).
    const schedule = () => {
      timeoutId = setTimeout(() => {
        if ("requestIdleCallback" in window)
          idleId = window.requestIdleCallback(boot, { timeout: 2000 });
        else boot();
      }, 600);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    reduceQuery.addEventListener("change", onReduceChange);

    return () => {
      stop();
      window.removeEventListener("load", schedule);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) clearTimeout(timeoutId);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      reduceQuery.removeEventListener("change", onReduceChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ opacity: 0, transition: "opacity 1.2s ease" }}
      aria-hidden="true"
    />
  );
}
