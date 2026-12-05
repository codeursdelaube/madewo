import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Scanner } from "@/components/scanner/Scanner";
import { isUuid, requireUser } from "@/lib/auth";
import { scanAccess } from "@/lib/scan/server";

export const metadata: Metadata = { title: "Scanner" };

export default function ScannerPage({
  params,
}: PageProps<"/scanner/[subEventId]">) {
  return (
    <Suspense
      fallback={
        <div className="skeleton mx-auto aspect-square w-full max-w-md rounded-3xl" />
      }
    >
      <ScannerLoader params={params} />
    </Suspense>
  );
}

async function ScannerLoader({
  params,
}: {
  params: Promise<{ subEventId: string }>;
}) {
  const { subEventId } = await params;
  const user = await requireUser(`/scanner/${subEventId}`);
  if (!isUuid(subEventId)) notFound();
  const sub = await scanAccess(user.id, subEventId);
  if (!sub) notFound();
  if (sub.event.status !== "ACTIVE")
    return (
      <p className="mx-auto max-w-md rounded-box bg-base-100 p-6 text-center">
        Cet événement n&apos;est pas actif.
      </p>
    );
  return (
    <Scanner
      subEventId={sub.id}
      subEventName={sub.name}
      eventTitle={sub.event.title}
    />
  );
}
