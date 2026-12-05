import type { Metadata } from "next";
import { CreateEventWizard } from "@/components/events/CreateEventWizard";

export const metadata: Metadata = { title: "Nouveau mariage" };

export default function NouvelEvenementPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-3xl font-semibold text-primary">
        Créer mon mariage
      </h1>
      <p className="mt-1 mb-6 text-sm text-base-content/75">
        Gratuit jusqu&apos;à l&apos;envoi des invitations. Trois étapes, deux
        minutes.
      </p>
      <CreateEventWizard />
    </div>
  );
}
