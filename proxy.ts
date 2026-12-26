import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

import {
  EDITOR_HOME,
  MUST_CHANGE_PASSWORD,
  STAFF_PASSWORD_PATH,
  editorMayOpen,
  isStaffRole,
} from "@/lib/auth/staff";
import { defaultLocale, isLocale, locales } from "@/lib/i18n/config";
import { MEMBER_SESSION } from "@/lib/supabase/session";

const LOCALE_COOKIE = "NEXT_LOCALE";

/**
 * Picks a locale from the visitor's explicit choice first, then their browser
 * preference, then the Bengali default.
 */
function detectLocale(request: NextRequest): string {
  const cookie = request.cookies.get(LOCALE_COOKIE)?.value;
  if (isLocale(cookie)) return cookie;

  const header = request.headers.get("accept-language");
  if (header) {
    // "en-GB,en;q=0.9,bn;q=0.8" -> ranked base languages
    const ranked = header
      .split(",")
      .map((part) => {
        const [tag, q] = part.trim().split(";q=");
        return { tag: tag.split("-")[0].toLowerCase(), q: q ? Number(q) : 1 };
      })
      .sort((a, b) => b.q - a.q);

    const match = ranked.find((entry) =>
      (locales as readonly string[]).includes(entry.tag)
    );
    if (match) return match.tag;
  }

  return defaultLocale;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ---------------------------------------------------------------------
  // 1. Locale routing for the public site.
  //    /admin and /dashboard keep their own un-prefixed URLs.
  // ---------------------------------------------------------------------
  const isAdminPath =
    pathname.startsWith("/admin") || pathname.startsWith("/dashboard");
  // A member's own pages. They need the session refreshed and persisted here
  // like the admin does; the rest of the public site stays cookie-free.
  const accountMatch = pathname.match(/^\/(bn|en)\/account(?:\/|$)/);
  const isVerificationPath =
    pathname === "/verify" || pathname.startsWith("/verify/");

  if (!isAdminPath && !isVerificationPath) {
    const first = pathname.split("/")[1];

    if (!isLocale(first)) {
      const locale = detectLocale(request);
      const url = request.nextUrl.clone();
      url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;

      const redirect = NextResponse.redirect(url);
      // Remember the choice so the next visit skips detection.
      redirect.cookies.set(LOCALE_COOKIE, locale, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
      return redirect;
    }
  }

  // ---------------------------------------------------------------------
  // 2. Auth — unchanged behaviour, now scoped to the admin paths only so the
  //    public site no longer pays for a Supabase round trip on every request.
  // ---------------------------------------------------------------------
  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  if (!isAdminPath && !accountMatch) return response;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      // Staff and members sign in separately; each path reads only its own.
      cookieOptions: pathname.startsWith("/admin") ? undefined : MEMBER_SESSION,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headersToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
          Object.entries(headersToSet).forEach(([name, value]) =>
            response.headers.set(name, value)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Login lives under the locale prefix now.
  const loginUrl = new URL(`/${defaultLocale}/login`, request.url);
  const accountUrl = new URL(`/${defaultLocale}/account`, request.url);

  if (accountMatch) {
    if (!user) {
      return NextResponse.redirect(new URL(`/${accountMatch[1]}/login`, request.url));
    }
    return response;
  }

  // The old member dashboard's address; members now have their account page.
  if (pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(user ? accountUrl : loginUrl);
  }

  if (pathname.startsWith("/admin")) {
    if (!user) return NextResponse.redirect(loginUrl);

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    // Not staff (or no longer): a member's own login isn't read here, so
    // there is no account to send them to.
    if (!profile || !isStaffRole(profile.role)) {
      return NextResponse.redirect(loginUrl);
    }

    // An account a superadmin created still has the password they typed.
    if (user.user_metadata?.[MUST_CHANGE_PASSWORD] === true && pathname !== STAFF_PASSWORD_PATH) {
      return NextResponse.redirect(new URL(STAFF_PASSWORD_PATH, request.url));
    }

    if (profile.role === "editor" && !editorMayOpen(pathname)) {
      return NextResponse.redirect(new URL(EDITOR_HOME, request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    // Everything except Next internals, the API, any path with a file
    // extension (favicon.ico, images, fonts, robots.txt …), and Vercel BotID's
    // proxied paths, which must reach its rewrites without a locale redirect.
    "/((?!_next/static|_next/image|api/|149e9513-01fa-4fb0-aad4-566afd725d1b/|.*\\..*).*)",
  ],
};
