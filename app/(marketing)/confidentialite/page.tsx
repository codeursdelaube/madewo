import type { Metadata } from "next";
import { LegalPage } from "@/components/landing/LegalPage";

export const metadata: Metadata = {
  alternates: { canonical: "/confidentialite" },
  title: "Confidentialité",
  description:
    "Comment Madéwo protège vos données, vos photos et celles de vos invités.",
};

export default function ConfidentialitePage() {
  return (
    <LegalPage title="Politique de confidentialité" updated="5 décembre 2026">
      <p>
        Madéwo aide les couples à organiser leur mariage. Cette page explique
        quelles données nous collectons, pourquoi, et comment vous gardez la
        main dessus.
      </p>

      <h2>Données collectées</h2>
      <ul>
        <li>
          Organisateurs : nom, numéro de téléphone, adresse e-mail (si connexion
          Google ou e-mail).
        </li>
        <li>
          Invités : nom, numéro WhatsApp, catégorie, nombre de places, réponse
          RSVP, régime alimentaire.
        </li>
        <li>
          Photos envoyées pour créer la carte d&apos;invitation et photos
          déposées dans l&apos;album.
        </li>
        <li>Journal des entrées le jour J (heure du scan, agent, appareil).</li>
        <li>
          Paiements : référence de transaction et statut. Nous ne voyons jamais
          votre code mobile money.
        </li>
      </ul>

      <h2>Photos et intelligence artificielle</h2>
      <p>
        Avant tout envoi, l&apos;organisateur confirme que les personnes
        photographiées sont d&apos;accord. Les photos sont stockées dans un
        espace privé, jamais publiques, et accessibles uniquement par des liens
        temporaires. Elles sont transmises à Google (modèle Gemini) uniquement
        pour générer le portrait de la carte. Les photos d&apos;origine sont
        supprimées 30 jours après l&apos;événement. Les images générées portent
        un filigrane invisible SynthID ajouté par Google.
      </p>

      <h2>QR codes</h2>
      <p>
        Le QR code d&apos;un invité ne contient aucune donnée personnelle :
        seulement un identifiant signé. La carte partagée sur WhatsApp est la
        même pour tous et ne permet pas d&apos;entrer.
      </p>

      <h2>Vos droits</h2>
      <p>
        Vous pouvez à tout moment exporter vos données ou supprimer votre compte
        et vos événements. Un invité peut demander la suppression de ses
        informations à l&apos;organisateur ou directement à Madéwo.
      </p>

      <h2>Conservation</h2>
      <p>
        Les événements sont archivés 90 jours après la fête. Les données
        d&apos;un compte supprimé sont effacées, sauf les informations de
        paiement que la loi nous oblige à conserver.
      </p>

      <h2>Cadre légal</h2>
      <p>
        Madéwo applique les lois sur la protection des données personnelles des
        pays où le service est proposé (notamment au Togo, en Côte d&apos;Ivoire
        et au Sénégal).
      </p>
    </LegalPage>
  );
}
