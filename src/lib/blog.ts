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

function parse(locale: Locale, file: string): Post {
  const raw = fs.readFileSync(path.join(ROOT, locale, file), 'utf8');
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
    html: marked.parse(m[2], { async: false }) as string,
  };
}

let cache: Post[] | null = null;

export function allPosts(): Post[] {
  if (cache && process.env.NODE_ENV === 'production') return cache;
  const posts: Post[] = [];
  for (const locale of locales) {
    const dir = path.join(ROOT, locale);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) if (f.endsWith('.md')) posts.push(parse(locale, f));
  }
  cache = posts.sort((a, b) => b.date.localeCompare(a.date));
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
