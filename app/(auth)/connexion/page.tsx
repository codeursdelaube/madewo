import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RoseStatic } from "@/components/landing/RoseStatic";
import { Logo } from "@/components/ui/Logo";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Connexion",
  robots: { index: false },
};

export default function ConnexionPage() {
  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-base-200 px-5 py-12">
      <RoseStatic className="pointer-events-none absolute -top-12 -right-14 w-48 opacity-30 blur-[2px]" />
      <RoseStatic
        className="pointer-events-none absolute -bottom-16 -left-16 w-56 opacity-25 blur-[3px]"
        leaves={false}
      />
      <div className="relative w-full max-w-sm">
        <Link
          href="/"
          className="flex flex-col items-center gap-2"
          aria-label="Madéwo, accueil"
        >
          <Logo className="size-14" />
          <span className="font-script text-5xl text-primary">Madéwo</span>
        </Link>
        <div className="mt-8 rounded-box border border-base-300 bg-base-100 p-6 shadow-xl">
          <h1 className="font-display text-center text-3xl font-semibold">
            Bienvenue
          </h1>
          <p className="mt-1 text-center text-sm text-base-content/75">
            Connectez-vous pour organiser votre mariage.
          </p>
          <Suspense fallback={<div className="skeleton mt-6 h-64 w-full" />}>
            <LoginForm />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-xs text-base-content/70">
          En continuant, vous acceptez nos{" "}
          <Link href="/cgu" className="link">
            conditions
          </Link>{" "}
          et notre{" "}
          <Link href="/confidentialite" className="link">
            politique de confidentialité
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
