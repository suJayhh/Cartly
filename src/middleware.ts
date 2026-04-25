import { NextResponse, type NextRequest } from "next/server";
import { decrypt } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const session = request.cookies.get("session")?.value;

  // Protect all /api routes except health, auth, and scan
  if (request.nextUrl.pathname.startsWith("/api") && 
      !request.nextUrl.pathname.startsWith("/api/health") &&
      !request.nextUrl.pathname.startsWith("/api/auth") &&
      !request.nextUrl.pathname.startsWith("/api/scan")) {
    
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
