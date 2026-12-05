import { createHmac, timingSafeEqual } from 'node:crypto';

export const COOKIE = 'session';
export const MAX_AGE = 60 * 60 * 8; // 8 hours
export const HOME = { owner: '/', 'kitchen helper': '/kitchen', rider: '/rider' };

function sign(data) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error('SESSION_SECRET is missing in .env.local');
  return createHmac('sha256', secret).update(data).digest('base64url');
}

export function createToken(user) {
  const data = Buffer.from(
    JSON.stringify({ ...user, exp: Date.now() + MAX_AGE * 1000 })
  ).toString('base64url');
  return `${data}.${sign(data)}`;
}

export function readToken(token) {
  if (!token) return null;
  const [data, mac] = token.split('.');
  if (!data || !mac) return null;
  const a = Buffer.from(mac);
  const b = Buffer.from(sign(data));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const user = JSON.parse(Buffer.from(data, 'base64url').toString());
  return user.exp > Date.now() ? user : null;
}
