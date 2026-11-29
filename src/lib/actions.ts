'use server';

import { isKind } from './kinds';
import { checkPassword, currentUser, endSession, hashPassword, isAdminEmail, startSession } from './auth';
import { isStage, saveWorkspaceData, toggleFav, updateFav, type Workspace } from './favs';
import { createUser, findUserByEmail } from './store';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createHash, timingSafeEqual } from 'node:crypto';
import { href, isLocale, Locale } from './i18n';
import { isCountry, isSector } from './taxonomy';
import { createBulkListings, createDirectListing, createInquiry, createLead, getListing, MAX_PRICE_EUR, setStatus, setStatusByContact } from './store';
import { parseListingsCsv } from './csv';
import { confirmAlert, createAlert, optOut } from './bodacc';
import { t5 } from './dict5';
import { randomBytes } from 'node:crypto';
import { SITE_URL } from './i18n';
import { valuate } from './valuation';
import { sendMail } from './mail';

const str = (fd: FormData, k: string, max = 5000) => String(fd.get(k) || '').trim().slice(0, max);
const int = (fd: FormData, k: string) => {
  const v = String(fd.get(k) || '').replace(/[^\d]/g, '');
  return v ? Math.min(parseInt(v, 10), 2_000_000_000) : null;
};
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);

export async function submitListing(fd: FormData): Promise<void> {
  const localeRaw = str(fd, 'locale', 5);
  const locale: Locale = isLocale(localeRaw) ? localeRaw : 'en';
  const back = href(locale, 'sell');
  if (str(fd, 'website')) redirect(`${back}?sent=1`); // pot de miel anti-robots

  const l = {
    title: str(fd, 'title', 160),
    summary: str(fd, 'summary', 300),
    description: str(fd, 'description', 8000),
    lang: locale,
    country: str(fd, 'country', 2),
    region: str(fd, 'region', 120) || null,
    sector: str(fd, 'sector', 40),
    price_eur: int(fd, 'price_eur'),
    revenue_eur: int(fd, 'revenue_eur'),
    ebitda_eur: int(fd, 'ebitda_eur'),
    employees: int(fd, 'employees'),
    founded: int(fd, 'founded'),
    reason: str(fd, 'reason', 200) || null,
    kind: isKind(str(fd, 'kind', 20)) ? str(fd, 'kind', 20) : 'sale',
    user_id: (await currentUser())?.id ?? null,
    contact_name: str(fd, 'contact_name', 120),
    contact_email: str(fd, 'contact_email', 200),
  };
  const ok =
    l.title.length >= 10 &&
    l.summary.length >= 20 &&
    isCountry(l.country) &&
    isSector(l.sector) &&
    isEmail(l.contact_email) &&
    l.contact_name.length > 1 &&
    fd.get('consent') === 'on' &&
    (l.price_eur == null || l.price_eur <= MAX_PRICE_EUR);
  if (!ok) redirect(`${back}?error=1`);

  await createDirectListing(l);
  if (process.env.ADMIN_EMAIL) await sendMail(process.env.ADMIN_EMAIL, `Nouvelle annonce à modérer : ${l.title}`, `${l.summary}\n\n${l.contact_name} <${l.contact_email}>`);
  redirect(`${back}?sent=1`);
}

export async function submitInquiry(fd: FormData): Promise<void> {
  const localeRaw = str(fd, 'locale', 5);
  const locale: Locale = isLocale(localeRaw) ? localeRaw : 'en';
  const slug = str(fd, 'slug', 120);
  const back = href(locale, 'listings', slug);
  const name = str(fd, 'name', 120);
  const email = str(fd, 'email', 200);
  const message = str(fd, 'message', 4000);
  const listing = await getListing(slug);
  if (str(fd, 'website') || !listing || listing.origin !== 'direct') redirect(back);
  if (!isEmail(email) || name.length < 2 || message.length < 10) redirect(`${back}?error=1#contact`);

  const sellerEmail = await createInquiry(listing!.id, name, email, message);
  if (sellerEmail) {
    await sendMail(sellerEmail, `Seyder Deal : ${listing!.title}`, `${name} <${email}>\n\n${message}`, email);
  }
  redirect(`${back}?sent=1#contact`);
}

// --- Modération ---

const hash = (s: string) => createHash('sha256').update(s).digest();

