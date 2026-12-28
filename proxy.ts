import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LOCAL_SESSION_COOKIE, supabaseConfig } from "@/lib/auth/config";

/**
 * Runs before matching requests (Next.js 16 "proxy", formerly middleware).
 * 1. With Supabase: refreshes the session cookies, which Server Components cannot write.
 * 2. Sends visitors with no session cookie away from protected pages to /login?next=...
 *    This is a quick, optimistic check: the pages themselves verify the session (requireUser).
 */
const PROTECTED = ["/dashboard", "/checkout", "/admin"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  let hasSession = request.cookies.has(LOCAL_SESSION_COOKIE);

  const config = supabaseConfig();
  if (config) {
    const supabase = createServerClient(config.url, config.key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
        },
      },
    });
    const { data } = await supabase.auth.getClaims();
    hasSession = Boolean(data?.claims.sub);
  }

  const path = request.nextUrl.pathname;
  if (!hasSession && PROTECTED.some((p) => path === p || path.startsWith(`${p}/`))) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", path + request.nextUrl.search);
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  // Pages only: skip Next.js files, images, the medal art and other static files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|medals/|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml)$).*)"],
};
