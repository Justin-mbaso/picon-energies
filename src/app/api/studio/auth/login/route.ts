import { NextResponse } from "next/server";
import { authConfigured, cookieOptions, newOAuthState, STATE_COOKIE } from "@/lib/studio/auth";
export const runtime = "nodejs";
export async function GET(request: Request) {
  if (!authConfigured()) return NextResponse.json({ error: "studio_auth_not_configured" }, { status: 503 });
  const state = newOAuthState();
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", process.env.GITHUB_APP_CLIENT_ID!);
  url.searchParams.set("redirect_uri", process.env.PICON_STUDIO_CALLBACK_URL!);
  url.searchParams.set("state", state);
  const response = NextResponse.redirect(url);
  response.cookies.set(STATE_COOKIE, state, { ...cookieOptions(request), maxAge: 600 });
  return response;
}
