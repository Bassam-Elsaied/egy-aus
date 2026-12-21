'use client';

import Link from 'next/link';
import { ArrowUpLeft, ChevronDown, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Product, SiteContent } from '@/lib/types';
import { sectionCopy } from '@/lib/section-copy';
import { money } from '@/lib/utils';
import { SiteImage } from '@/components/ui/site-image';
import ui from '@/styles/store.module.css';
import { OrderControl } from './order-control';
import styles from './shop.module.css';

export function Catalog({ content, products }: { content: SiteContent; products: Product[] }) {
  const { copy } = content;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const categories = useMemo(() => [...new Set(products.map((product) => product.category))], [products]);
  const matches = products.filter((product) => {
    const haystack = `${product.name} ${product.en}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase()) && (category === 'all' || product.category === category);
  });

  return (
    <section id="shop" className={styles.shop} aria-labelledby="catalog-title">
      <div className={styles.shopHead}>
        <div>
          <p className={ui.label}>
            {copy.shopEyebrow}
            <span className={styles.results} role="status">
              / {matches.length.toLocaleString('ar-EG')} مركبًا
            </span>
          </p>
          <h2 id="catalog-title" className={`${ui.title} mt-3`}>
            {content.shopTitle}
          </h2>
        </div>
        <div className={styles.filters}>
          <label>
            <Search size={19} aria-hidden />
            <input
              type="search"
              aria-label={copy.searchLabel}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={copy.searchPlaceholder}
            />
          </label>
          <label>
            <select aria-label={copy.filterLabel} value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">{copy.allCategories}</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <ChevronDown size={18} aria-hidden />
          </label>
        </div>
      </div>
      <div className={styles.grid}>
        {matches.map((product) => (
          <article key={product.id} className={styles.card}>
            <Link href={`/products/${product.id}`}>
              <div className={styles.packshot}>
                <SiteImage
                  src={product.img}
                  alt={product.imageAlt || ''}
                  width={475}
                  height={440}
                  sizes="(max-width: 760px) 45vw, (max-width: 1199px) 30vw, 22vw"
                />
                <ArrowUpLeft size={21} aria-hidden />
              </div>
              <p className={styles.category}>{product.category}</p>
              <h3>{product.name}</h3>
              {product.en && (
                <p className={styles.english} dir="ltr">
                  {product.en}
                </p>
              )}
            </Link>
            <div className={styles.priceRow}>
              <strong>{money(product.price)}</strong>
              <OrderControl product={product} copy={copy} />
            </div>
          </article>
        ))}
      </div>
      {!matches.length && (
        <div role="status" className="grid justify-items-center gap-6 py-12 text-center">
          <p className="text-xl">{copy.emptySearch}</p>
          {(query || category !== 'all') && (
            <button
              className={ui.secondary}
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
              }}
            >
              {sectionCopy(content).showAllProducts}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