export async function isAdmin(): Promise<boolean> {
  // Back-office : compte administrateur connecté, ou jeton saisi sur la page d'administration.
  if ((await currentUser())?.is_admin) return true;
  const token = process.env.ADMIN_TOKEN;
  const c = (await cookies()).get('sd_admin')?.value;
  if (!token || !c) return false;
  // Le cookie contient l'empreinte du jeton, jamais le jeton lui-même.
  return c.length === 64 && timingSafeEqual(Buffer.from(c), Buffer.from(hash(token).toString('hex')));
}

export async function adminLogin(fd: FormData): Promise<void> {
  const token = process.env.ADMIN_TOKEN;
  const given = str(fd, 'token', 200);
  if (token && timingSafeEqual(hash(given), hash(token))) {
    (await cookies()).set('sd_admin', hash(token).toString('hex'), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 60 * 60 * 8, path: '/' });
  }
  redirect('/fr/admin');
}

export async function moderate(fd: FormData): Promise<void> {
  if (!(await isAdmin())) redirect('/fr/admin');
  const id = int(fd, 'id');
  const status = str(fd, 'status', 20);
  if (id && (status === 'published' || status === 'rejected')) {
    await setStatus(id, status);
    revalidatePath('/', 'layout');
  }
  redirect('/fr/admin');
}

export async function moderateAll(fd: FormData): Promise<void> {
  if (!(await isAdmin())) redirect('/fr/admin');
  const email = str(fd, 'email', 200);
  const status = str(fd, 'status', 20);
  if (isEmail(email) && (status === 'published' || status === 'rejected')) {
    await setStatusByContact(email, status);
    revalidatePath('/', 'layout');
  }
  redirect('/fr/admin');
}

/** Retrait d'une société des listes de procédures (demande RGPD), par SIREN ou identifiant pays:code. */
export async function removeCompany(fd: FormData): Promise<void> {
  if (!(await isAdmin())) redirect('/fr/admin');
  const ok = await optOut(str(fd, 'siren', 30));
  revalidatePath('/', 'layout');
  redirect(`/fr/admin?optout=${ok ? 'ok' : 'error'}`);
}

// --- Dépôt en masse pour courtiers et cabinets (fichier CSV) ---

export async function submitBulk(fd: FormData): Promise<void> {
  const localeRaw = str(fd, 'locale', 5);
  const locale: Locale = isLocale(localeRaw) ? localeRaw : 'en';
  const back = href(locale, 'partners');
  if (str(fd, 'website')) redirect(`${back}?sent=0#upload`);
  const org = str(fd, 'org', 160);
  const email = str(fd, 'email', 200);
  const site = str(fd, 'site', 200);
  const country = str(fd, 'country', 2);
  const file = fd.get('file');
  if (org.length < 2 || !isEmail(email) || !isCountry(country) || fd.get('consent') !== 'on' || !(file instanceof File) || file.size < 10 || file.size > 2_500_000) {
    redirect(`${back}?error=1#upload`);
  }
  const { items, rejected } = parseListingsCsv(await (file as File).text(), { country, lang: locale, contactName: org, contactEmail: email });
  if (!items.length) redirect(`${back}?error=2&rej=${rejected}#upload`);
  const n = await createBulkListings(items);
  await createLead('partner_bulk', email, org, locale, { site, country, accepted: n, rejected });
  if (process.env.ADMIN_EMAIL) await sendMail(process.env.ADMIN_EMAIL, `Dépôt en masse : ${org} (${n} annonces)`, `${org} <${email}> ${site}\n${n} annonces en attente, ${rejected} lignes refusées.`, email);
  redirect(`${back}?sent=${n}&rej=${rejected}#upload`);
}

// --- Simulateur de valorisation (résultat contre e-mail) ---

