import dbConnect from "~/lib/db";
import { RefreshToken } from "~/models/RefreshToken";
import { getCookie, serializeCookie, sha256 } from "~/lib/auth/cookies";
import { verifyRefreshToken } from "~/lib/auth/jwt";

function clearCookie(name: string, secure: boolean): string {
  return serializeCookie(name, "", {
    maxAgeSeconds: 0,
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
  });
}

export async function action({ request }: { request: Request }) {
  try {
    await dbConnect();

    const secure = process.env.NODE_ENV === "production";

    const refreshToken = getCookie(request, "centsible_refresh_token");
    if (refreshToken) {
      try {
        const decoded = await verifyRefreshToken(refreshToken);
        const userId = decoded.sub;
        const tokenId = decoded.jti;

        if (userId && tokenId) {
          const refreshTokenHash = sha256(refreshToken);
          await RefreshToken.updateOne(
            { userId, tokenId, tokenHash: refreshTokenHash },
            { $set: { revokedAt: new Date() } },
          );
        }
      } catch {
        // If refresh token is invalid/expired, we still clear cookies.
      }
    }

    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    headers.append("Set-Cookie", clearCookie("centsible_refresh_token", secure));
    headers.append("Set-Cookie", clearCookie("centsible_access_token", secure));

    return new Response(JSON.stringify({ success: true }), { status: 200, headers });
  } catch (error) {
    console.error("Auth logout error:", error);
    return new Response(
      JSON.stringify({ error: "Logout failed" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}

