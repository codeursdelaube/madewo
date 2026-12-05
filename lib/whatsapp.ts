/** Lien wa.me avec message prérempli (envoi manuel, gratuit, sans API). */
export function waLink(phoneE164: string | null | undefined, text: string) {
  const digits = (phoneE164 ?? "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function invitationMessage(opts: {
  guestName: string;
  one: string;
  two: string;
  link: string;
  date?: string;
  deadline?: string;
}) {
  const first = opts.guestName.split(/\s+/)[0];
  return [
    `Bonjour ${first} 🌹`,
    ``,
    `${opts.one} & ${opts.two} ont la joie de vous inviter à leur mariage${opts.date ? ` le ${opts.date}` : ""}.`,
    ``,
    `Votre invitation personnelle (avec votre QR code d'entrée) :`,
    opts.link,
    ``,
    opts.deadline
      ? `Merci de confirmer votre présence avant le ${opts.deadline}.`
      : `Merci de confirmer votre présence en un clic.`,
  ].join("\n");
}
