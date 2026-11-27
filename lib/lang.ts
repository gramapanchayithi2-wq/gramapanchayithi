import { cookies } from 'next/headers';
import { DEFAULT_LANG, isLang, type Lang } from '@/lib/i18n';

/**
 * The public page opens in Telugu. A visitor who switches to English keeps
 * that choice in a cookie, so `/` needs no query parameter and the language
 * survives a reload.
 *
 * Reading the cookie makes the page request-time, which this app wants
 * anyway — the reveal toggle is read fresh on every request.
 */

const COOKIE_NAME = 'kp_lang';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export async function currentLang(): Promise<Lang> {
  const store = await cookies();
  const value = store.get(COOKIE_NAME)?.value;
  return isLang(value) ? value : DEFAULT_LANG;
}

/** Server Action or Route Handler only. */
export async function setLang(lang: Lang): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, lang, {
    httpOnly: false, // harmless to expose, and lets the toggle render instantly
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ONE_YEAR_SECONDS,
  });
}
