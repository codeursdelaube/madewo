import Link from "next/link";
import type { Dictionary } from "@/lib/i18n";
import { Logo } from "@/components/ui/Logo";

export function SiteHeader({ t }: { t: Dictionary["nav"] }) {
  const links = [
    { href: "/#fonctionnalites", label: t.features },
    { href: "/tarifs", label: t.pricing },
    { href: "/faq", label: t.faq },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-base-300/60 bg-base-100/90 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
        <Link
          href="/"
          className="flex items-center gap-2"
          aria-label="Madéwo, accueil"
        >
          <Logo className="size-8" />
          <span className="font-script text-3xl text-primary">Madéwo</span>
        </Link>

        <nav
          aria-label="Navigation principale"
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
            </ul>
          </details>
        </div>
      </div>
    </header>
  );
}
