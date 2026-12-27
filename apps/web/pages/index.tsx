import Head from "next/head";
import { GetServerSideProps } from "next";
import { ArrowUpLeft, Mail, Phone, ScanLine } from "lucide-react";
import { Catalog } from "@/components/store/catalog";
import { Gallery } from "@/components/store/gallery";
import { ServiceCards } from "@/components/store/service-cards";
import { HomeEntrance } from "@/components/store/home-entrance";
import { HomeHero, HomeIntro } from "@/components/store/home-hero";
import { StorefrontShell } from "@/components/layouts/storefront-shell";
import { SiteImage } from "@/components/ui/site-image";
import { fetchPublished, siteUrl } from "@/lib/api";
import { homeSeo } from "@/lib/home-seo";
import { siteImage, videoPoster } from "@/lib/site-images";
import type { Published } from "@/lib/types";
import { sectionCopy, servicesPage } from "@/lib/section-copy";
import ui from "@/styles/store.module.css";
import styles from "@/styles/home.module.css";

export default function Home({ data, origin }: { data: Published; origin: string }) {
  const { content } = data;
  const { title, description } = homeSeo(content);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: `${content.brand} ${content.tagline}`,
    url: origin,
    email: content.email,
    telephone: content.phone,
  };

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={origin} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={origin} />
        <meta
          property="og:image"
          content={
            new URL(
              content.heroVideo
                ? videoPoster(content)
                : siteImage(content, "heroImage"),
              origin,
            ).href
          }
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </Head>
      <StorefrontShell overHero content={content}>
        <main className={styles.page}>
          {sectionCopy(content).showEntrance && (
            <HomeEntrance content={content} />
          )}
          <HomeHero content={content} />
          <div className="relative flow-root bg-[#faf9f5]">
            <div className={styles.overview}>
              <HomeIntro content={content} />
              <Highlights content={content} />
            </div>
            <HomeSections content={content} />
          </div>
        </main>
      </StorefrontShell>
    </>
  );
}

function Highlights({ content }: Pick<Published, "content">) {
  const labels = sectionCopy(content);
  const links = [
    {
      label: labels.shopTileTitle,
      href: "#shop",
      image: siteImage(content, "shopTile"),
      show: content.showShop,
    },
    {
      label: labels.doctorTileTitle,
      href: "#plant-doctor",
      image: siteImage(content, "doctorTile"),
      show: content.showDoctor,
    },
    {
      label: labels.aboutTileTitle,
      href: "#about",
      image: siteImage(content, "aboutTile"),
      show: content.showAbout,
    },
  ].filter((link) => link.show);
  if (!links.length) return null;
  return (
    <nav className={styles.highlights} aria-label="استكشف الموقع">
      {links.map(({ label, href, image }) => (
        <a href={href} key={href}>
          <span>
            {label}
            <ArrowUpLeft aria-hidden />
          </span>
          <div>
            <SiteImage
              src={image}
              alt=""
              width={720}
              height={420}
              sizes="(max-width: 700px) 90vw, 33vw"
            />
          </div>
        </a>
      ))}
    </nav>
  );
}

function ServicesTeaser({ content }: Pick<Published, "content">) {
  const page = servicesPage(content);
  return (
    <section id="services" className={styles.services}>
      <div className={styles.servicesHead}>
        <p className={ui.label}>{page.nav}</p>
        <h2 className={ui.title}>{page.title}</h2>
        <p className={ui.description}>{page.intro}</p>
      </div>
      <ServiceCards items={page.items.slice(0, 3)} detailsLabel={page.detailsLabel} />
      <a href="/services" className={ui.primary}>
        {page.button}
        <ArrowUpLeft size={20} aria-hidden />
      </a>
    </section>
  );
}

function HomeSections({ content }: Pick<Published, "content">) {
  return (
    <>
      {content.showShop ? (
        <Catalog content={content} products={content.products} />
      ) : null}
      {servicesPage(content).show ? <ServicesTeaser content={content} /> : null}
      {content.showDoctor ? (
        <section
          id="plant-doctor"
          className={`${styles.feature} ${styles.doctor}`}
        >
          <div className={styles.featureCopy}>
            <p className={ui.label}>{content.copy.navDoctor}</p>
            <h2 className={ui.title}>{content.doctorTitle}</h2>
            <p className={ui.description}>{content.doctorIntro}</p>
            <a href="/plant-doctor" className={ui.whiteButton}>
              {content.doctorButton}
              <ScanLine size={20} aria-hidden />
            </a>
          </div>
          <div className={styles.featureMedia}>
            <SiteImage
              src={siteImage(content, "doctor")}
              alt=""
              width={1300}
              height={1150}
              sizes="(max-width: 760px) 100vw, 50vw"
            />
            <div className={styles.focus} aria-hidden="true" />
          </div>
        </section>
      ) : null}
      {content.showAbout ? (
        <section id="about" className={`${styles.feature} ${styles.about}`}>
          <div className={styles.featureMedia}>
            <SiteImage
              src={siteImage(content, "about")}
              alt=""
              width={674}
              height={900}
              sizes="(max-width: 760px) 100vw, 45vw"
            />
          </div>
          <div className={styles.featureCopy}>
            <p className={ui.label}>{content.aboutTitle}</p>
            <h2 className={ui.title}>
              {content.brand} <span className="block">{content.tagline}</span>
            </h2>
            <p className={ui.description}>{content.about}</p>
            <a
              href={content.copy.registerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={ui.textLink}
            >
              {content.copy.registerLabel}
              <ArrowUpLeft size={18} aria-hidden />
            </a>
            {content.address ? <p>{content.address}</p> : null}
            <div className="flex flex-wrap gap-3">
              <a
                className={ui.primary}
                href={`tel:${content.phone.replace(/[^+0-9]/g, "")}`}
              >
                <Phone size={17} aria-hidden />
                {content.copy.contactCall}
              </a>
              <a className={ui.secondary} href={`mailto:${content.email}`}>
                <Mail size={17} aria-hidden />
                {content.copy.contactEmail}
              </a>
            </div>
          </div>
        </section>
      ) : null}
      {content.gallery?.length ? (
        <Gallery items={content.gallery} labels={sectionCopy(content)} />
      ) : null}
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async () => {
  const data = await fetchPublished();
  return { props: { data, origin: siteUrl() } };
};
