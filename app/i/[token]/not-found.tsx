import { ErrorScreen } from "@/components/errors/ErrorScreen";

export default function InvitationNotFound() {
  return (
    <ErrorScreen
      fullScreen={false}
      title="Invitation introuvable"
      text={
        <p>
          Ce lien n&apos;est pas ou plus valide. Demandez aux mariés de vous
          renvoyer votre invitation.
        </p>
      }
      actions={null}
    />
  );
}
