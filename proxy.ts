import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Rafraîchit la session Supabase et protège l'espace organisateur.
 * Ne s'exécute que sur les routes connectées (la landing et les pages invité restent
 * statiques et rapides).
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  let response = NextResponse.next({ request });

  // Supabase non configuré : on bloque plutôt que d'ouvrir l'espace organisateur.
  if (!url || !key) {
    console.error(
      "[auth] NEXT_PUBLIC_SUPABASE_URL ou NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY manquante : espace organisateur indisponible.",
    );
    return new NextResponse(
      "Madéwo est en maintenance, réessayez dans quelques minutes.",
      { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Ne rien mettre entre la création du client et getUser() : risque de déconnexions aléatoires.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthPage = request.nextUrl.pathname.startsWith("/connexion");

  if (!user && !isAuthPage) {
    const login = request.nextUrl.clone();
    login.pathname = "/connexion";
    login.searchParams.set("suite", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(login);
  }

  if (user && isAuthPage) {
    const dashboard = request.nextUrl.clone();
    dashboard.pathname = "/tableau-de-bord";
    dashboard.search = "";
    return NextResponse.redirect(dashboard);
  }

  return response;
}

export const config = {
  matcher: [
    "/connexion",
    "/tableau-de-bord/:path*",
    "/evenements/:path*",
    "/scanner/:path*",
  ],
};
