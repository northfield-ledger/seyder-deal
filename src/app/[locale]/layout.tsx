import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { href, isLocale, localeNames, locales, SITE_URL } from '@/lib/i18n';
import { t } from '@/lib/dict';
import { t2 } from '@/lib/dict2';
import { t3 } from '@/lib/dict3';
import { t4 } from '@/lib/dict4';
import { t6, TOOL_SHORT } from '@/lib/dict6';
import { TOOL_SLUGS, toolsFor } from '@/lib/tools';
import { PRIVACY } from '@/lib/privacy';
import { Nudge } from '@/components/nudge';
import { Consent } from '@/components/consent';
import { packOf } from '@/lib/packs';
import { t8 } from '@/lib/dict8';
import { t5 } from '@/lib/dict5';
import { DEMO_MODE } from '@/lib/store';
import { GeistSans } from 'geist/font/sans';
import '../globals.css';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Seyder Deal', template: '%s | Seyder Deal' },
  openGraph: { siteName: 'Seyder Deal', type: 'website' },
};

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const d = t(locale);
  const d2 = t2(locale);
  return (
    <html lang={locale} className={GeistSans.variable}>
      <body>
        {DEMO_MODE && <div className="demo">{d.demoBanner}</div>}
        <header className="site-header">
          <div className="wrap bar">
            <Link className="logo" href={href(locale)}>Seyder <span>Deal</span></Link>
            <nav aria-label="Main">
              <Link href={href(locale, 'listings')}>{d.nav.browse}</Link>
              <Link href={href(locale, 'distressed')}>{t5(locale).nav}</Link>
              <Link href={href(locale, 'prices')}>{t3(locale).nav}</Link>
              <div className="has-sub">
                <Link href={href(locale, 'tools')} aria-haspopup="true">{t6(locale).nav}</Link>
                <div className="sub">
                  <Link href={href(locale, 'valuation')}>{TOOL_SHORT[locale].valuation[0]}</Link>
                  {toolsFor(locale).map((k) => <Link key={k} href={href(locale, 'tools', TOOL_SLUGS[k][locale])}>{TOOL_SHORT[locale][k][0]}</Link>)}
                </div>
              </div>
              <Link href={href(locale, 'confidential')}>{d2.navConfidential}</Link>
              <Link href={href(locale, 'blog')}>{d.nav.blog}</Link>
              <Link href={href(locale, 'account')}>{t8(locale).nav}</Link>
              <Link className="btn small" href={href(locale, 'sell')}>{d.nav.sell}</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <Nudge title={t5(locale).alert.title} cta={t5(locale).alert.submit} url={href(locale, 'distressed')} />
        <Consent locale={locale} text={packOf(locale).misc?.consent as [string, string, string] | undefined} />
        <footer className="site-footer">
          <div className="wrap foot">
            <p>{d.footer}</p>
            <p>
              <Link href={href(locale, 'valuation')}>{d2.navValuation}</Link> · <Link href={href(locale, 'partners')}>{t4(locale).nav}</Link> · <Link href={href(locale, 'sources')}>{d.nav.platforms}</Link> · <Link href={href(locale, 'legal')}>{d.legalTitle}</Link> · <Link href={href(locale, 'privacy')}>{PRIVACY[locale].title}</Link>
            </p>
            <p className="langs">
              {locales.map((l) => (
                <Link key={l} href={href(l)} hrefLang={l} lang={l} aria-current={l === locale ? 'true' : undefined}>{localeNames[l]}</Link>
              ))}
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
