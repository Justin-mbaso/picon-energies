import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "picon_studio_session";
export const STATE_COOKIE = "picon_studio_oauth_state";
export const sessionMaxAge = 8 * 60 * 60;
function key() {
  const secret = process.env.PICON_STUDIO_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("studio_auth_not_configured");
  return secret;
}
function sign(text: string) { return createHmac("sha256", key()).update(text).digest("base64url"); }
function equal(a: string, b: string) {
  const left = Buffer.from(a); const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
export function allowedGithubId(id: number) {
  return (process.env.PICON_STUDIO_ALLOWED_GITHUB_IDS || "").split(",").map((v) => v.trim()).includes(String(id));
}
export function newOAuthState() { return randomBytes(32).toString("base64url"); }
export function makeSession(id: number, login: string, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ id, login, exp: now + sessionMaxAge * 1000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}
export function readSession(raw?: string, now = Date.now()) {
  if (!raw) return null;
  const [payload, signature, extra] = raw.split(".");
  if (!payload || !signature || extra || !equal(signature, sign(payload))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString()) as { id: number; login: string; exp: number };
    return Number.isInteger(parsed.id) && typeof parsed.login === "string" && parsed.exp > now && allowedGithubId(parsed.id) ? parsed : null;
  } catch { return null; }
}
