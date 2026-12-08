import { NextResponse } from "next/server";
import { allowedGithubId, authConfigured, cookieOptions, makeSession, SESSION_COOKIE, STATE_COOKIE } from "@/lib/studio/auth";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  const saved = request.headers.get("cookie")?.match(/(?:^|;\s*)picon_studio_oauth_state=([^;]+)/)?.[1];
  if (!authConfigured() || !code || !state || !saved || state !== saved) return NextResponse.redirect(new URL("/admin?error=authentication_failed", request.url));
  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify({ client_id: process.env.GITHUB_APP_CLIENT_ID, client_secret: process.env.GITHUB_APP_CLIENT_SECRET, code, redirect_uri: process.env.PICON_STUDIO_CALLBACK_URL }), cache: "no-store" });
    const token = await tokenResponse.json() as { access_token?: string };
    if (!tokenResponse.ok || !token.access_token) throw new Error("oauth_exchange_failed");
    const userResponse = await fetch("https://api.github.com/user", { headers: { Authorization: `Bearer ${token.access_token}`, Accept: "application/vnd.github+json", "User-Agent": "Picon-Content-Studio" }, cache: "no-store" });
    const user = await userResponse.json() as { id?: number; login?: string };
    if (!userResponse.ok || !user.id || !user.login || !allowedGithubId(user.id)) throw new Error("editor_not_allowed");
    const response = NextResponse.redirect(new URL("/admin", request.url));
    response.cookies.set(SESSION_COOKIE, makeSession(user.id, user.login), cookieOptions(request));
    response.cookies.delete(STATE_COOKIE);
    return response;
  } catch {
    const response = NextResponse.redirect(new URL("/admin?error=authentication_failed", request.url));
    response.cookies.delete(STATE_COOKIE);
    return response;
  }
}
