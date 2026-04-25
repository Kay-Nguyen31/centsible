import { getCookie, serializeCookie } from "./cookies";
import { verifyAccessToken, signAccessToken, verifyRefreshToken, signRefreshToken } from "./jwt";
import { sha256 } from "./cookies";
import dbConnect from "~/lib/db";
import { User } from "~/models/User";
import { RefreshToken } from "~/models/RefreshToken";
import { randomUUID } from "crypto";


export async function getAuthedUserId(
  request: Request,
): Promise<string | null> {
  const authHeader = request.headers.get("authorization") || "";
  const bearer = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;

  let token = bearer || getCookie(request, "centsible_access_token");
  if (!token) return null;

  try {
    const decoded = await verifyAccessToken(token);
    return decoded.sub;
  } catch {
    // If the access token is invalid/expired, we MUST return null.
    // This allows the route loader/action to return a 401 response,
    // which the frontend will intercept, call /api/auth/refresh (setting cookies),
    // and retry the request.
    return null;
  }
}

export async function getAuthedUser(
  request: Request,
): Promise<{ id: string; role: string } | null> {
  const authHeader = request.headers.get("authorization") || "";
  const bearer = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;

  const token = bearer || getCookie(request, "centsible_access_token");
  if (!token) return null;

  try {
    const decoded = await verifyAccessToken(token);
    await dbConnect();
    
    const user = await User.findById(decoded.sub).select("role").lean();
    if (!user) return null;
    
    return { id: decoded.sub, role: (user as any).role || "user" };
  } catch {
    return null;
  }
}

export async function requireAdmin(request: Request): Promise<string | null> {
  const authUser = await getAuthedUser(request);
  if (!authUser || authUser.role !== "admin") {
    return null;
  }
  return authUser.id;
}