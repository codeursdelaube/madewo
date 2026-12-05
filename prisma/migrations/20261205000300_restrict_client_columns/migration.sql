-- Sécurité : le navigateur (clé publique + session) ne lit plus les colonnes sensibles.
-- Le serveur passe par Prisma (rôle propriétaire) et n'est pas concerné.

-- 1. Aucune écriture directe depuis l'API publique (RLS bloque déjà ; TRUNCATE ignore la RLS).
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- 2. Invités : ni lien personnel (token), ni téléphone, ni notes, ni message, ni régime.
--    Un agent d'accueil ne doit voir que le nom et les places.
REVOKE SELECT ON public.guests FROM anon, authenticated;
GRANT SELECT ("id", "eventId", "shortCode", "name", "category", "seats", "rsvp", "rsvpSeats",
              "respondedAt", "invitedAt", "tableId", "createdAt")
  ON public.guests TO authenticated;

-- 3. Profils : le nom seulement (pas le téléphone ni l'e-mail des autres membres).
REVOKE SELECT ON public.profiles FROM anon, authenticated;
GRANT SELECT ("id", "fullName", "locale", "createdAt") ON public.profiles TO authenticated;

-- 4. Temps réel : seuls les scans (compteur d'arrivées) sont diffusés au navigateur.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'guests'
  ) THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE "public"."guests";
  END IF;
END
$$;
