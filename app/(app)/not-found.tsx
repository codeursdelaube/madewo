import Link from "next/link";
import { ErrorScreen, primaryBtn } from "@/components/errors/ErrorScreen";

/** Événement inexistant ou auquel l'utilisateur n'a pas accès (on ne dit pas lequel). */
export default function AppNotFound() {
  return (
    <ErrorScreen
      code="404"
      fullScreen={false}
      title="Introuvable"
      text={
        <p>
          Cette page n&apos;existe pas, ou vous n&apos;y avez pas accès avec ce
          compte. Si les mariés vous ont invité comme co-organisateur, ouvrez le
          lien qu&apos;ils vous ont envoyé.
        </p>
      }
      actions={
        <Link href="/tableau-de-bord" className={primaryBtn}>
          Mes événements
        </Link>
      }
    />
  );
}
