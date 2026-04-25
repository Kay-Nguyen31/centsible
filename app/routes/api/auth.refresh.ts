import dbConnect from "~/lib/db";
import { RefreshToken } from "~/models/RefreshToken";
import { verifyRefreshToken, signAccessToken, signRefreshToken } from "~/lib/auth/jwt";
import { getCookie, serializeCookie, sha256 } from "~/lib/auth/cookies";
import { randomUUID } from "crypto";

export async function action({ request }: { request: Request }) {
  try {
    await dbConnect();

    const refreshToken = getCookie(request, "centsible_refresh_token");
    if (!refreshToken) {
      return new Response(
        JSON.stringify({ error: "Missing refresh token" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }

    const decoded = await verifyRefreshToken(refreshToken);
    const userId = decoded.sub;
    const tokenId = decoded.jti;
    if (!tokenId) {
      return new Response(
        JSON.stringify({ error: "Invalid refresh token" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }

    const refreshTokenHash = sha256(refreshToken);
    const record = await RefreshToken.findOne({
      userId,
      tokenId,
      revokedAt: null,
    });

    if (!record || !record.expiresAt || record.expiresAt.getTime() <= Date.now()) {
      console.log('🔴 Refresh token expired or not found in DB:', { userId, tokenId, record: record ? 'found but ' + (record.expiresAt?.getTime() <= Date.now() ? 'expired' : 'no expiresAt') : 'not found' });
      return new Response(
        JSON.stringify({ error: "Refresh token expired or revoked" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }

    if (record.tokenHash !== refreshTokenHash) {
      return new Response(
        JSON.stringify({ error: "Invalid refresh token" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }

    // Rotate refresh token
    record.revokedAt = new Date();
    await record.save();

    const refreshTokenTtlSeconds = Number(
      process.env.JWT_REFRESH_TTL_SECONDS || 60 * 60 * 24 * 30,
    );
    const accessTokenTtlSeconds = Number(process.env.JWT_ACCESS_TTL_SECONDS || 900);

    const newRefreshTokenId = randomUUID();
    const newRefreshToken = await signRefreshToken(userId, newRefreshTokenId);
    const newRefreshTokenHash = sha256(newRefreshToken);
    const newExpiresAt = new Date(Date.now() + refreshTokenTtlSeconds * 1000);

    await RefreshToken.create({
      userId,
      tokenId: newRefreshTokenId,
      tokenHash: newRefreshTokenHash,
      expiresAt: newExpiresAt,
      revokedAt: null,
    });

    const accessToken = await signAccessToken(userId);

    const secure = process.env.NODE_ENV === "production";
    const refreshCookie = serializeCookie(
      "centsible_refresh_token",
      newRefreshToken,
      {
        maxAgeSeconds: refreshTokenTtlSeconds,
        httpOnly: true,
        secure,
        sameSite: "lax",
      },
    );
    const accessCookie = serializeCookie(
      "centsible_access_token",
      accessToken,
      { maxAgeSeconds: accessTokenTtlSeconds, httpOnly: true, secure, sameSite: "lax" },
    );

    const headers = new Headers();
    headers.set("Content-Type", "application/json");
    headers.append("Set-Cookie", refreshCookie);
    headers.append("Set-Cookie", accessCookie);

    return new Response(
      JSON.stringify({ success: true, userId, accessToken }),
      { status: 200, headers },
    );
  } catch (error) {
    console.error("Auth refresh error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to refresh token" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}

