/**
 * Textes vus par les invités (page d'invitation, message WhatsApp, calendrier).
 * La langue est choisie par l'organisateur pour chaque mariage (Event.locale).
 */

export const GUEST_LOCALES = [
  { value: "fr", label: "Français" },
  { value: "en", label: "English" },
] as const;

export type GuestLocale = (typeof GUEST_LOCALES)[number]["value"];

export function asGuestLocale(value: string | null | undefined): GuestLocale {
  return value === "en" ? "en" : "fr";
}

/** Locale Intl pour les dates (anglais britannique : « Saturday 6 March 2027 »). */
export function intlLocale(locale: GuestLocale) {
  return locale === "en" ? "en-GB" : "fr-FR";
}

const fr = {
  dear: (name: string) => `Cher·e ${name},`,
  invited: "vous êtes invité·e",
  madeWith: "Invitation créée avec Madéwo",
  openEnvelope: "Ouvrir l'invitation",
  tapToOpen: "Toucher pour ouvrir",
  defaultHeading: "Ont la joie de vous convier à leur mariage",
  defaultInvite: (first: string) => `${first}, votre présence nous honorerait`,
  programme: "Votre programme",
  dressCode: (code: string) => `Tenue : ${code}`,
  directions: "Itinéraire",
  addToCalendar: "Ajouter au calendrier",
  rsvpTitle: "Serez-vous des nôtres ?",
  replyBefore: (date: string) => `Réponse souhaitée avant le ${date}`,
  passEyebrow: "Votre pass d'entrée",
  table: (name: string) => `Votre table : ${name}`,
  people: (n: number) => `${n} personne${n > 1 ? "s" : ""}`,
  qrAria: "QR code personnel à présenter à l'entrée",
  qrHint: "Présentez ce code à l'accueil. Il fonctionne même sans connexion.",
  saveQr: "Enregistrer le QR",
  addAllToCalendar: "Tout ajouter au calendrier",
  metaTitle: (one: string, two: string) => `${one} & ${two} vous invitent`,
  metaDescription: (when: string) =>
    when
      ? `${when} — ouvrez votre invitation personnelle.`
      : "Ouvrez votre invitation personnelle.",
  rsvp: {
    confirmed: "Vous avez confirmé votre présence 🎉",
    declined: "Vous avez indiqué ne pas pouvoir venir",
    change: "Modifier ma réponse",
    closed: "Les réponses sont closes. Contactez directement les mariés.",
    group: "Votre réponse",
    yes: "Je serai là",
    no: "Je ne pourrai pas",
    seats: (max: number) => `Nombre de personnes (jusqu'à ${max})`,
    message: "Un mot pour les mariés (facultatif)",
    send: "Envoyer ma réponse",
  },
  errors: {
    invalidLink: "Ce lien d'invitation n'est plus valide.",
    deadline:
      "La date limite de réponse est passée. Contactez les mariés directement.",
    invalidAnswer: "Réponse invalide.",
  },
  whatsapp: {
    hello: (first: string) => `Bonjour ${first} 🌹`,
    invite: (one: string, two: string, date?: string) =>
      `${one} & ${two} ont la joie de vous inviter à leur mariage${date ? ` le ${date}` : ""}.`,
    link: "Votre invitation personnelle (avec votre QR code d'entrée) :",
    deadline: (date: string) =>
      `Merci de confirmer votre présence avant le ${date}.`,
    confirm: "Merci de confirmer votre présence en un clic.",
  },
  calendar: {
    summary: (name: string, one: string, two: string) =>
      `${name} — ${one} & ${two}`,
    description: (url: string) => `Votre invitation : ${url}`,
  },
};

export type GuestDictionary = typeof fr;

const en: GuestDictionary = {
  dear: (name: string) => `Dear ${name},`,
  invited: "you are invited",
  madeWith: "Invitation made with Madéwo",
  openEnvelope: "Open the invitation",
  tapToOpen: "Tap to open",
  defaultHeading: "Joyfully invite you to celebrate their wedding",
  defaultInvite: (first: string) =>
    `${first}, we would be honoured by your presence`,
  programme: "Your schedule",
  dressCode: (code: string) => `Dress code: ${code}`,
  directions: "Directions",
  addToCalendar: "Add to calendar",
  rsvpTitle: "Will you join us?",
  replyBefore: (date: string) => `Please reply before ${date}`,
  passEyebrow: "Your entry pass",
  table: (name: string) => `Your table: ${name}`,
  people: (n: number) => `${n} ${n > 1 ? "people" : "person"}`,
  qrAria: "Personal QR code to show at the entrance",
  qrHint: "Show this code at the entrance. It works even offline.",
  saveQr: "Save the QR code",
  addAllToCalendar: "Add all to calendar",
  metaTitle: (one: string, two: string) => `${one} & ${two} invite you`,
  metaDescription: (when: string) =>
    when
      ? `${when} — open your personal invitation.`
      : "Open your personal invitation.",
  rsvp: {
    confirmed: "You have confirmed your attendance 🎉",
    declined: "You said you can't make it",
    change: "Change my answer",
    closed: "Replies are closed. Please contact the couple directly.",
    group: "Your answer",
    yes: "I'll be there",
    no: "I can't make it",
    seats: (max: number) => `Number of people (up to ${max})`,
    message: "A note for the couple (optional)",
    send: "Send my answer",
  },
  errors: {
    invalidLink: "This invitation link is no longer valid.",
    deadline:
      "The reply deadline has passed. Please contact the couple directly.",
    invalidAnswer: "Invalid answer.",
  },
  whatsapp: {
    hello: (first: string) => `Hello ${first} 🌹`,
    invite: (one: string, two: string, date?: string) =>
      `${one} & ${two} joyfully invite you to their wedding${date ? ` on ${date}` : ""}.`,
    link: "Your personal invitation (with your entry QR code):",
    deadline: (date: string) =>
      `Please confirm your attendance before ${date}.`,
    confirm: "Please confirm your attendance in one tap.",
  },
  calendar: {
    summary: (name: string, one: string, two: string) =>
      `${name} — ${one} & ${two}`,
    description: (url: string) => `Your invitation: ${url}`,
  },
};

export function guestDictionary(locale: string | null | undefined) {
  return asGuestLocale(locale) === "en" ? en : fr;
}
