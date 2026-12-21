import Head from 'next/head';
import { GetServerSideProps } from 'next';
import { ArrowRight, Share2, ShoppingBag } from 'lucide-react';
import { useCart } from '@/components/store/cart-provider';
import { OrderControl } from '@/components/store/order-control';
import { StorefrontShell } from '@/components/layouts/storefront-shell';
import { SiteImage } from '@/components/ui/site-image';
import { fetchProduct, fetchPublished, siteUrl } from '@/lib/api';
import type { Product, Published, SiteContent } from '@/lib/types';
import { mediaSrc, money } from '@/lib/utils';
import ui from '@/styles/store.module.css';
import styles from '@/components/store/shop.module.css';

function ProductActions({ product, content }: { product: Product; content: SiteContent }) {
  const cart = useCart();
  return (
    <div className={styles.productActions}>
      <OrderControl product={product} copy={content.copy} />
      {cart.cart[product.id] && (
        <button className={ui.primary} type="button" onClick={() => cart.setOpen(true)}>
          <ShoppingBag size={18} aria-hidden />
          {content.copy.cartOpen}
        </button>
      )}
    </div>
  );
}

export default function ProductPage({ data, product, origin }: { data: Published; product: Product; origin: string }) {
  const { content } = data;
  const title = product.seoTitle || `${product.name} | ${content.brand}`;
  const description = product.seoDescription || product.description || `${product.name} — ${product.category}`;
  const url = `${origin}/products/${product.id}`;
  const image = new URL(mediaSrc(product.img), origin).href;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image,
    description,
    sku: product.id,
    brand: { '@type': 'Brand', name: content.brand },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'EGP',
      price: product.price,
      availability: 'https://schema.org/InStock',
      url,
    },
  };

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={image} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </Head>
      <StorefrontShell content={content} currentSection="shop">
        <main className={styles.detail}>
          <a className={ui.back} href="/#shop">
            <ArrowRight size={19} aria-hidden />
            {content.shopTitle}
          </a>
          <div className={styles.product}>
            <div>
              <div className={styles.packshot}>
                <SiteImage
                  src={product.img}
                  alt={product.imageAlt || product.name}
                  width={475}
                  height={440}
                  preload
                  sizes="(max-width: 760px) 90vw, 40vw"
                />
              </div>
              {product.video ? (
                <video className="mt-4 w-full" controls preload="none" poster={mediaSrc(product.img)}>
                  <source src={mediaSrc(product.video)} />
                </video>
              ) : null}
            </div>
            <div className={styles.info}>
              <p className={ui.label}>{product.category}</p>
              <div>
                <h1 className={ui.title}>{product.name}</h1>
                {product.en && (
                  <p className={styles.english} dir="ltr">
                    {product.en}
                  </p>
                )}
              </div>
              {product.description && <p className={`${ui.description} whitespace-pre-line`}>{product.description}</p>}
              <p className={styles.price}>{money(product.price)}</p>
              <ProductActions product={product} content={content} />
              <a
                className={ui.textLink}
                href={`https://wa.me/${content.whatsapp.replace(/[^\d]/g, '')}?text=${encodeURIComponent(`${product.name}\n${url}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <Share2 size={17} aria-hidden />
                {content.copy.shareWhatsapp}
              </a>
            </div>
          </div>
        </main>
      </StorefrontShell>
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async ({ params }) => {
  const data = await fetchPublished();
  const product = await fetchProduct(String(params?.id || ''));
  if (!product || !data.content.showShop) return { notFound: true };
  return { props: { data, product, origin: siteUrl() } };
};
