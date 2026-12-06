"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

const TABS = [
  { seg: null, href: "", label: "Aperçu" },
  { seg: "invites", href: "/invites", label: "Invités" },
  { seg: "carte", href: "/carte", label: "Carte" },
  { seg: "tables", href: "/tables", label: "Tables" },
  { seg: "organisation", href: "/organisation", label: "Organisation" },
  { seg: "jour-j", href: "/jour-j", label: "Jour J" },
  { seg: "souvenirs", href: "/souvenirs", label: "Souvenirs" },
  { seg: "cagnotte", href: "/cagnotte", label: "Cagnotte" },
] as const;

export function EventTabs({
  eventId,
  showPot,
}: {
  eventId: string;
  showPot: boolean;
}) {
  const segment = useSelectedLayoutSegment();
  return (
    <nav
      aria-label="Sections de l'événement"
      className="-mx-4 overflow-x-auto px-4"
    >
      <div
        role="tablist"
        className="tabs tabs-border flex-nowrap whitespace-nowrap"
      >
        {TABS.filter((t) => showPot || t.seg !== "cagnotte").map((t) => {
          const active =
            segment === t.seg || (t.seg === null && segment === "paiement");
          return (
            <Link
              key={t.label}
              role="tab"
              href={`/evenements/${eventId}${t.href}`}
              className={`tab ${active ? "tab-active font-semibold" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
