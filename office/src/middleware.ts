import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = [/^\/visit\.svg$/, /^\/login/, /^\/auth\//, /^\/f\//, /^\/api\/public\//, /^\/verify\//];
const PET_ART = /^\/pet-art\/(?:0[1-9]|[12]\d|30)(?:-still)?\.svg$/;

export async function middleware(request: NextRequest) {
  // Branch deployments must be explicitly bound to an isolated synthetic database.
  if (process.env.VERCEL_ENV === "preview" && process.env.OFFICE_SYNTHETIC_PREVIEW !== "true") {
    return new NextResponse("Office preview is disabled until test data is configured.", {
      status: 503, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    });
  }
  // Public forms use the same static illustrations as authenticated staff.
  if (PET_ART.test(request.nextUrl.pathname)) return NextResponse.next();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // Refreshes the session cookie and verifies the JWT.
  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((re) => re.test(path));

  // Public client forms must never be cached or indexed.
  if (path.startsWith("/f/")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store");
  }
  if (!data?.claims && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = path === "/" ? "" : `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.jpg|robots.txt).*)"],
};
