import type { Metadata } from 'next';
import Link from 'next/link';
import { alternates, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { postsFor } from '@/lib/blog';

export const dynamic = 'force-dynamic';

type P = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params;
  const d = t(locale);
  return { title: d.blogTitle, description: d.blogTitle, alternates: alternates(locale, (l) => href(l, 'blog')) };
}

export default async function Blog({ params }: P) {
  const { locale } = await params;
  const d = t(locale);
  return (
    <div className="wrap section narrow">
      <h1>{d.blogTitle}</h1>
      {postsFor(locale).map((p) => (
        <article key={p.slug} className="post-item">
          <h2><Link href={href(locale, 'blog', p.slug)}>{p.title}</Link></h2>
          <p>{p.description}</p>
          <Link href={href(locale, 'blog', p.slug)}>{d.readMore} →</Link>
        </article>
      ))}
    </div>
  );
}
