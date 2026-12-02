import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getSupabasePublicConfig } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

export async function proxy(request: NextRequest) {
  const config = getSupabasePublicConfig();
  const adminRequest = isAdminPath(request.nextUrl.pathname);

  if (!config) {
    if (adminRequest) {
      return NextResponse.redirect(loginUrl(request));
    }

    return NextResponse.next();
  }

  let response = continueWithPath(request);
  let pendingCookies: {
    name: string;
    value: string;
    options?: Parameters<NextResponse["cookies"]["set"]>[2];
  }[] = [];

  const supabase = createServerClient<Database>(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        pendingCookies = cookiesToSet;
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = continueWithPath(request);
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const { data, error } = await supabase.auth.getUser();
  const user = error ? null : data.user;

  if (!user && adminRequest) {
    const redirectResponse = NextResponse.redirect(loginUrl(request));
    for (const { name, value, options } of pendingCookies) {
      redirectResponse.cookies.set(name, value, options);
    }
    return redirectResponse;
  }

  return response;
}

function continueWithPath(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-biram-path", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function loginUrl(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/auth/login";
  url.search = "";
  url.searchParams.set("next", request.nextUrl.pathname);
  return url;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/auth/:path*"],
};
