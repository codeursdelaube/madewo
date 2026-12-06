import Link from "next/link";

/** Fonction réservée à un forfait supérieur : explication et lien vers la mise à niveau. */
export function UpgradeCard({
  eventId,
  title,
  text,
  plan,
}: {
  eventId: string;
  title: string;
  text: string;
  plan: string;
}) {
  return (
    <div className="rounded-box border border-accent bg-base-100 p-6 text-center">
      <p className="eyebrow">Forfait {plan}</p>
      <h2 className="font-display mt-2 text-2xl font-semibold text-primary">
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-base-content/80">
        {text}
      </p>
      <Link
        href={`/evenements/${eventId}/paiement`}
        className="btn btn-secondary mt-5 rounded-full"
      >
        Passer au forfait {plan}
      </Link>
      <p className="mt-2 text-xs text-base-content/60">
        Vous ne payez que la différence avec votre forfait actuel.
      </p>
    </div>
  );
}
