import { env } from "@/lib/env";

export function guestLink(token: string) {
  return `${env.appUrl().replace(/\/$/, "")}/i/${token}`;
}
