/** Types partagés serveur ↔ scanner (navigateur). */
export type ScanResultCode =
  "ADMITTED" | "ALREADY_FULL" | "NOT_ALLOWED" | "WRONG_EVENT" | "INVALID";

export type ScanOutcome = {
  result: ScanResultCode;
  guest?: {
    id: string;
    name: string;
    seats: number;
    category: string | null;
    /** Nom de la table (plan de table), s'il y en a une. */
    table?: string | null;
  };
  seatsIn?: number;
  /** Places restantes après ce scan. */
  remaining?: number;
  /** ALREADY_FULL : premier passage. */
  firstScan?: { at: string; by: string };
  /** NOT_ALLOWED : cérémonies auxquelles l'invité a droit. */
  allowed?: string[];
  conflict?: boolean;
};

/** Scan tel qu'enregistré sur l'appareil (file de synchronisation). */
export type DeviceScan = {
  clientId: string;
  subEventId: string;
  /** Contenu du QR, ou « manual:<guestId> » pour une recherche par nom. */
  qr: string;
  scannedAt: string;
  deviceId: string;
  /** Décision prise sur l'appareil (hors ligne). */
  localResult?: ScanResultCode;
  localSeatsIn?: number;
};

export type ManifestGuest = {
  id: string;
  code: string;
  name: string;
  category: string | null;
  table: string | null;
  /** Places autorisées (réponse de l'invité si « oui », sinon invitation). */
  seats: number;
  subEventIds: string[];
  admitted: number;
  firstScan: { at: string; by: string } | null;
};

export type Manifest = {
  version: 1;
  subEventId: string;
  subEventName: string;
  event: {
    id: string;
    code: string;
    qrVersion: number;
    key: string;
    title: string;
  };
  subEvents: Record<string, string>;
  guests: ManifestGuest[];
  preparedAt: string;
  expiresAt: string;
};

export const MANIFEST_TTL_MS = 48 * 3600_000;
