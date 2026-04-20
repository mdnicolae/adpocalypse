import type { Context } from "hono";

const COOKIE_NAME = "adp_uid";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function getUserIdCookie(c: Context): string | null {
  const header = c.req.header("Cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === COOKIE_NAME) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export function setUserIdCookie(c: Context, userId: string): void {
  const isHttps = new URL(c.req.url).protocol === "https:";
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(userId)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${ONE_YEAR_SECONDS}`,
  ];
  if (isHttps) parts.push("Secure");
  c.header("Set-Cookie", parts.join("; "), { append: true });
}
