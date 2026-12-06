import { ErrorScreen } from "@/components/errors/ErrorScreen";

export default function InvitationNotFound() {
  return (
    <ErrorScreen
      fullScreen={false}
      title="Invitation introuvable · Invitation not found"
      text={
        <>
          <p>
            Ce lien n&apos;est pas ou plus valide. Demandez aux mariés de vous
            renvoyer votre invitation.
          </p>
          <p className="mt-2" lang="en">
            This link is invalid or no longer active. Please ask the couple to
            send your invitation again.
          </p>
        </>
      }
      actions={null}
    />
  );
}
