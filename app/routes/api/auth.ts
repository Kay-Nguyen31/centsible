import dbConnect from "~/lib/db";
import { User } from "~/models/User";
import bcrypt from "bcryptjs";
import { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken } from "~/lib/auth/jwt";
import { serializeCookie, sha256 } from "~/lib/auth/cookies";
import { randomUUID } from "crypto";
import { RefreshToken } from "~/models/RefreshToken";

export async function action({ request }: { request: Request }) {
  try {
    await dbConnect();

    const method = request.method;
    const contentType = request.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");

    const payload = isJson
      ? await request.json().catch(() => ({} as unknown))
      : null;
    const formData = isJson ? null : await request.formData();

    if (method === "POST") {
      const name =
        (payload as { name?: string } | null)?.name ??
        (formData?.get("name") as string | null);
      const email =
        (payload as { email?: string } | null)?.email ??
        (formData?.get("email") as string | null);
      const password =
        (payload as { password?: string } | null)?.password ??
        (formData?.get("password") as string | null);
      
      if (!name || !email || !password) {
        return new Response(
          JSON.stringify({ error: "All fields are required" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }
      
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser) {
        return new Response(
          JSON.stringify({ error: "Email already registered" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }
      
      const hashedPassword = await bcrypt.hash(password, 12);
      
      const user = await User.create({
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
      });
      
      const accessToken = await signAccessToken(user._id.toString());

      const refreshTokenTtlSeconds = Number(process.env.JWT_REFRESH_TTL_SECONDS || 60 * 60 * 24 * 30);
      const refreshTokenId = randomUUID();
      const refreshToken = await signRefreshToken(
        user._id.toString(),
        refreshTokenId,
      );

      const refreshTokenHash = sha256(refreshToken);
      const expiresAt = new Date(Date.now() + refreshTokenTtlSeconds * 1000);
      await RefreshToken.create({
        userId: user._id,
        tokenId: refreshTokenId,
        tokenHash: refreshTokenHash,
        expiresAt,
        revokedAt: null,
      });

      const secure = process.env.NODE_ENV === "production";
      const accessTtlSeconds = Number(process.env.JWT_ACCESS_TTL_SECONDS || 900);

      const refreshCookie = serializeCookie(
        "centsible_refresh_token",
        refreshToken,
        { maxAgeSeconds: refreshTokenTtlSeconds, httpOnly: true, secure, sameSite: "lax" },
      );
      const accessCookie = serializeCookie(
        "centsible_access_token",
        accessToken,
        { maxAgeSeconds: accessTtlSeconds, httpOnly: true, secure, sameSite: "lax" },
      );

      const headers = new Headers();
      headers.set("Content-Type", "application/json");
      headers.append("Set-Cookie", refreshCookie);
      headers.append("Set-Cookie", accessCookie);

      return new Response(
        JSON.stringify({
          success: true,
          userId: user._id.toString(),
          user: { name: user.name, email: user.email, role: (user as any).role || "user" },
          accessToken,
        }),
        { status: 200, headers },
      );
    }
    
    if (method === "PUT") {
      const email =
        (payload as { email?: string } | null)?.email ??
        (formData?.get("email") as string | null);
      const password =
        (payload as { password?: string } | null)?.password ??
        (formData?.get("password") as string | null);
      
      if (!email || !password) {
        return new Response(
          JSON.stringify({ error: "Email and password required" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }
      
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        return new Response(
          JSON.stringify({ error: "Invalid credentials" }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }
      
      if (!user.password) {
        return new Response(
          JSON.stringify({ error: "Invalid credentials" }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }
      
      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return new Response(
          JSON.stringify({ error: "Invalid credentials" }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }
      
      const accessToken = await signAccessToken(user._id.toString());

      const refreshTokenTtlSeconds = Number(process.env.JWT_REFRESH_TTL_SECONDS || 60 * 60 * 24 * 30);
      const refreshTokenId = randomUUID();
      const refreshToken = await signRefreshToken(
        user._id.toString(),
        refreshTokenId,
      );

      const refreshTokenHash = sha256(refreshToken);
      const expiresAt = new Date(Date.now() + refreshTokenTtlSeconds * 1000);
      await RefreshToken.create({
        userId: user._id,
        tokenId: refreshTokenId,
        tokenHash: refreshTokenHash,
        expiresAt,
        revokedAt: null,
      });

      const secure = process.env.NODE_ENV === "production";
      const accessTtlSeconds = Number(process.env.JWT_ACCESS_TTL_SECONDS || 900);

      const refreshCookie = serializeCookie(
        "centsible_refresh_token",
        refreshToken,
        { maxAgeSeconds: refreshTokenTtlSeconds, httpOnly: true, secure, sameSite: "lax" },
      );
      const accessCookie = serializeCookie(
        "centsible_access_token",
        accessToken,
        { maxAgeSeconds: accessTtlSeconds, httpOnly: true, secure, sameSite: "lax" },
      );

      const headers = new Headers();
      headers.set("Content-Type", "application/json");
      headers.append("Set-Cookie", refreshCookie);
      headers.append("Set-Cookie", accessCookie);

      return new Response(
        JSON.stringify({
          success: true,
          userId: user._id.toString(),
          user: { name: user.name, email: user.email },
          accessToken,
        }),
        { status: 200, headers },
      );
    }
    
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Auth error:", error);
    return new Response(
      JSON.stringify({ error: "Authentication failed" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
