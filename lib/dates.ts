/** Fuseaux proposés (Afrique de l'Ouest et centrale). */
export const TIMEZONES = [
  { value: "Africa/Lome", label: "Togo (GMT)" },
  { value: "Africa/Porto-Novo", label: "Bénin (GMT+1)" },
  { value: "Africa/Abidjan", label: "Côte d'Ivoire (GMT)" },
  { value: "Africa/Dakar", label: "Sénégal (GMT)" },
  { value: "Africa/Ouagadougou", label: "Burkina Faso (GMT)" },
  { value: "Africa/Bamako", label: "Mali (GMT)" },
  { value: "Africa/Niamey", label: "Niger (GMT+1)" },
  { value: "Africa/Accra", label: "Ghana (GMT)" },
  { value: "Africa/Lagos", label: "Nigeria (GMT+1)" },
  { value: "Africa/Douala", label: "Cameroun (GMT+1)" },
  { value: "Africa/Libreville", label: "Gabon (GMT+1)" },
  { value: "Africa/Kinshasa", label: "RDC Kinshasa (GMT+1)" },
  { value: "Europe/Paris", label: "France (heure de Paris)" },
] as const;

function offsetMinutes(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return (asUtc - date.getTime()) / 60000;
}

/** « 2027-02-13T15:30 » saisi dans le fuseau de l'événement → instant UTC. */
export function zonedToUtc(local: string, timeZone: string) {
  const [d, t = "00:00"] = local.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [h, min] = t.split(":").map(Number);
  const guess = new Date(Date.UTC(y, m - 1, day, h, min));
  const offset = offsetMinutes(guess, timeZone);
  const result = new Date(guess.getTime() - offset * 60000);
  // Correction si on a franchi un changement d'heure.
  const offset2 = offsetMinutes(result, timeZone);
  return offset2 === offset
    ? result
    : new Date(guess.getTime() - offset2 * 60000);
}

/** Instant UTC → valeur pour <input type="datetime-local"> dans le fuseau de l'événement. */
export function utcToZonedInput(date: Date, timeZone: string) {
  const shifted = new Date(
    date.getTime() + offsetMinutes(date, timeZone) * 60000,
  );
  return shifted.toISOString().slice(0, 16);
}

export function formatDate(date: Date, timeZone: string, locale = "fr-FR") {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatTime(date: Date, timeZone: string, locale = "fr-FR") {
  return (
    new Intl.DateTimeFormat(locale, {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
    })
      .format(date)
      // « 15 h 30 » en français ; « 15:30 » ailleurs.
      .replace(":", locale.startsWith("fr") ? " h " : ":")
  );
}

export function formatShortDate(
  date: Date,
  timeZone: string,
  locale = "fr-FR",
) {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** Jours restants (calendaires) avant une date. */
export function daysUntil(date: Date, now: Date) {
  return Math.ceil((date.getTime() - now.getTime()) / 86_400_000);
}

/** Valeur « maintenant » pour l'attribut min d'un <input type="datetime-local"> (heure locale de l'appareil). */
export function nowLocalInput() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
