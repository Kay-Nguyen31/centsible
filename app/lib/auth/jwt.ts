import { jwtVerify, SignJWT } from "jose";

type JwtPayload = {
  type: "access" | "refresh";
  sub: string;
  jti?: string;
};

function getAccessSecret(): string {
  const s = process.env.JWT_ACCESS_SECRET;
  if (!s) throw new Error("Missing JWT_ACCESS_SECRET");
  return s;
}

function getRefreshSecret(): string {
  const s = process.env.JWT_REFRESH_SECRET;
  if (!s) throw new Error("Missing JWT_REFRESH_SECRET");
  return s;
}

export async function signAccessToken(userId: string): Promise<string> {
  const secret = getAccessSecret();
  const ttlSeconds = Number(process.env.JWT_ACCESS_TTL_SECONDS || 900); // 15m default

  return await new SignJWT({ type: "access" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttlSeconds)
    .sign(new TextEncoder().encode(secret));
}

export async function signRefreshToken(userId: string, tokenId: string): Promise<string> {
  const secret = getRefreshSecret();
  const ttlSeconds = Number(process.env.JWT_REFRESH_TTL_SECONDS || 60 * 60 * 24 * 30); // 30d default

  return await new SignJWT({ type: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setJti(tokenId)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttlSeconds)
    .sign(new TextEncoder().encode(secret));
}

export async function verifyAccessToken(token: string): Promise<JwtPayload> {
  const secret = getAccessSecret();
  const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
    algorithms: ["HS256"],
  });
  const p = payload as unknown as JwtPayload;
  if (p.type !== "access") throw new Error("Invalid token type");
  return p;
}

export async function verifyRefreshToken(token: string): Promise<JwtPayload> {
  const secret = getRefreshSecret();
  const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
    algorithms: ["HS256"],
  });
  const p = payload as unknown as JwtPayload;
  if (p.type !== "refresh") throw new Error("Invalid token type");
  return p;
}