export async function submitValuation(fd: FormData): Promise<void> {
  const localeRaw = str(fd, 'locale', 5);
  const locale: Locale = isLocale(localeRaw) ? localeRaw : 'en';
  const back = href(locale, 'valuation');
  if (str(fd, 'website')) redirect(back);
  const sector = str(fd, 'sector', 40);
  const ebitda = int(fd, 'ebitda');
  const revenue = int(fd, 'revenue');
  const netDebt = int(fd, 'net_debt') ?? 0;
  const email = str(fd, 'email', 200);
  const name = str(fd, 'name', 120);
  if (!isSector(sector) || !ebitda || ebitda < 1000 || !isEmail(email) || fd.get('consent') !== 'on') redirect(`${back}?error=1`);
  const input = {
    sector: sector as Parameters<typeof valuate>[0]['sector'],
    ebitda: ebitda!,
    netDebt,
    ownerDependent: fd.get('owner') === 'on',
    concentrated: fd.get('concentrated') === 'on',
    recurring: fd.get('recurring') === 'on',
    growing: fd.get('growing') === 'on',
  };
  const r = valuate(input);
  await createLead('valuation', email, name || null, locale, { ...input, revenue, country: str(fd, 'country', 2), wantsContact: fd.get('contact_me') === 'on', result: r });
  if (process.env.ADMIN_EMAIL) await sendMail(process.env.ADMIN_EMAIL, `Simulateur : ${email}`, JSON.stringify({ ...input, revenue, r }, null, 1));
  const q = new URLSearchParams({ ml: String(r.mLow), mh: String(r.mHigh), el: String(r.evLow), eh: String(r.evHigh), ql: String(r.eqLow), qh: String(r.eqHigh), d: String(netDebt) });
  redirect(`${back}?${q.toString()}#result`);
}

// --- Dossiers confidentiels 5 à 50 M€ (cédant ou acquéreur) ---

export async function submitConfidential(fd: FormData): Promise<void> {
  const localeRaw = str(fd, 'locale', 5);
  const locale: Locale = isLocale(localeRaw) ? localeRaw : 'en';
  const back = href(locale, 'confidential');
  if (str(fd, 'website')) redirect(back);
  const side = str(fd, 'side', 10) === 'buyer' ? 'buyer' : 'seller';
  const email = str(fd, 'email', 200);
  const name = str(fd, 'name', 120);
  const message = str(fd, 'message', 4000);
  if (!isEmail(email) || name.length < 2 || message.length < 10 || fd.get('consent') !== 'on') redirect(`${back}?error=1#${side}`);
  await createLead(`confidential_${side}`, email, name, locale, { company: str(fd, 'company', 160), phone: str(fd, 'phone', 40), size: str(fd, 'size', 40), message });
  if (process.env.ADMIN_EMAIL) await sendMail(process.env.ADMIN_EMAIL, `Dossier confidentiel (${side}) : ${name}`, `${email}\n\n${message}`, email);
  redirect(`${back}?sent=1#${side}`);
}

// --- Alerte e-mail sur les sociétés en procédure (double consentement) ---

export async function subscribeAlert(fd: FormData): Promise<void> {
  const localeRaw = str(fd, 'locale', 5);
  const locale: Locale = isLocale(localeRaw) ? localeRaw : 'en';
  const back = href(locale, 'distressed');
  if (str(fd, 'website')) redirect(`${back}?alert=pending#alert`);
  const email = str(fd, 'email', 200).toLowerCase();
  const sector = str(fd, 'sector', 40);
  const dept = str(fd, 'dept', 3).toUpperCase();
  if (!isEmail(email) || fd.get('consent') !== 'on' || (sector && !isSector(sector)) || (dept && !/^[0-9A-Z]{2,3}$/.test(dept))) redirect(`${back}?alert=error#alert`);
  const token = await createAlert(email, sector || null, dept || null, locale, randomBytes(24).toString('hex'));
  // Sans service d'envoi configuré, l'inscription (case cochée) vaut confirmation.
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) {
    await confirmAlert(token);
    redirect(`${back}?alert=ok#alert`);
  }
  const d = t5(locale).alert;
  await sendMail(email, d.confirmSubject, `${d.confirmBody}\n\n${SITE_URL}/api/alerts?c=${token}\n\n${d.unsub} ${SITE_URL}/api/alerts?u=${token}`);
  redirect(`${back}?alert=pending#alert`);
}

// --- Comptes utilisateurs ---

export async function registerAccount(fd: FormData): Promise<void> {
  const localeRaw = str(fd, 'locale', 5);
  const locale: Locale = isLocale(localeRaw) ? localeRaw : 'en';
  const back = href(locale, 'account');
  if (str(fd, 'website')) redirect(back);
  const email = str(fd, 'email', 200).toLowerCase();
  const name = str(fd, 'name', 120);
  const password = String(fd.get('password') || '');
  if (!isEmail(email) || name.length < 2 || password.length < 10 || password.length > 200 || fd.get('consent') !== 'on') redirect(`${back}?error=form#register`);
  // Une adresse du back-office ne peut être activée qu'avec le jeton administrateur (pas d'usurpation possible).
  let admin = false;
  if (isAdminEmail(email)) {
    const token = process.env.ADMIN_TOKEN;
    const code = str(fd, 'code', 200);
    if (!token || !timingSafeEqual(hash(code), hash(token))) redirect(`${back}?error=code#register`);
    admin = true;
  }
  const id = await createUser(email, name, hashPassword(password), admin);
  if (!id) redirect(`${back}?error=exists#login`);
  await startSession(id!);
  redirect(back);
}

