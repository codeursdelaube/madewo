import { guestDictionary } from "@/lib/i18n/guest";

/** Lien wa.me avec message prérempli (envoi manuel, gratuit, sans API). */
export function waLink(phoneE164: string | null | undefined, text: string) {
  const digits = (phoneE164 ?? "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Message d'invitation, dans la langue choisie pour le mariage. */
export function invitationMessage(opts: {
  guestName: string;
  one: string;
  two: string;
  link: string;
  date?: string;
  deadline?: string;
  locale?: string;
}) {
  const w = guestDictionary(opts.locale).whatsapp;
  const first = opts.guestName.split(/\s+/)[0];
  return [
    w.hello(first),
    ``,
    w.invite(opts.one, opts.two, opts.date),
    ``,
    w.link,
    opts.link,
    ``,
    opts.deadline ? w.deadline(opts.deadline) : w.confirm,
  ].join("\n");
}
