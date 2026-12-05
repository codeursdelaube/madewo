import type { Metadata } from "next";
import Link from "next/link";
import { RoseStatic } from "@/components/landing/RoseStatic";

export const metadata: Metadata = {
  title: "Hors ligne",
  robots: { index: false },
};

/** Page de secours affichée par le service worker quand une page n'est pas disponible sans réseau. */
export default function HorsLignePage() {
  return (
    <section className="flex min-h-svh flex-col items-center justify-center px-5 pt-16 text-center">
      <RoseStatic className="w-28" />
      <h1 className="font-display mt-6 text-4xl font-semibold text-primary">
        Pas de réseau pour le moment
      </h1>
      <p className="mt-3 max-w-md text-base-content/80">
        Cette page n&apos;est pas disponible hors ligne. Le scanner du jour J,
        lui, continue de fonctionner si vous avez préparé la liste des invités.
      </p>
      <Link href="/" className="btn btn-primary mt-8 rounded-full">
        Réessayer
      </Link>
    </section>
  );
}