export async function loginAccount(fd: FormData): Promise<void> {
  const localeRaw = str(fd, 'locale', 5);
  const locale: Locale = isLocale(localeRaw) ? localeRaw : 'en';
  const back = href(locale, 'account');
  const email = str(fd, 'email', 200).toLowerCase();
  const password = String(fd.get('password') || '').slice(0, 200);
  const u = isEmail(email) ? await findUserByEmail(email) : null;
  // Même délai et même message que l'adresse existe ou non.
  await new Promise((r) => setTimeout(r, 400));
  if (!u || !checkPassword(password, u.pass_hash)) redirect(`${back}?error=login#login`);
  await startSession(u!.id);
  redirect(back);
}

export async function logoutAccount(fd: FormData): Promise<void> {
  const localeRaw = str(fd, 'locale', 5);
  const locale: Locale = isLocale(localeRaw) ? localeRaw : 'en';
  await endSession();
  redirect(href(locale, 'account'));
}

// --- Favoris et dossiers ---

function safeBack(fd: FormData, locale: Locale): string {
  const b = str(fd, 'back', 300);
  return /^\/[a-z]{2}(\/[^\s]*)?$/.test(b) && !b.includes('//') ? b : href(locale, 'account');
}

export async function toggleFavorite(fd: FormData): Promise<void> {
  const localeRaw = str(fd, 'locale', 5);
  const locale: Locale = isLocale(localeRaw) ? localeRaw : 'en';
  const kind = str(fd, 'kind', 10);
  const ref = str(fd, 'ref', 40);
  const user = await currentUser();
  if (!user) redirect(`${href(locale, 'account')}?why=follow#register`);
  if ((kind === 'listing' || kind === 'company') && /^[A-Za-z0-9._-]{1,40}$/.test(ref)) await toggleFav(user!.id, kind, ref);
  redirect(safeBack(fd, locale));
}

export async function saveDossier(fd: FormData): Promise<void> {
  const localeRaw = str(fd, 'locale', 5);
  const locale: Locale = isLocale(localeRaw) ? localeRaw : 'en';
  const user = await currentUser();
  if (!user) redirect(href(locale, 'account'));
  const kind = str(fd, 'kind', 10);
  const ref = str(fd, 'ref', 40);
  const stage = str(fd, 'stage', 20);
  if ((kind === 'listing' || kind === 'company') && isStage(stage)) await updateFav(user!.id, kind, ref, stage, str(fd, 'note', 4000));
  redirect(`${href(locale, 'account')}#d-${ref}`);
}

/** Enregistre l'espace de travail d'un dossier (appelé par le navigateur, sans redirection). */
export async function saveWorkspace(ref: string, json: string): Promise<{ ok: boolean }> {
  const user = await currentUser();
  if (!user || !/^[A-Za-z0-9:._-]{1,40}$/.test(ref) || json.length > 120_000) return { ok: false };
  let data: Workspace;
  try { data = JSON.parse(json) as Workspace; } catch { return { ok: false }; }
  const strMap = (o: unknown, max: number) => Object.fromEntries(Object.entries((o && typeof o === 'object' ? o : {}) as Record<string, unknown>).filter(([k, v]) => /^[A-Za-z0-9]{1,30}$/.test(k) && typeof v === 'string').map(([k, v]) => [k, (v as string).slice(0, max)]));
  const docs = Object.fromEntries(Object.entries((data.docs && typeof data.docs === 'object' ? data.docs : {}) as Record<string, unknown>).filter(([k]) => /^\d{1,2}$/.test(k)).map(([k, v]) => [k, v === true]));
  await saveWorkspaceData(user.id, ref, { offer: strMap(data.offer, 6000), bp: strMap(data.bp, 30), docs, deadline: /^\d{4}-\d{2}-\d{2}$/.test(String(data.deadline || '')) ? String(data.deadline) : undefined });
  return { ok: true };
}
