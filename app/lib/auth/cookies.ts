import { createHash } from "crypto";

const parseCookieHeader = (cookieHeader: string | null) => {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;

  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [rawKey, ...rawVal] = part.trim().split("=");
    if (!rawKey) continue;
    const key = rawKey;
    const value = rawVal.join("=");
    result[key] = decodeURIComponent(value);
  }
  return result;
};

export function getCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get("cookie");
  const cookies = parseCookieHeader(cookieHeader);
  return cookies[name] ?? null;
}

export type CookieOptions = {
  maxAgeSeconds: number;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: "lax" | "strict" | "none";
  path?: string;
};

export function serializeCookie(
  name: string,
  value: string,
  options: CookieOptions,
): string {
  const encoded = encodeURIComponent(value);
  const parts: string[] = [`${name}=${encoded}`];
  parts.push(`Max-Age=${Math.floor(options.maxAgeSeconds)}`);
  parts.push(`Path=${options.path ?? "/"}`);
  if (options.httpOnly) parts.push("HttpOnly");
  if (options.secure) parts.push("Secure");
  if (options.sameSite) parts.push(`SameSite=${options.sameSite[0].toUpperCase() + options.sameSite.slice(1)}`);
  return parts.join("; ");
}

export function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

