import "server-only";
import { cookies } from "next/headers";
import { readSession, sessionMaxAge, SESSION_COOKIE } from "./session";
export { allowedGithubId, newOAuthState, makeSession, SESSION_COOKIE, STATE_COOKIE } from "./session";

export function authConfigured() {
  return Boolean(process.env.GITHUB_APP_CLIENT_ID && process.env.GITHUB_APP_CLIENT_SECRET && (process.env.PICON_STUDIO_SESSION_SECRET?.length || 0) >= 32 && process.env.PICON_STUDIO_ALLOWED_GITHUB_IDS && process.env.PICON_STUDIO_CALLBACK_URL);
}
export async function currentEditor() {
  if (!authConfigured()) return null;
  return readSession((await cookies()).get(SESSION_COOKIE)?.value);
}
export function cookieOptions(request: Request) {
  return { httpOnly: true, secure: new URL(request.url).protocol === "https:", sameSite: "lax" as const, path: "/", maxAge: sessionMaxAge };
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return origin !== null && origin === new URL(request.url).origin;
}
