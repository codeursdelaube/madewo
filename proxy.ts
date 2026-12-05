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
    return new NextResponse(MAINTENANCE_HTML, {
      status: 503,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "retry-after": "120",
        "cache-control": "no-store",
      },
    });
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet)
          request.cookies.set(name, value);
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
    login.searchParams.set(
      "suite",
      request.nextUrl.pathname + request.nextUrl.search,
    );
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

/** Page autonome (aucune ressource externe) : elle doit s'afficher même si tout le reste manque. */
const MAINTENANCE_HTML = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#7A0F2B"><title>Maintenance · Madéwo</title><style>body{margin:0;min-height:100svh;display:flex;align-items:center;justify-content:center;background:#FBEFEF;color:#2B1A1D;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:24px;box-sizing:border-box;text-align:center}.c{max-width:420px}.s{font-family:"Brush Script MT",cursive;font-size:56px;color:#7A0F2B;margin:0}h1{font-family:Georgia,serif;font-weight:600;color:#7A0F2B;font-size:28px;margin:24px 0 0}.r{color:#C9A45C;margin:12px 0}p{line-height:1.6;color:#2B1A1Dcc}a{display:inline-block;margin-top:24px;padding:12px 28px;border-radius:999px;background:#C8102E;color:#fff;text-decoration:none;font-weight:600}</style></head><body><div class="c"><p class="s">Madéwo</p><h1>Petite pause, on revient vite</h1><div class="r">◆</div><p>L'espace organisateur est en maintenance pour quelques minutes. Vos invitations et vos invités ne sont pas touchés.</p><a href="">Réessayer</a></div></body></html>`;

export const config = {
  matcher: [
    "/connexion",
    "/tableau-de-bord/:path*",
    "/evenements/:path*",
    "/scanner/:path*",
  ],
};
