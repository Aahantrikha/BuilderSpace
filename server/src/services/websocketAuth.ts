import { verifyToken } from '../utils/jwt.js';

export function accessUserId(token: string | null): string | null {
  if (!token) return null;
  try {
    const payload = verifyToken(token);
    if (typeof payload !== 'object' || payload.type === 'refresh' || typeof payload.userId !== 'string') return null;
    return payload.userId;
  } catch {
    return null;
  }
}
