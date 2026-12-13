import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

if (!process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET) {
  throw new Error("JWT secrets are missing in .env file");
}
// kontrollon nëse ekzistojnë këto dy “çelësa sekret”:

export const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;
//  e ka short life , e marrum  prej .env e bajna triperdorshme nkrejt sistemin si konstante
export const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
// tash kjo e ka long life
export const generateAccessToken = (userId: number) => {
  return jwt.sign({ userId }, ACCESS_SECRET, { expiresIn: "15m" });
};

export const REFRESH_TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const generateRefreshToken = (userId: number) => {
  return jwt.sign({ userId }, REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRY_MS / 1000,
    jwtid: randomUUID(), // keeps tokens unique when two are issued in the same second
  });
};

export const verifyRefreshToken = (token: string) => {
  return jwt.verify(token, REFRESH_SECRET) as { userId: number };
};
