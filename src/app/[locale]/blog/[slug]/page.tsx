import type { Metadata } from 'next';
import { AlertBox } from '@/components/alert-box';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { abs, href, Locale } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { getPost, translationsOf } from '@/lib/blog';
import { Breadcrumbs, JsonLd } from '@/components/ui';

type P = { params: Promise<{ locale: Locale; slug: string }> };

// Rendu à la demande : un article programmé apparaît à sa date sans nouveau déploiement.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = getPost(locale, slug);
  if (!post) return {};
  const languages = Object.fromEntries(translationsOf(post).map((p) => [p.locale, abs(href(p.locale, 'blog', p.slug))]));
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: abs(href(locale, 'blog', slug)), languages },
    openGraph: { type: 'article', publishedTime: post.date },
  };
}

export default async function PostPage({ params }: P) {
  const { locale, slug } = await params;
  const post = getPost(locale, slug);
  if (!post) notFound();
  const d = t(locale);
  return (
    <div className="wrap section narrow">
      <Breadcrumbs items={[{ name: d.home, path: href(locale) }, { name: d.nav.blog, path: href(locale, 'blog') }, { name: post.title }]} />
      <article className="prose">
        <h1>{post.title}</h1>
        <div dangerouslySetInnerHTML={{ __html: post.html }} />
      </article>
      <AlertBox locale={locale} />
      <p className="cta-row">
        <Link className="btn" href={href(locale, 'listings')}>{d.nav.browse}</Link>
        <Link className="link-strong" href={href(locale, 'sell')}>{d.sellCta} →</Link>
      </p>
      <JsonLd
        data={{
          '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: post.description,
          datePublished: post.date, inLanguage: locale, mainEntityOfPage: abs(href(locale, 'blog', slug)),
          publisher: { '@type': 'Organization', name: 'Seyder Deal' },
        }}
      />
    </div>
  );
}
