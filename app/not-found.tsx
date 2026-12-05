import type { Metadata } from "next";
import Link from "next/link";
import {
  ErrorScreen,
  outlineBtn,
  primaryBtn,
} from "@/components/errors/ErrorScreen";

export const metadata: Metadata = {
  title: "Page introuvable",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <ErrorScreen
      code="404"
      title="Cette page s'est égarée"
      text={
        <p>
          Le lien est peut-être incomplet, ou la page a été déplacée. Pas
          d&apos;inquiétude : votre mariage, lui, est toujours là.
        </p>
      }
      actions={
        <>
          <Link href="/" className={primaryBtn}>
            Retour à l&apos;accueil
          </Link>
          <Link href="/tableau-de-bord" prefetch={false} className={outlineBtn}>
            Mes événements
          </Link>
        </>
      }
    />
  );
}
