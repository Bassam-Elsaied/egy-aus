import Link from 'next/link';
import { ArrowUpLeft } from 'lucide-react';
import { SiteImage } from '@/components/ui/site-image';
import styles from './service-cards.module.css';

export type ServiceCard = {
  id: string;
  title: string;
  body: string;
  image: string;
  video: string;
};

export function ServiceCards({ items, detailsLabel }: { items: ServiceCard[]; detailsLabel: string }) {
  return (
    <ul className={styles.grid}>
      {items.map((item) => (
        <li key={item.id} className={styles.card}>
          <Link href={`/services/${item.id}`}>
            <div className={styles.media}>
              {item.video ? (
                <video src={item.video} poster={item.image} muted loop playsInline autoPlay preload="metadata" aria-hidden="true" />
              ) : (
                <SiteImage src={item.image} alt="" width={900} height={680} sizes="(max-width: 760px) 100vw, 33vw" />
              )}
              <ArrowUpLeft size={21} aria-hidden />
            </div>
            <p className={styles.kicker}>{detailsLabel}</p>
            <h3>{item.title}</h3>
            <p className={styles.summary}>{item.body}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
