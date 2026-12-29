import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

function signingKey() {
  const key = process.env.JWT_SECRET;
  if (!key || key.length < 32 || /^(generate-a-secure-|super_secret_jwt_token_)/.test(key)) {
    throw new Error('Configure a private JWT_SECRET of at least 32 characters.');
  }
  return new TextEncoder().encode(key);
}

export interface JWTPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
  collegeId: string;
}

/**
 * Signs a payload to generate a JWT token
 */
export async function signJWT(payload: JWTPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h') // Tokens expire in 24 hours
    .sign(signingKey());
}

/**
 * Verifies a JWT token and returns its payload, or null if invalid/expired
 */
export async function verifyJWT(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, signingKey(), { algorithms: ['HS256'] });
    return payload as unknown as JWTPayload;
  } catch (error) {
    return null;
  }
}

/**
 * Securely hashes a plain-text password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

/**
 * Compares a plain-text password with a hashed password
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
