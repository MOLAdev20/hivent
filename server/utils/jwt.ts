import { SignJWT, jwtVerify } from "jose";

export interface JwtUserPayload {
  userId: number;
  email: string;
  role: "ATTENDEE" | "ORGANIZER" | "ADMIN";
}

const getSecretKey = () => {
  const secret = process.env.JWT_SECRET || "hivent-super-secret-jwt-key-2026";
  return new TextEncoder().encode(secret);
};

export const signToken = async (payload: JwtUserPayload) => {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
};

export const verifyToken = async (
  token: string,
): Promise<JwtUserPayload | null> => {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return {
      userId: Number(payload.userId),
      email: String(payload.email),
      role: payload.role as JwtUserPayload["role"],
    };
  } catch {
    return null;
  }
};
