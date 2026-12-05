import { Suspense } from "react";
import { EventTabs } from "@/components/events/EventTabs";
import { MANAGERS, requireEventRole } from "@/lib/auth";
import { db } from "@/lib/db";

export default function EventLayout({
  children,
  params,
}: LayoutProps<"/evenements/[id]">) {
  return (
    <Suspense fallback={<EventShellSkeleton />}>
      <EventShell params={params}>{children}</EventShell>
    </Suspense>
  );
}

async function EventShell({
  params,
  children,
}: {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}) {
  const { id } = await params;
  const access = await requireEventRole(id, [
    "OWNER",
    "CO_ORGANIZER",
    "SCANNER",
  ]);
  const event = await db.event.findUniqueOrThrow({
    where: { id },
    select: { title: true, status: true, plan: true, potEnabled: true },
  });
  const manager = MANAGERS.includes(access.role);
  return (
    <div>
      <header className="mb-4">
        <p className="eyebrow">
          {event.status === "DRAFT"
            ? "Brouillon"
            : event.plan
              ? `Forfait ${event.plan.toLowerCase()}`
              : ""}
        </p>
        <h1 className="font-display text-3xl font-semibold text-primary sm:text-4xl">
          {event.title}
        </h1>
      </header>
      {manager ? (
        <EventTabs
          eventId={id}
          showPot={event.potEnabled || event.plan !== "ESSENTIEL"}
        />
      ) : null}
      <div className="mt-6">{children}</div>
    </div>
  );
}

function EventShellSkeleton() {
  return (
    <div aria-busy="true">
      <div className="skeleton h-3 w-24" />
      <div className="skeleton mt-3 h-9 w-64" />
      <div className="skeleton mt-6 h-10 w-full" />
      <div className="skeleton mt-6 h-48 w-full" />
    </div>
  );
}
