import { Logo } from "@/components/ui/Logo";

export default function InvitationNotFound() {
  return (
    <div className="mx-auto max-w-sm py-16 text-center">
      <Logo className="mx-auto size-12" />
      <h1 className="mt-4 font-display text-3xl font-semibold text-primary">
        Invitation introuvable
      </h1>
      <p className="mt-2 text-sm text-base-content/75">
        Ce lien n&apos;est pas ou plus valide. Demandez aux mariés de vous
        renvoyer votre invitation.
      </p>
    </div>
  );
}
