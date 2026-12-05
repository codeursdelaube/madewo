"use client";

import { useRef } from "react";
import { usePwa } from "./PwaProvider";

type InstallButtonProps = {
  className?: string;
  label?: string;
};

/**
 * Bouton « Installer l'application ».
 *  - Android / Chrome : déclenche l'invite native gardée depuis `beforeinstallprompt`.
 *  - iPhone / Safari : pas d'invite automatique → fenêtre avec les étapes.
 *  - Ailleurs sans invite disponible : mêmes explications génériques.
 *  - Déjà installée : bouton masqué.
 */
export function InstallButton({
  className = "btn btn-outline btn-primary",
  label = "Installer l'application",
}: InstallButtonProps) {
  const { installed, canPrompt, platform, promptInstall } = usePwa();
  const dialogRef = useRef<HTMLDialogElement>(null);

  if (installed) return null;

  async function onClick() {
    if (canPrompt) {
      await promptInstall();
      return;
    }
    dialogRef.current?.showModal();
  }

  return (
    <>
      <button type="button" className={className} onClick={onClick}>
        <DownloadIcon />
        {label}
      </button>

      <dialog ref={dialogRef} className="modal modal-bottom sm:modal-middle">
        <div className="modal-box bg-base-100">
          <h2 className="font-display text-2xl font-semibold text-primary">
            Installer Madéwo
          </h2>
          {platform === "ios" ? (
            <ol className="mt-4 space-y-3 text-sm">
              <li className="flex gap-3">
                <StepNumber n={1} />
                <span>
                  Dans Safari, touchez le bouton <strong>Partager</strong>{" "}
                  <ShareIcon /> en bas de l&apos;écran.
                </span>
              </li>
              <li className="flex gap-3">
                <StepNumber n={2} />
                <span>
                  Faites défiler et choisissez{" "}
                  <strong>Sur l&apos;écran d&apos;accueil</strong>.
                </span>
              </li>
              <li className="flex gap-3">
                <StepNumber n={3} />
                <span>
                  Touchez <strong>Ajouter</strong> : Madéwo apparaît comme une
                  application.
                </span>
              </li>
            </ol>
          ) : (
            <ol className="mt-4 space-y-3 text-sm">
              <li className="flex gap-3">
                <StepNumber n={1} />
                <span>
                  Ouvrez le menu du navigateur <strong>⋮</strong> (en haut à
                  droite).
                </span>
              </li>
              <li className="flex gap-3">
                <StepNumber n={2} />
                <span>
                  Choisissez <strong>Installer l&apos;application</strong> ou{" "}
                  <strong>Ajouter à l&apos;écran d&apos;accueil</strong>.
                </span>
              </li>
            </ol>
          )}
          <div className="modal-action">
            <form method="dialog">
              <button className="btn btn-primary">J&apos;ai compris</button>
            </form>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button aria-label="Fermer">Fermer</button>
        </form>
      </dialog>
    </>
  );
}

function StepNumber({ n }: { n: number }) {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary-content">
      {n}
    </span>
  );
}

function DownloadIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5" />
      <path d="M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg
      aria-label="icône Partager"
      role="img"
      viewBox="0 0 24 24"
      className="inline size-4 align-text-bottom"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
    </svg>
  );
}
