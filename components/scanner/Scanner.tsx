"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { DeviceScan, Manifest, ScanOutcome } from "@/lib/scan/types";
import { deviceId, idb } from "@/lib/scanner/idb";
import { applyAdmission, decideLocally } from "@/lib/scanner/local";
import { createClient } from "@/lib/supabase/client";
import { QrCamera } from "./QrCamera";
import { ResultScreen } from "./ResultScreen";

const VIBRATE: Record<ScanOutcome["result"], number[]> = {
  ADMITTED: [90],
  ALREADY_FULL: [80, 60, 80],
  NOT_ALLOWED: [80, 60, 80],
  WRONG_EVENT: [300],
  INVALID: [300],
};

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

async function fetchWithTimeout(input: string, init: RequestInit, ms: number) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(input, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

export function Scanner({
  subEventId,
  subEventName,
  eventTitle,
}: {
  subEventId: string;
  subEventName: string;
  eventTitle: string;
}) {
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [prepError, setPrepError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<{
    o: ScanOutcome;
    offline: boolean;
  } | null>(null);
  const [serverArrivals, setServerArrivals] = useState<number | null>(null);
  const [expected, setExpected] = useState<number | null>(null);
  const [pending, setPending] = useState<DeviceScan[]>([]);
  const [conflicts, setConflicts] = useState(0);
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"camera" | "search">("camera");
  const last = useRef<{ value: string; at: number } | null>(null);
  const busy = useRef(false);
  const manifestRef = useRef<Manifest | null>(null);
  useEffect(() => {
    manifestRef.current = manifest;
  }, [manifest]);

  const now =
    useSyncExternalStore(
      subscribeMinute,
      () => Math.floor(Date.now() / 60_000),
      () => 0,
    ) * 60_000;
  const manifestValid = Boolean(
    manifest && now > 0 && new Date(manifest.expiresAt).getTime() > now,
  );

  const refreshStats = useCallback(async () => {
    try {
      const r = await fetchWithTimeout(
        `/api/scan/stats?sub=${subEventId}`,
        { cache: "no-store" },
        5000,
      );
      if (r.ok) {
        const d = (await r.json()) as { arrivals: number; expected: number };
        setServerArrivals(d.arrivals);
        setExpected(d.expected);
      }
    } catch {
      /* hors ligne */
    }
  }, [subEventId]);

  const prepare = useCallback(async () => {
    setPreparing(true);
    setPrepError(null);
    try {
      const r = await fetchWithTimeout(
        `/api/scan/manifest?sub=${subEventId}`,
        { cache: "no-store" },
        20_000,
      );
      if (!r.ok) throw new Error(String(r.status));
      const m = (await r.json()) as Manifest;
      await idb.putManifest(m);
      setManifest(m);
    } catch {
      setPrepError(
        "Préparation impossible (réseau). Réessayez dès que possible.",
      );
    } finally {
      setPreparing(false);
    }
  }, [subEventId]);

  const syncing = useRef(false);
  const sync = useCallback(async () => {
    const queue = await idb.pending(subEventId);
    setPending(queue);
    if (!queue.length || !navigator.onLine || syncing.current) return;
    syncing.current = true;
    try {
      const r = await fetchWithTimeout(
        "/api/scan/sync",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ subEventId, scans: queue.slice(0, 500) }),
        },
        20_000,
      );
      if (!r.ok) return;
      const d = (await r.json()) as {
        synced: string[];
        conflicts: number;
        arrivals: number;
      };
      await idb.remove(d.synced);
      setConflicts((c) => c + d.conflicts);
      setServerArrivals(d.arrivals);
      setPending(await idb.pending(subEventId));
    } catch {
      /* on réessaiera */
    } finally {
      syncing.current = false;
    }
  }, [subEventId]);

  // Le service worker garde ce document : la page se rouvre même sans réseau le jour J.
  // (Au tout premier passage, on attend qu'il contrôle la page.)
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const sw = navigator.serviceWorker;
    const warm = () => {
      if (navigator.onLine)
        fetch(window.location.pathname, {
          headers: { accept: "text/html" },
          credentials: "same-origin",
        }).catch(() => {});
    };
    if (sw.controller) warm();
    else sw.addEventListener("controllerchange", warm, { once: true });
    return () => sw.removeEventListener("controllerchange", warm);
  }, []);

  // Chargement : manifeste local, puis préparation automatique si en ligne.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const m = await idb.getManifest(subEventId).catch(() => undefined);
      if (!cancelled && m) setManifest(m);
      setPending(await idb.pending(subEventId).catch(() => []));
      if (navigator.onLine) {
        await sync();
        await prepare();
        await refreshStats();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [subEventId, prepare, sync, refreshStats]);

  // Synchronisation au retour du réseau + toutes les 20 s.
  useEffect(() => {
    if (!online) return;
    const first = setTimeout(() => void sync(), 0);
    const t = setInterval(() => void sync().then(refreshStats), 20_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [online, sync, refreshStats]);

  // Compteur en temps réel (Supabase Realtime) : chaque nouveau scan relance le comptage.
  useEffect(() => {
    const supabase = createClient();
    let debounce = 0;
    const channel = supabase
      .channel(`scans-${subEventId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "scans",
          filter: `subEventId=eq.${subEventId}`,
        },
        () => {
          clearTimeout(debounce);
          debounce = window.setTimeout(refreshStats, 400);
        },
      )
      .subscribe();
    return () => {
      clearTimeout(debounce);
      void supabase.removeChannel(channel);
    };
  }, [subEventId, refreshStats]);

  const handle = useCallback(
    async (raw: string) => {
      const t = Date.now();
      if (busy.current) return;
      if (
        last.current &&
        last.current.value === raw &&
        t - last.current.at < 3000
      )
        return;
      busy.current = true;
      last.current = { value: raw, at: t };
      const scan: DeviceScan = {
        clientId: crypto.randomUUID(),
        subEventId,
        qr: raw,
        scannedAt: new Date(t).toISOString(),
        deviceId: deviceId(),
      };
      let result: { o: ScanOutcome; offline: boolean } | null = null;

      if (navigator.onLine) {
        try {
          const r = await fetchWithTimeout(
            "/api/scan",
            {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify(scan),
            },
            3500,
          );
          if (r.ok) {
            const d = (await r.json()) as {
              outcome: ScanOutcome;
              arrivals: number;
            };
            result = { o: d.outcome, offline: false };
            setServerArrivals(d.arrivals);
          }
        } catch {
          /* bascule hors ligne */
        }
      }
      const m = manifestRef.current;
      if (!result && m && new Date(m.expiresAt).getTime() > t) {
        const o = await decideLocally(m, raw);
        await idb.enqueue({
          ...scan,
          localResult: o.result,
          localSeatsIn: o.seatsIn,
        });
        setPending(await idb.pending(subEventId));
        result = { o, offline: true };
      }
      if (result && m) {
        const updated = applyAdmission(m, result.o, "cet appareil");
        if (updated !== m) {
          setManifest(updated);
          await idb.putManifest(updated);
        }
      }
      if (!result) {
        result = { o: { result: "INVALID" }, offline: true };
        setPrepError(
          "Hors ligne et jour J non préparé : impossible de vérifier. Reconnectez-vous puis « Préparer le jour J ».",
        );
      }
      navigator.vibrate?.(VIBRATE[result.o.result]);
      setOutcome(result);
      setSearch("");
      busy.current = false;
    },
    [subEventId],
  );

  const pendingSeats = pending
    .filter((p) => p.localResult === "ADMITTED")
    .reduce((n, p) => n + (p.localSeatsIn ?? 0), 0);
  const arrivalsShown = (serverArrivals ?? 0) + pendingSeats;

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q.length < 2 || !manifest) return [];
    return manifest.guests
      .filter((g) => g.name.toLowerCase().includes(q))
      .slice(0, 12);
  }, [search, manifest]);

  return (
    <div className="mx-auto grid max-w-md gap-4">
      <div
        role="status"
        className={`flex items-center justify-between rounded-box px-4 py-2 text-sm font-semibold ${online ? "bg-success/15 text-success" : "bg-warning/20 text-warning-content"}`}
      >
        <span className="flex items-center gap-2">
          <span
            className={`size-2.5 rounded-full ${online ? "bg-success" : "bg-warning"}`}
            aria-hidden="true"
          />
          {online
            ? "En ligne"
            : "Hors ligne — les scans sont gardés sur le téléphone"}
        </span>
        {pending.length ? (
          <span className="badge badge-sm">
            {pending.length} à synchroniser
          </span>
        ) : null}
      </div>

      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs text-base-content/60">{eventTitle}</p>
          <h1 className="font-display text-2xl font-semibold text-primary">
            {subEventName}
          </h1>
        </div>
        <div className="text-right" aria-live="polite">
          <p className="font-display text-4xl font-semibold leading-none">
            {serverArrivals === null && !pendingSeats ? "—" : arrivalsShown}
          </p>
          <p className="text-xs text-base-content/60">
            arrivés{expected ? ` / ${expected} attendus` : ""}
          </p>
        </div>
      </div>
      {conflicts ? (
        <p className="alert alert-warning alert-soft text-sm">
          {conflicts} double(s) entrée(s) détectée(s) après synchronisation
          (signalées, rien n&apos;est bloqué).
        </p>
      ) : null}

      <div role="tablist" className="tabs tabs-box">
        <button
          role="tab"
          type="button"
          className={`tab flex-1 ${mode === "camera" ? "tab-active" : ""}`}
          aria-selected={mode === "camera"}
          onClick={() => setMode("camera")}
        >
          Scanner un QR
        </button>
        <button
          role="tab"
          type="button"
          className={`tab flex-1 ${mode === "search" ? "tab-active" : ""}`}
          aria-selected={mode === "search"}
          onClick={() => setMode("search")}
        >
          Chercher un nom
        </button>
      </div>

      {mode === "camera" ? (
        <QrCamera onCode={handle} paused={Boolean(outcome)} />
      ) : (
        <div>
          <input
            type="search"
            className="input input-lg w-full"
            placeholder="Nom de l'invité…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Nom de l'invité"
            autoFocus
          />
          {!manifest ? (
            <p className="mt-2 text-sm text-base-content/70">
              Préparez le jour J pour chercher par nom.
            </p>
          ) : null}
          <ul className="mt-2 divide-y divide-base-300 rounded-box border border-base-300 bg-base-100">
            {matches.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 p-3 text-left"
                  onClick={() => handle(`manual:${g.id}`)}
                >
                  <span>
                    <span className="block font-semibold">{g.name}</span>
                    <span className="text-xs text-base-content/60">
                      {g.seats} place(s)
                      {g.admitted ? ` · ${g.admitted} déjà entré(s)` : ""}
                    </span>
                  </span>
                  <span className="btn btn-sm btn-success">Admettre</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-box border border-base-300 bg-base-100 p-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Préparer le jour J</p>
            <p className="text-xs text-base-content/70">
              {manifest
                ? `${manifest.guests.length} invités sur ce téléphone · valable jusqu'au ${new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(manifest.expiresAt))}${manifestValid || !now ? "" : " (expiré)"}`
                : "Téléchargez la liste pour scanner même sans réseau (48 h)."}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={prepare}
            disabled={preparing || !online}
          >
            {preparing ? (
              <span className="loading loading-spinner loading-xs" />
            ) : null}
            {manifest ? "Mettre à jour" : "Préparer"}
          </button>
        </div>
        {prepError ? (
          <p className="mt-2 text-xs text-error">{prepError}</p>
        ) : null}
      </div>

      {outcome ? (
        <ResultScreen
          outcome={outcome.o}
          offline={outcome.offline}
          onClose={() => {
            setOutcome(null);
            last.current = null;
          }}
        />
      ) : null}
    </div>
  );
}

function subscribeMinute(cb: () => void) {
  const t = setInterval(cb, 30_000);
  return () => clearInterval(t);
}
