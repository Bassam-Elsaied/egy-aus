import Head from 'next/head';
import { GetServerSideProps } from 'next';
import { ArrowRight, Mail, Phone, ScanLine, Share2, ShoppingBag } from 'lucide-react';
import { ServiceCards } from '@/components/store/service-cards';
import { StorefrontShell } from '@/components/layouts/storefront-shell';
import { SiteImage } from '@/components/ui/site-image';
import { fetchPublished, siteUrl } from '@/lib/api';
import { findService, servicesPage } from '@/lib/section-copy';
import type { Published } from '@/lib/types';
import ui from '@/styles/store.module.css';
import styles from '@/styles/services.module.css';

type Service = NonNullable<ReturnType<typeof findService>>;

export default function ServiceDetailPage({
  data,
  service,
  origin,
}: {
  data: Published;
  service: Service;
  origin: string;
}) {
  const { content } = data;
  const page = servicesPage(content);
  const url = `${origin}/services/${service.id}`;
  const image = new URL(service.image, origin).href;
  const related = page.items.filter((item) => item.id !== service.id).slice(0, 3);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.title,
    description: service.details,
    image,
    url,
    provider: { '@type': 'Organization', name: `${content.brand} ${content.tagline}` },
  };

  return (
    <>
      <Head>
        <title>{`${service.title} | ${content.brand}`}</title>
        <meta name="description" content={service.body} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={`${service.title} | ${content.brand}`} />
        <meta property="og:description" content={service.body} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={image} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </Head>
      <StorefrontShell content={content} currentSection="services">
        <main className={styles.detail}>
          <a className={ui.back} href="/services">
            <ArrowRight size={19} aria-hidden />
            {page.nav}
          </a>
          <article className={styles.product}>
            <div>
              <div className={styles.stage}>
                {service.video ? (
                  <video src={service.video} poster={service.image} controls playsInline preload="metadata" aria-label={service.title} />
                ) : (
                  <SiteImage
                    src={service.image}
                    alt={service.title}
                    width={900}
                    height={720}
                    preload
                    sizes="(max-width: 760px) 90vw, 46vw"
                  />
                )}
              </div>
            </div>
            <div className={styles.info}>
              <p className={ui.label}>{page.nav}</p>
              <h1 className={ui.title}>{service.title}</h1>
              <p className={`${ui.description} ${styles.lead}`}>{service.body}</p>
              <p className={styles.details}>{service.details}</p>
              <div className={styles.actions}>
                {service.href && service.link ? (
                  <a className={ui.primary} href={service.href}>
                    {service.href === '/plant-doctor' ? <ScanLine size={17} aria-hidden /> : <ShoppingBag size={17} aria-hidden />}
                    {service.link}
                  </a>
                ) : null}
                <a className={service.href ? ui.secondary : ui.primary} href={`tel:${content.phone.replace(/[^+0-9]/g, '')}`}>
                  <Phone size={17} aria-hidden />
                  {content.copy.contactCall}
                </a>
                <a className={ui.secondary} href={`mailto:${content.email}`}>
                  <Mail size={17} aria-hidden />
                  {content.copy.contactEmail}
                </a>
              </div>
              <a
                className={ui.textLink}
                href={`https://wa.me/${content.whatsapp.replace(/[^\d]/g, '')}?text=${encodeURIComponent(`${service.title}\n${url}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <Share2 size={17} aria-hidden />
                {content.copy.shareWhatsapp}
              </a>
            </div>
          </article>
          {related.length ? (
            <section className={styles.related} aria-labelledby="related-services">
              <h2 id="related-services" className={ui.title}>
                {page.relatedTitle}
              </h2>
              <ServiceCards items={related} detailsLabel={page.detailsLabel} />
            </section>
          ) : null}
        </main>
      </StorefrontShell>
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async ({ params }) => {
  const data = await fetchPublished();
  if (data.content.showServices === false) return { redirect: { destination: '/', permanent: false } };
  const service = findService(data.content, String(params?.id || ''));
  if (!service) return { notFound: true };
  return { props: { data, service, origin: siteUrl() } };
};
