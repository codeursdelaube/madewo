import type { Metadata } from "next";
import { LegalPage } from "@/components/landing/LegalPage";

export const metadata: Metadata = {
  alternates: { canonical: "/cgu" },
  title: "Conditions générales",
  description: "Conditions générales d'utilisation et de vente de Madéwo.",
};

export default function CguPage() {
  return (
    <LegalPage
      title="Conditions générales d'utilisation et de vente"
      updated="5 décembre 2026"
    >
      <h2>Le service</h2>
      <p>
        Madéwo est une application web qui permet d&apos;organiser un mariage :
        invitations virtuelles, envoi sur WhatsApp, QR code par invité, contrôle
        d&apos;entrée, cagnotte optionnelle et outils d&apos;organisation.
      </p>

      <h2>Prix et paiement</h2>
      <p>
        Chaque événement fait l&apos;objet d&apos;un paiement unique selon le
        forfait choisi. Le forfait est activé uniquement après confirmation du
        paiement par notre partenaire. Une facture est envoyée après chaque
        paiement. Une mise à niveau en cours de route coûte la différence entre
        les deux forfaits.
      </p>

      <h2>Remboursement</h2>
      {/* À VALIDER : politique de remboursement définitive. */}
      <p>
        Tant qu&apos;aucune invitation n&apos;a été envoyée, vous pouvez
        demander un remboursement en nous écrivant sur WhatsApp. Chaque demande
        est étudiée.
      </p>

      <h2>Cagnotte</h2>
      <p>
        La cagnotte est optionnelle. Les contributions sont collectées et
        reversées par notre partenaire de paiement : l&apos;argent ne transite
        pas par Madéwo. Une commission, affichée avant chaque paiement, est
        prélevée sur chaque contribution. Le bénéficiaire peut devoir justifier
        de son identité auprès du partenaire.
      </p>

      <h2>Images générées par IA</h2>
      <p>
        Les portraits sont générés par le modèle Gemini de Google à partir de
        vos photos, avec votre consentement et celui des personnes
        photographiées. Ils portent un filigrane invisible SynthID. Tous les
        textes de la carte (noms, dates, lieux) sont ajoutés par Madéwo, pas par
        l&apos;IA.
      </p>

      <h2>Responsabilités</h2>
      <p>
        L&apos;organisateur est responsable des informations saisies et des
        messages envoyés à ses invités. Madéwo fait son possible pour assurer la
        disponibilité du service, y compris hors ligne pour le scanner.
      </p>
    </LegalPage>
  );
}
