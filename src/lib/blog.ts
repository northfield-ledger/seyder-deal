import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import { Locale, locales } from './i18n';

export type Post = {
  locale: Locale;
  slug: string;
  key: string; // identifiant commun aux traductions (hreflang)
  title: string;
  description: string;
  date: string;
  html: string;
};

const ROOT = path.join(process.cwd(), 'content', 'blog');
/** Dossier externe (volume du serveur) : articles publiés sans nouveau déploiement. Même arborescence que content/blog. */
const EXTRA = process.env.BLOG_EXTRA_DIR || '';
const TTL_MS = 5 * 60 * 1000;

function parse(root: string, locale: Locale, file: string): Post {
  const raw = fs.readFileSync(path.join(root, locale, file), 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`Frontmatter manquant : ${locale}/${file}`);
  const meta: Record<string, string> = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return {
    locale,
    slug: file.replace(/\.md$/, ''),
    key: meta.key,
    title: meta.title,
    description: meta.description,
    date: meta.date,
    // Articles externes : aucun HTML brut, seul le Markdown est interprété.
    html: marked.parse(root === ROOT ? m[2] : m[2].replace(/</g, '&lt;'), { async: false }) as string,
  };
}

let cache: Post[] | null = null;
let cachedAt = 0;

export function allPosts(): Post[] {
  if (cache && process.env.NODE_ENV === 'production' && Date.now() - cachedAt < TTL_MS) return cache;
  const bySlug = new Map<string, Post>();
  for (const root of EXTRA ? [EXTRA, ROOT] : [ROOT]) {
    for (const locale of locales) {
      const dir = path.join(root, locale);
      if (!fs.existsSync(dir)) continue;
      for (const f of fs.readdirSync(dir)) {
        if (!/^[a-z0-9-]+\.md$/.test(f)) continue;
        try {
          const post = parse(root, locale, f);
          // Un fichier externe mal formé ne doit jamais casser le site ; le dépôt l'emporte en cas de doublon.
          if (post.key && post.title && /^\d{4}-\d{2}-\d{2}$/.test(post.date || '')) bySlug.set(`${locale}/${post.slug}`, post);
        } catch (e) {
          if (root === ROOT) throw e;
        }
      }
    }
  }
  cache = [...bySlug.values()].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  cachedAt = Date.now();
  return cache;
}

/** Publication programmée : un article daté dans le futur reste invisible jusqu'à sa date (UTC). */
export function publishedPosts(): Post[] {
  const today = new Date().toISOString().slice(0, 10);
  return allPosts().filter((p) => p.date <= today);
}

export function postsFor(locale: Locale): Post[] {
  return publishedPosts().filter((p) => p.locale === locale);
}

export function getPost(locale: Locale, slug: string): Post | undefined {
  return publishedPosts().find((p) => p.locale === locale && p.slug === slug);
}

export function translationsOf(post: Post): Post[] {
  return publishedPosts().filter((p) => p.key === post.key);
}
