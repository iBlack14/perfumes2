import { NextResponse, type NextRequest } from "next/server";

const PUBLIC = ["/login", "/forgot", "/restablecer"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("atelier_session")?.value;

  if (PUBLIC.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    if (token && pathname === "/login") {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (!token) {
    const login = new URL("/login", request.url);
    if (pathname !== "/") login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|uploads|_next/static|_next/image|favicon.ico|icon.svg|robots.txt).*)"],
};
