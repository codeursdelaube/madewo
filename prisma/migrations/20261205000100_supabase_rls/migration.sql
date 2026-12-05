-- Madéwo — sécurité Supabase : profils liés à auth.users, Row Level Security, buckets privés.
--
-- Principe : l'application lit et écrit via Prisma côté serveur (rôle propriétaire des tables,
-- non soumis à la RLS). La RLS protège tout accès direct par l'API Supabase (PostgREST,
-- Realtime) avec les rôles `anon` et `authenticated` :
--   * un membre ne lit que les événements dont il est membre ;
--   * un agent de scan ne lit que les invités de ses sous-événements ;
--   * `anon` (les invités sans compte) n'a accès à rien : la page /i/<jeton> est servie
--     côté serveur.
-- Aucune politique INSERT/UPDATE/DELETE n'est donnée aux clients : toutes les mutations
-- passent par des Server Actions (Zod + contrôle des rôles).

-- ---------------------------------------------------------------------------
-- 1. Profils : clé étrangère vers auth.users et création automatique
-- ---------------------------------------------------------------------------

ALTER TABLE "public"."profiles"
  ADD CONSTRAINT "profiles_id_fkey"
  FOREIGN KEY ("id") REFERENCES auth.users ("id") ON DELETE CASCADE;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles ("id", "fullName", "phone", "email")
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''),
    CASE WHEN NEW.phone IS NULL OR NEW.phone = '' THEN NULL ELSE '+' || ltrim(NEW.phone, '+') END,
    NEW.email
  )
  ON CONFLICT ("id") DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. Fonctions d'aide (SECURITY DEFINER pour éviter la récursion des politiques)
-- ---------------------------------------------------------------------------

-- L'utilisateur courant est-il membre de l'événement (avec l'un des rôles donnés) ?
CREATE OR REPLACE FUNCTION public.is_event_member(p_event_id uuid, p_roles text[] DEFAULT NULL)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.event_members m
    WHERE m."eventId" = p_event_id
      AND m."profileId" = (SELECT auth.uid())
      AND (p_roles IS NULL OR m."role"::text = ANY (p_roles))
  );
$$;

