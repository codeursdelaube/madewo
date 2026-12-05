"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Platform = "android" | "ios" | "other";

type PwaState = {
  /** L'app tourne déjà en mode installé (display-mode: standalone). */
  installed: boolean;
  /** Chrome/Android a fourni une invite d'installation utilisable. */
  canPrompt: boolean;
  platform: Platform;
  /** Ouvre l'invite native (Android/Chrome). Renvoie true si acceptée. */
  promptInstall: () => Promise<boolean>;
};

const PwaContext = createContext<PwaState | null>(null);

// L'événement peut arriver avant le montage de React : on le capte dès le chargement du module.
let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    listeners.forEach((l) => l());
  });
}

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  // iPadOS se présente comme un Mac avec écran tactile.
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  if (isIos) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "other";
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [installed, setInstalled] = useState(false);
  const [canPrompt, setCanPrompt] = useState(false);
  const [platform, setPlatform] = useState<Platform>("other");

  useEffect(() => {
    // Lecture de l'environnement navigateur après l'hydratation (évite un décalage SSR).
    /* eslint-disable react-hooks/set-state-in-effect */
    setPlatform(detectPlatform());
    setInstalled(isStandalone());
    setCanPrompt(deferredPrompt !== null);
    /* eslint-enable react-hooks/set-state-in-effect */

    const update = () => {
      setCanPrompt(deferredPrompt !== null);
      setInstalled(isStandalone());
    };
    listeners.add(update);
    const mq = window.matchMedia("(display-mode: standalone)");
    mq.addEventListener("change", update);

    // Service worker : uniquement en production (fichier généré par `serwist build`).
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {});
    }

    return () => {
      listeners.delete(update);
      mq.removeEventListener("change", update);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return false;
    const event = deferredPrompt;
    deferredPrompt = null;
    setCanPrompt(false);
    await event.prompt();
    const { outcome } = await event.userChoice;
    return outcome === "accepted";
  }, []);

  const value = useMemo(
    () => ({ installed, canPrompt, platform, promptInstall }),
    [installed, canPrompt, platform, promptInstall],
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwa() {
  const ctx = useContext(PwaContext);
  if (!ctx) throw new Error("usePwa doit être utilisé dans <PwaProvider>");
  return ctx;
}
