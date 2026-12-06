import type { Metadata } from "next";
import Link from "next/link";
import { InstallButton } from "@/components/pwa/InstallButton";
import { Logo } from "@/components/ui/Logo";
import { SignOutButton } from "./SignOutButton";

/** Pages privées : jamais dans les moteurs de recherche. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Espace organisateur (protégé par proxy.ts). */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-svh bg-base-200">
      <header className="sticky top-0 z-40 border-b border-base-300 bg-base-100 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link
            href="/tableau-de-bord"
            className="flex items-center gap-2"
            aria-label="Mes événements"
          >
            <Logo className="size-7" />
            <span className="font-script text-2xl text-primary">Madéwo</span>
          </Link>
          <details className="dropdown dropdown-end">
            <summary
              className="btn btn-ghost btn-sm btn-square"
              aria-label="Menu"
            >
              <svg
                viewBox="0 0 24 24"
                className="size-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </summary>
            <ul className="menu dropdown-content z-10 mt-3 w-64 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg">
              <li>
                <Link href="/tableau-de-bord">Mes événements</Link>
              </li>
              <li>
                <Link href="/evenements/nouveau">Nouveau mariage</Link>
              </li>
              <li>
                <Link href="/scanner">Scanner les invités (jour J)</Link>
              </li>
              <li>
                <InstallButton className="justify-start" />
              </li>
              <li>
                <SignOutButton />
              </li>
            </ul>
          </details>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
