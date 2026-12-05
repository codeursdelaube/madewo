import { authorizeScan, json } from "@/lib/scan/api";
import { arrivals, expectedSeats } from "@/lib/scan/server";

export async function GET(request: Request) {
  const sub = new URL(request.url).searchParams.get("sub") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(sub)) return json({ error: "bad_request" }, 400);
  const auth = await authorizeScan(sub);
  if (auth.error) return auth.error;
  const [a, e] = await Promise.all([arrivals(sub), expectedSeats(sub)]);
  return json({ arrivals: a, expected: e });
}
