import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { type Dictionary, type Locale, localePath } from "@/lib/i18n";
import { LanguageSwitch } from "./LanguageSwitch";

export function SiteHeader({
  t,
  locale = "fr",
}: {
  t: Dictionary["nav"];
  locale?: Locale;
}) {
  const links = [
    { href: localePath(locale, "/#fonctionnalites"), label: t.features },
    { href: localePath(locale, "/tarifs"), label: t.pricing },
    { href: localePath(locale, "/faq"), label: t.faq },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-base-300/60 bg-base-100/90 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
        <Link
          href={localePath(locale, "/")}
          className="flex items-center gap-2"
          aria-label={t.home}
        >
          <Logo className="size-8" />
          <span className="font-script text-3xl text-primary">Madéwo</span>
        </Link>

        <nav
          aria-label={t.mainNav}
          className="hidden items-center gap-7 text-sm font-medium md:flex"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-base-content/80 transition-colors hover:text-secondary"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/connexion"
            prefetch={false}
            className="text-base-content/80 transition-colors hover:text-secondary"
          >
            {t.login}
          </Link>
          <LanguageSwitch
            locale={locale}
            label={t.switchLabel}
            aria={t.switchAria}
            className="rounded-full border border-base-300 px-3 py-1 text-xs font-semibold text-base-content/80 transition-colors hover:border-secondary hover:text-secondary"
          />
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/evenements/nouveau"
            prefetch={false}
            className="btn btn-secondary btn-sm rounded-full px-4"
          >
            {t.cta}
          </Link>
          {/* Menu mobile sans JavaScript */}
          <details className="dropdown dropdown-end md:hidden">
            <summary
              className="btn btn-ghost btn-sm btn-square"
              aria-label={t.menu}
            >
              <svg
                viewBox="0 0 24 24"
                className="size-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </summary>
            <ul className="menu dropdown-content z-10 mt-3 w-56 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
              <li>
                <Link href="/connexion" prefetch={false}>
                  {t.login}
                </Link>
              </li>
              <li>
                <LanguageSwitch
                  locale={locale}
                  label={t.switchLabel}
                  aria={t.switchAria}
                />
              </li>
            </ul>
          </details>
        </div>
      </div>
    </header>
  );
}
