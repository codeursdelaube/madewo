"use client";

import { useState } from "react";

/**
 * Enveloppe qui s'ouvre au toucher pour révéler la carte. Animations CSS uniquement
 * (transform/opacity), désactivées si l'utilisateur préfère réduire les animations.
 */
export function EnvelopeReveal({
  children,
  initials,
  openLabel = "Ouvrir l'invitation",
  tapLabel = "Toucher pour ouvrir",
}: {
  children: React.ReactNode;
  initials: string;
  openLabel?: string;
  tapLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative mx-auto w-full max-w-[22rem]">
      <div
        className={`transition-all duration-700 ease-out motion-reduce:transition-none ${open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[12%] scale-95 opacity-0"}`}
        aria-hidden={!open}
      >
        {children}
      </div>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group absolute inset-x-0 top-[18%] mx-auto block aspect-[4/3] w-full cursor-pointer [perspective:900px]"
          aria-label={openLabel}
        >
          {/* Corps */}
          <span className="absolute inset-0 rounded-xl bg-[#F3E2CF] shadow-2xl" />
          <span className="absolute inset-x-0 bottom-0 h-[62%] rounded-b-xl bg-[#EAD3BA] [clip-path:polygon(0_0,50%_45%,100%_0,100%_100%,0_100%)]" />
          {/* Rabat */}
          <span className="absolute inset-x-0 top-0 h-[58%] origin-top rounded-t-xl bg-[#E6CBAE] transition-transform duration-500 [clip-path:polygon(0_0,100%_0,50%_100%)] group-hover:[transform:rotateX(18deg)] motion-reduce:transition-none" />
          {/* Sceau de cire */}
          <span className="absolute top-[46%] left-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#B3183F,#7A0F2B_60%,#55091D)] font-script text-2xl text-[#F1DEB0] shadow-lg ring-4 ring-[#7A0F2B]/30">
            {initials}
          </span>
          <span className="absolute inset-x-0 bottom-4 text-center text-sm font-semibold tracking-widest text-[#7A0F2B] uppercase">
            {tapLabel}
          </span>
        </button>
      ) : null}
    </div>
  );
}
