import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/events/AutoRefresh";
import { Logo } from "@/components/ui/Logo";
import { MANAGERS, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { planAllows } from "@/lib/plan-features";

export const metadata: Metadata = {
  title: "Mur de vœux",
  robots: { index: false, follow: false },
};

/** Mur de vœux à projeter pendant la réception (organisateurs connectés). */
export default function WallPage({ params }: PageProps<"/e/[slug]/mur">) {
  return (
    <main className="min-h-svh bg-[radial-gradient(120%_80%_at_50%_0%,#8E1434_0%,#5E0A20_70%)] px-6 py-10 text-[#FFFBF7] md:px-12">
      <Suspense
        fallback={<p className="text-center opacity-70">Chargement…</p>}
      >
        <Wall params={params} />
      </Suspense>
    </main>
  );
}

async function Wall({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser(`/e/${slug}/mur`);
  const event = await db.event.findUnique({
    where: { slug },
    select: {
      id: true,
      plan: true,
      partnerOneName: true,
      partnerTwoName: true,
      members: { where: { profileId: user.id }, select: { role: true } },
    },
  });
  // Même réponse si l'événement n'existe pas ou si l'on n'en est pas organisateur.
  if (
    !event ||
    !event.members.some((m) => MANAGERS.includes(m.role)) ||
    !planAllows(event.plan, "souvenirs")
  )
    notFound();

  const wishes = await db.wish.findMany({
    where: { eventId: event.id, approved: true },
    orderBy: { createdAt: "desc" },
    take: 24,
    include: { guest: { select: { name: true } } },
  });

  return (
    <div className="mx-auto max-w-7xl">
      {/* Le mur se met à jour seul pendant la fête (24 h maximum). */}
      <AutoRefresh everyMs={5000} max={17_280} />
      <header className="text-center">
        <Logo className="mx-auto size-14" />
        <p className="mt-4 font-script text-6xl text-[#F1DEB0] md:text-8xl">
          {event.partnerOneName} &amp; {event.partnerTwoName}
        </p>
        <p className="mt-2 text-sm tracking-[0.3em] text-[#F1DEB0]/80 uppercase">
          Le mur de vœux
        </p>
      </header>
      {wishes.length ? (
        <ul className="mt-10 columns-1 gap-5 md:columns-2 xl:columns-3">
          {wishes.map((w, i) => (
            <li
              key={w.id}
              className={`mb-5 break-inside-avoid rounded-2xl border border-[#C9A45C]/40 bg-white/10 p-6 shadow-lg ${i === 0 ? "ring-2 ring-[#C9A45C]" : ""}`}
            >
              <p className="font-display text-2xl leading-snug md:text-3xl">
                « {w.text} »
              </p>
              <p className="mt-3 text-sm text-[#F1DEB0]">
                — {w.guest?.name ?? "Un invité"}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-16 text-center font-display text-3xl opacity-80">
          Les premiers vœux arrivent…
        </p>
      )}
    </div>
  );
}
