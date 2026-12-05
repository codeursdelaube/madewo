-- Moindre privilège pour le navigateur (rôles anon / authenticated de Supabase).
-- Les tables créées par Prisma n'ont reçu aucun droit pour ces rôles : tout passe par le serveur.
-- La migration précédente avait accordé des colonnes « sûres » d'invités et de profils : inutile,
-- le navigateur ne lit pas ces tables. On les retire.
REVOKE ALL ON public.guests FROM anon, authenticated;
REVOKE ALL ON public.profiles FROM anon, authenticated;
REVOKE SELECT ("id", "eventId", "shortCode", "name", "category", "seats", "rsvp", "rsvpSeats",
               "respondedAt", "invitedAt", "tableId", "createdAt")
  ON public.guests FROM authenticated;
REVOKE SELECT ("id", "fullName", "locale", "createdAt") ON public.profiles FROM authenticated;

-- Seule lecture utile côté navigateur : les scans, pour le compteur d'arrivées en temps réel
-- (Supabase Realtime). La politique RLS « scans_select » limite aux sous-événements que
-- l'utilisateur a le droit de scanner.
GRANT SELECT ON public.scans TO authenticated;
