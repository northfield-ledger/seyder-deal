import { cookies } from 'next/headers';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { db } from './store';

/** Adresses autorisées au back-office. Le compte doit être créé avec le code d'activation (jeton administrateur). */
export const ADMIN_EMAILS = ['gf@seyder-partners.com', 'pmf@seyder-finance.com', 'vf@seyder-finance.com'];
export const isAdminEmail = (email: string) => ADMIN_EMAILS.includes(email.trim().toLowerCase());

export type User = { id: number; email: string; name: string; is_admin: boolean };
const COOKIE = 'sd_session';
const DAYS = 30;
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(password, salt, 64).toString('hex')}`;
}

export function checkPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const a = scryptSync(password, Buffer.from(salt, 'hex'), 64);
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function startSession(userId: number): Promise<void> {
  if (!db) return;
  const token = randomBytes(32).toString('hex');
  await db`insert into sessions ${db({ token_hash: sha(token), user_id: userId, expires_at: new Date(Date.now() + DAYS * 864e5) })}`;
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: DAYS * 86400, path: '/' });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token && db) await db`delete from sessions where token_hash = ${sha(token)}`;
  jar.delete(COOKIE);
}

/** Utilisateur connecté, ou null. Le cookie ne contient qu'un jeton aléatoire ; seule son empreinte est en base. */
export async function currentUser(): Promise<User | null> {
  if (!db) return null;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || token.length !== 64) return null;
  const rows = await db<User[]>`
    select u.id, u.email, u.name, u.is_admin from sessions s join users u on u.id = s.user_id
    where s.token_hash = ${sha(token)} and s.expires_at > now()`;
  return rows[0] || null;
}
