import type { Metadata } from "next";
import { notFound } from "next/navigation";

import Navbar from "@/components/NavBar";
import { NavigationProgress } from "@/components/NavigationProgress";
import Footer from "@/components/Footer";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { readArticleLinks } from "@/lib/chat/article-links";
import { chatSitePages } from "@/lib/chat/prompt";
import { sitePostPaths } from "@/lib/chat/site-knowledge";
import { getArchiveEntries } from "@/lib/content/archive";
import { Document } from "@/app/document";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getSiteSettings } from "@/lib/content/queries";
import { getChatbotSettings } from "@/lib/content/chatbot";
import { isLocale, locales, localeHtmlLang, pick, pickBrand } from "@/lib/i18n/config";
import { jsonLd, organizationId, siteName, SITE_URL } from "@/lib/seo";
import "@/app/globals.css";

/** Pre-render both locales at build time. */
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};

  const [t, settings] = await Promise.all([
    getDictionary(lang),
    getSiteSettings(),
  ]);

  // pickBrand, not pick: an untranslated name or tagline would otherwise put
  // Bengali in every English tab title and search snippet.
  const name = pickBrand(
    lang,
    settings?.organisation_name,
    settings?.organisation_name_en,
    { bn: t.meta.siteName, en: t.meta.siteName }
  );
  const description = pickBrand(lang, settings?.tagline, settings?.tagline_en, {
    bn: t.meta.description,
    en: t.meta.description,
  });

  return {
    metadataBase: new URL(SITE_URL),
    title: { default: name, template: `%s | ${name}` },
    description,
    // No canonical or alternates here: a page that set none would inherit
    // the homepage's and tell search engines it was a copy of it. Each
    // indexable page sets its own through pageMetadata().
    openGraph: {
      type: "website",
      locale: lang === "bn" ? "bn_BD" : "en_US",
      siteName: name,
      title: name,
      description,
      images: [{ url: `/og/aidformen-${lang}.png`, width: 1200, height: 630, alt: name }],
    },
    twitter: { card: "summary_large_image", images: [`/og/aidformen-${lang}.png`] },
  };
}

export default async function PublicLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const [t, settings, chatbot, posts] = await Promise.all([
    getDictionary(lang),
    getSiteSettings(),
    getChatbotSettings(),
    // The same cached read as the post pages: the chat may link any post the
    // model was shown, and only those.
    getArchiveEntries(),
  ]);

  const other = lang === "bn" ? "en" : "bn";
  const [name, otherName] = await Promise.all([siteName(lang, settings), siteName(other, settings)]);
  const sameAs = [settings?.facebook_url, settings?.youtube_url].filter((url): url is string =>
    Boolean(url && /^https:\/\//.test(url))
  );
  const address = pick(lang, settings?.address, settings?.address_en);
  // Who runs the site, for search results and knowledge panels. Only what
  // the admin has filled in: nothing here is guessed.
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NGO",
        "@id": organizationId,
        name,
        alternateName: otherName,
        url: SITE_URL,
        logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png`, width: 600, height: 600 },
        description: pickBrand(lang, settings?.tagline, settings?.tagline_en, {
          bn: t.meta.description,
          en: t.meta.description,
        }),
        areaServed: { "@type": "Country", name: "Bangladesh" },
        ...(settings?.contact_email ? { email: settings.contact_email } : {}),
        ...(settings?.contact_phone ? { telephone: settings.contact_phone } : {}),
        ...(address ? { address: { "@type": "PostalAddress", streetAddress: address, addressCountry: "BD" } } : {}),
        ...(sameAs.length ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/${lang}#website`,
        url: `${SITE_URL}/${lang}`,
        name,
        inLanguage: lang,
        publisher: { "@id": organizationId },
      },
    ],
  };

  return (
    <Document lang={localeHtmlLang[lang]}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structuredData)} />
      <div className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-100"
        >
          {t.nav.skipToContent}
        </a>

        <NavigationProgress />
        <Navbar locale={lang} t={t} settings={settings} />

        <div id="main" className="flex-1">
          {children}
        </div>

        <Footer locale={lang} t={t} settings={settings} />

        {/* Only mounts once an admin has turned it on and written a brief —
            an assistant with nothing to ground it would answer from thin air. */}
        {chatbot?.is_enabled && (chatbot.brief?.trim() || chatbot.brief_en?.trim()) && (
          <ChatWidget
            locale={lang}
            botName={pickBrand(lang, chatbot.bot_name, chatbot.bot_name_en, {
              bn: "সহায়ক",
              en: "Assistant",
            })}
            greeting={pick(lang, chatbot.greeting, chatbot.greeting_en)}
            disclaimer={pick(lang, chatbot.disclaimer, chatbot.disclaimer_en)}
            historyRetentionDays={chatbot.history_retention_days ?? null}
            articlePaths={[
              ...readArticleLinks(chatbot.article_links).map((link) => link.path),
              ...sitePostPaths(posts),
              ...chatSitePages.map((page) => page.path),
            ]}
            labels={t.chat}
          />
        )}
      </div>
    </Document>
  );
}
