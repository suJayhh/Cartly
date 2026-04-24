import { NextResponse } from "next/server";
import type { NextRequest } from "next/request";
import { decrypt } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const session = request.cookies.get("session")?.value;

  // Protect all /api routes except health and auth
  if (request.nextUrl.pathname.startsWith("/api") && 
      !request.nextUrl.pathname.startsWith("/api/health") &&
      !request.nextUrl.pathname.startsWith("/api/auth")) {
    
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    try {
      await decrypt(session);
    } catch (error) {
      return NextResponse.json({ error: "Invalid or expired session" }, { status: 401 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
