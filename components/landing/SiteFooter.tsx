import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { type Dictionary, type Locale, localePath } from "@/lib/i18n";

export function SiteFooter({
  t,
  locale = "fr",
}: {
  t: Dictionary["footer"];
  locale?: Locale;
}) {
  const whatsapp = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP;

  return (
    <footer className="cv-auto border-t border-base-300 bg-base-200">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
        <div>
          <Link
            href={localePath(locale, "/")}
            className="flex items-center gap-2"
            aria-label="Madéwo"
          >
            <Logo className="size-9" />
            <span className="font-script text-4xl text-primary">Madéwo</span>
          </Link>
          <p className="font-display mt-3 text-lg italic text-base-content/80">
            {t.tagline}
          </p>
          {whatsapp ? (
            <a
              href={`https://wa.me/${whatsapp}`}
              className="btn btn-sm mt-5 rounded-full border-success/30 bg-base-100 text-success"
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon />
              {t.contact}
            </a>
          ) : null}
        </div>

        <nav aria-label="Liens utiles" className="flex flex-col gap-3 text-sm">
          <Link
            href={localePath(locale, "/tarifs")}
            className="link-hover py-1"
          >
            {t.pricing}
          </Link>
          <Link href={localePath(locale, "/faq")} className="link-hover py-1">
            {t.faq}
          </Link>
          <Link href="/guides" className="link-hover py-1">
            {t.guides}
          </Link>
        </nav>

        <nav aria-label={t.legal} className="flex flex-col gap-3 text-sm">
          <Link href="/cgu" className="link-hover py-1">
            {t.legal}
          </Link>
          <Link href="/confidentialite" className="link-hover py-1">
            {t.privacy}
          </Link>
        </nav>
      </div>
      <div className="border-t border-base-300">
        <p className="mx-auto max-w-6xl px-5 py-5 text-xs text-base-content/70 md:px-8">
          © Madéwo. {t.rights}
        </p>
      </div>
    </footer>
  );
}

function WhatsAppIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}
