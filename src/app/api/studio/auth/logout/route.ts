import { NextResponse } from "next/server";
import { sameOrigin, SESSION_COOKIE } from "@/lib/studio/auth";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "origin_invalid" }, { status: 403 });
  const response = NextResponse.redirect(new URL("/admin", request.url));
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
