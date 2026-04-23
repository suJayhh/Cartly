import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

// Generate a secret from env
const getSecret = () => {
  const secret = process.env.JWT_SECRET || 'cartly-dev-secret-change-in-production';
  return new TextEncoder().encode(secret);
};

// Create JWT token
export async function createToken(payload: { userId: string; deviceId: string }): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(getSecret());
}

// Verify JWT token
export async function verifyToken(token: string): Promise<{ userId: string; deviceId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as { userId: string; deviceId: string };
  } catch {
    return null;
  }
}

// Get current user from request cookies
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  
  if (!token) return null;
  
  return verifyToken(token);
}