import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { safeNext } from "@/lib/safe-next";
import { authCookieOptions } from "@/lib/supabase/cookie-options";

/** Retour de Google OAuth et des liens de connexion par e-mail (PKCE). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("suite"));

  if (code) {
    const response = NextResponse.redirect(`${origin}${next}`);
    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      .trim();
    const secure = forwardedProto
      ? forwardedProto === "https"
      : request.nextUrl.protocol === "https:";
    const defaults = authCookieOptions(secure);

    const supabase = createServerClient(
      env.supabaseUrl(),
      env.supabasePublishableKey(),
      {
        cookieOptions: defaults,
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            for (const { name, value, options } of cookiesToSet) {
              response.cookies.set(name, value, {
                ...defaults,
                ...options,
                secure,
              });
            }
          },
        },
      },
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return response;
  }

  return NextResponse.redirect(`${origin}/connexion?erreur=1`);
}
