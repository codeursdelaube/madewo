/**
 * Coque du téléphone de la démo de scan (présentation pure, utilisable côté serveur et client).
 * `scanLine` et `overlay` sont fournis par la version animée (ScanDemo).
 */
export function ScanPhone({
  qrSvg,
  scanningLabel,
  scanLine,
  overlay,
}: {
  qrSvg: string;
  scanningLabel: string;
  scanLine?: React.ReactNode;
  overlay?: React.ReactNode;
}) {
  return (
    <div className="relative w-[min(64vw,260px)] rounded-[2.6rem] bg-ink p-2.5 shadow-2xl ring-1 ring-black/10">
      <div
        className="absolute top-3 left-1/2 z-20 h-5 w-20 -translate-x-1/2 rounded-full bg-ink"
        aria-hidden="true"
      />
      <div className="relative aspect-9/19 overflow-hidden rounded-[2.1rem] bg-[#1d1416]">
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-6">
          <p className="text-xs font-medium tracking-wide text-white/75">
            {scanningLabel}
          </p>
          <div className="relative aspect-square w-full">
            {[
              "top-0 left-0 border-t-4 border-l-4 rounded-tl-xl",
              "top-0 right-0 border-t-4 border-r-4 rounded-tr-xl",
              "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-xl",
              "bottom-0 right-0 border-b-4 border-r-4 rounded-br-xl",
            ].map((c) => (
              <span
                key={c}
                className={`absolute size-8 border-gold ${c}`}
                aria-hidden="true"
              />
            ))}
            <div
              className="absolute inset-[12%] rounded-lg bg-white p-2"
              aria-hidden="true"
            >
              <div
                className="size-full [&>svg]:size-full"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            </div>
            {scanLine}
          </div>
        </div>
        {overlay}
      </div>
    </div>
  );
}

/** Compteur d'arrivées (version statique ; la version animée le remplace). */
export function ScanCounterStatic({
  count,
  total,
  label,
  demoLabel,
}: {
  count: number;
  total: number;
  label: string;
  demoLabel: string;
}) {
  return (
    <>
      <div className="mt-8 flex items-baseline gap-2">
        <span className="font-display text-5xl font-bold text-primary tabular-nums">
          <span className="inline-block min-w-[3ch] text-right">{count}</span>
          <span className="text-base-content/60"> / {total}</span>
        </span>
        <span className="text-sm text-base-content/75">{label}</span>
      </div>
      <p className="mt-1 text-xs tracking-widest text-base-content/75 uppercase">
        {demoLabel}
      </p>
    </>
  );
}
