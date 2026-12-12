import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

const ACCESS_TOKEN_EXPIRY = "15m";
export const REFRESH_TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const accessSecret = process.env.JWT_ACCESS_SECRET;
const refreshSecret = process.env.JWT_REFRESH_SECRET;

if (!accessSecret || !refreshSecret) {
  throw new Error("JWT secrets are missing in .env file");
}

export const ACCESS_SECRET: string = accessSecret;
export const REFRESH_SECRET: string = refreshSecret;

type TokenPayload = { userId: number };

const isTokenPayload = (value: unknown): value is TokenPayload =>
  typeof value === "object" &&
  value !== null &&
  "userId" in value &&
  typeof value.userId === "number";

const verifyToken = (token: string, secret: string): TokenPayload => {
  const decoded = jwt.verify(token, secret);
  if (!isTokenPayload(decoded)) {
    throw new Error("Invalid token payload");
  }
  return decoded;
};

export const generateAccessToken = (userId: number) =>
  jwt.sign({ userId }, ACCESS_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });

// jwtid keeps tokens unique when two are issued in the same second.
export const generateRefreshToken = (userId: number) =>
  jwt.sign({ userId }, REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRY_MS / 1000,
    jwtid: randomUUID(),
  });

export const verifyAccessToken = (token: string) =>
  verifyToken(token, ACCESS_SECRET);

export const verifyRefreshToken = (token: string) =>
  verifyToken(token, REFRESH_SECRET);
