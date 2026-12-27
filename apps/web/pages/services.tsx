import Head from 'next/head';
import { GetServerSideProps } from 'next';
import { ArrowRight, Mail, Phone, ShoppingBag } from 'lucide-react';
import { ServiceCards } from '@/components/store/service-cards';
import { StorefrontShell } from '@/components/layouts/storefront-shell';
import { SiteImage } from '@/components/ui/site-image';
import { fetchPublished, siteUrl } from '@/lib/api';
import { servicesPage } from '@/lib/section-copy';
import { siteImage } from '@/lib/site-images';
import type { Published } from '@/lib/types';
import ui from '@/styles/store.module.css';
import styles from '@/styles/services.module.css';

export default function ServicesPage({ data, origin }: { data: Published; origin: string }) {
  const { content } = data;
  const copy = content.copy;
  const page = servicesPage(content);
  const url = `${origin}/services`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: page.title,
    itemListElement: page.items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.title,
      description: item.body,
    })),
  };

  return (
    <>
      <Head>
        <title>{`${page.title} | ${content.brand}`}</title>
        <meta name="description" content={page.intro} />
        <link rel="canonical" href={url} />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={`${page.title} | ${content.brand}`} />
        <meta property="og:description" content={page.intro} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </Head>
      <StorefrontShell content={content} currentSection="services">
        <main className={styles.page}>
          <a href="/" className={ui.back}>
            <ArrowRight size={19} aria-hidden />
            {copy.backHome}
          </a>
          <header className={styles.hero}>
            <div className={styles.heroCopy}>
              <p className={ui.label}>{page.eyebrow}</p>
              <h1 className={ui.title}>{page.title}</h1>
              <p className={`${ui.description} ${styles.intro}`}>{page.intro}</p>
            </div>
            <div className={styles.heroMedia}>
              <SiteImage
                src={siteImage(content, 'servicesPage')}
                alt=""
                width={1200}
                height={750}
                sizes="(max-width: 860px) 100vw, 46vw"
                preload
              />
            </div>
          </header>
          <ServiceCards items={page.items} detailsLabel={page.detailsLabel} />
          <section className={styles.contact} aria-labelledby="services-contact">
            <div>
              <p className={ui.label}>{page.nav}</p>
              <h2 id="services-contact" className={ui.title}>
                {page.contactTitle}
              </h2>
              <p className={ui.description}>{page.contactBody}</p>
            </div>
            <div className={styles.actions}>
              <a className={ui.primary} href={`tel:${content.phone.replace(/[^+0-9]/g, '')}`}>
                <Phone size={17} aria-hidden />
                {copy.contactCall}
              </a>
              <a className={ui.secondary} href={`mailto:${content.email}`}>
                <Mail size={17} aria-hidden />
                {copy.contactEmail}
              </a>
              {content.showShop ? (
                <a className={ui.secondary} href="/#shop">
                  <ShoppingBag size={17} aria-hidden />
                  {page.shopLink}
                </a>
              ) : null}
            </div>
          </section>
        </main>
      </StorefrontShell>
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async () => {
  const data = await fetchPublished();
  if (data.content.showServices === false) return { redirect: { destination: '/', permanent: false } };
  return { props: { data, origin: siteUrl() } };
};