-- Propriétaire ou coorganisateur.
CREATE OR REPLACE FUNCTION public.is_event_manager(p_event_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.is_event_member(p_event_id, ARRAY['OWNER', 'CO_ORGANIZER']);
$$;

-- L'utilisateur courant peut-il scanner ce sous-événement ?
-- (gestionnaire de l'événement, ou agent de scan à qui le sous-événement est attribué)
CREATE OR REPLACE FUNCTION public.can_scan_sub_event(p_sub_event_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.sub_events s
    JOIN public.event_members m ON m."eventId" = s."eventId"
    WHERE s."id" = p_sub_event_id
      AND m."profileId" = (SELECT auth.uid())
      AND (
        m."role" IN ('OWNER', 'CO_ORGANIZER')
        OR (m."role" = 'SCANNER' AND p_sub_event_id = ANY (m."subEventIds"))
      )
  );
$$;

-- L'utilisateur courant peut-il voir cet invité ?
CREATE OR REPLACE FUNCTION public.can_see_guest(p_guest_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.guests g
    WHERE g."id" = p_guest_id
      AND public.is_event_manager(g."eventId")
  )
  OR EXISTS (
    SELECT 1
    FROM public.guest_access ga
    JOIN public.sub_events s ON s."id" = ga."subEventId"
    JOIN public.event_members m ON m."eventId" = s."eventId"
    WHERE ga."guestId" = p_guest_id
      AND m."profileId" = (SELECT auth.uid())
      AND m."role" = 'SCANNER'
      AND ga."subEventId" = ANY (m."subEventIds")
  );
$$;

REVOKE ALL ON FUNCTION public.is_event_member(uuid, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_event_manager(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_scan_sub_event(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_see_guest(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_event_member(uuid, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_event_manager(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_scan_sub_event(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_see_guest(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- 3. RLS activée sur toutes les tables exposées
-- ---------------------------------------------------------------------------

ALTER TABLE "public"."profiles"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."events"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."sub_events"      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."event_members"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."guests"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."guest_access"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."scans"           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."cards"           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."ai_generations"  ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."pots"            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."contributions"   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."payments"        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."seating_tables"  ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."budget_items"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."checklist_tasks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."vendors"         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."wishes"          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."album_photos"    ENABLE ROW LEVEL SECURITY;
-- Table interne de Prisma : RLS sans politique = inaccessible par l'API.
ALTER TABLE "public"."_prisma_migrations" ENABLE ROW LEVEL SECURITY;

-- Profils : chacun lit son profil et ceux des membres de ses événements (noms des agents).
CREATE POLICY "profiles_select" ON "public"."profiles" FOR SELECT TO authenticated
  USING (
    "id" = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.event_members m
      WHERE m."profileId" = "profiles"."id" AND public.is_event_member(m."eventId")
    )
  );

-- Événements et sous-événements : tous les membres.
CREATE POLICY "events_select" ON "public"."events" FOR SELECT TO authenticated
  USING (public.is_event_member("id"));

CREATE POLICY "sub_events_select" ON "public"."sub_events" FOR SELECT TO authenticated
  USING (public.is_event_member("eventId"));

CREATE POLICY "event_members_select" ON "public"."event_members" FOR SELECT TO authenticated
  USING (public.is_event_member("eventId"));

-- Invités : gestionnaires, ou agents de scan pour leurs sous-événements uniquement.
CREATE POLICY "guests_select" ON "public"."guests" FOR SELECT TO authenticated
  USING (public.can_see_guest("id"));

CREATE POLICY "guest_access_select" ON "public"."guest_access" FOR SELECT TO authenticated
  USING (public.can_scan_sub_event("subEventId"));

-- Scans (compteur d'arrivées en temps réel).
CREATE POLICY "scans_select" ON "public"."scans" FOR SELECT TO authenticated
  USING (public.can_scan_sub_event("subEventId"));

-- Plan de table : gestionnaires (les agents voient le numéro via l'invité, côté serveur).
CREATE POLICY "seating_tables_select" ON "public"."seating_tables" FOR SELECT TO authenticated
  USING (public.is_event_manager("eventId"));

-- Cartes et générations IA : gestionnaires.
CREATE POLICY "cards_select" ON "public"."cards" FOR SELECT TO authenticated
  USING (public.is_event_manager("eventId"));

CREATE POLICY "ai_generations_select" ON "public"."ai_generations" FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.cards c
    WHERE c."id" = "ai_generations"."cardId" AND public.is_event_manager(c."eventId")
  ));

-- Cagnotte : le propriétaire uniquement (argent).
CREATE POLICY "pots_select" ON "public"."pots" FOR SELECT TO authenticated
  USING (public.is_event_member("eventId", ARRAY['OWNER']));

CREATE POLICY "contributions_select" ON "public"."contributions" FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.pots p
    WHERE p."id" = "contributions"."potId" AND public.is_event_member(p."eventId", ARRAY['OWNER'])
  ));

-- Paiements : le propriétaire uniquement.
CREATE POLICY "payments_select" ON "public"."payments" FOR SELECT TO authenticated
  USING (public.is_event_member("eventId", ARRAY['OWNER']));

-- Organisation : gestionnaires.
CREATE POLICY "budget_items_select" ON "public"."budget_items" FOR SELECT TO authenticated
  USING (public.is_event_manager("eventId"));

CREATE POLICY "checklist_tasks_select" ON "public"."checklist_tasks" FOR SELECT TO authenticated
  USING (public.is_event_manager("eventId"));

CREATE POLICY "vendors_select" ON "public"."vendors" FOR SELECT TO authenticated
  USING (public.is_event_manager("eventId"));

-- Mur de vœux et album : tous les membres (projection depuis un compte membre).
CREATE POLICY "wishes_select" ON "public"."wishes" FOR SELECT TO authenticated
  USING (public.is_event_member("eventId"));

CREATE POLICY "album_photos_select" ON "public"."album_photos" FOR SELECT TO authenticated
  USING (public.is_event_member("eventId"));

-- ---------------------------------------------------------------------------
-- 4. Temps réel : compteur d'arrivées, mur de vœux, cagnotte
-- ---------------------------------------------------------------------------

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE "public"."scans", "public"."wishes", "public"."contributions", "public"."guests";
  END IF;
END
$$;

-- ---------------------------------------------------------------------------
-- 5. Stockage : buckets privés (accès par URLs signées générées côté serveur)
-- ---------------------------------------------------------------------------

INSERT INTO storage.buckets ("id", "name", "public", "file_size_limit", "allowed_mime_types")
VALUES
  ('photos-source', 'photos-source', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']),
  ('cartes',        'cartes',        false, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'application/pdf']),
  ('album',         'album',         false, 15728640, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
ON CONFLICT ("id") DO NOTHING;
-- Aucune politique sur storage.objects pour ces buckets : seuls le serveur (clé service_role)
-- lit et écrit, puis remet des URLs signées de courte durée.
