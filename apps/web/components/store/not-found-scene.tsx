import { ArrowRight, ScanLine, ShoppingBag } from 'lucide-react';
import type { SiteContent } from '@/lib/types';
import ui from '@/styles/store.module.css';
import styles from '@/styles/not-found.module.css';

export function NotFoundScene({ content }: { content: SiteContent }) {
  const copy = content.copy;

  return (
    <main className={styles.page}>
      <section className={styles.scene} aria-labelledby="not-found-title">
        <div className={styles.glow} aria-hidden />
        <img className={`${styles.leaf} ${styles.leafA}`} src="/entrance/split-leaf.webp" alt="" />
        <img className={`${styles.leaf} ${styles.leafB}`} src="/entrance/monstera.webp" alt="" />
        <img className={`${styles.leaf} ${styles.leafC}`} src="/entrance/fern.webp" alt="" />
        <img className={`${styles.leaf} ${styles.leafD}`} src="/entrance/sprig.webp" alt="" />

        <div className={styles.content}>
          <div className={styles.digits} aria-hidden>
            <span className={styles.digit}>4</span>
            <span className={styles.zero}>
              <svg className={styles.sprout} viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="56" fill="#10241c" stroke="rgb(213 184 139 / 55%)" strokeWidth="3" />
                <g className={styles.soil}>
                  <ellipse cx="60" cy="96" rx="30" ry="8" fill="#3d2b1b" />
                  <ellipse cx="60" cy="94" rx="22" ry="4.5" fill="#5a3d24" />
                </g>
                <g className={styles.plant}>
                  <path className={styles.stem} d="M60 94 C60 78 59 64 60 42" />
                  <path className={styles.leafLeft} d="M60 68 C46 64 34 52 40 40 C52 46 59 58 60 68Z" />
                  <path className={styles.leafRight} d="M60 58 C74 54 88 42 82 30 C70 36 61 48 60 58Z" />
                  <circle className={styles.bud} cx="60" cy="38" r="4.2" />
                </g>
              </svg>
            </span>
            <span className={styles.digit}>4</span>
          </div>

          <div className={styles.copy}>
            <p className={ui.label}>خطأ 404</p>
            <h1 id="not-found-title" className={ui.title}>
              الصفحة غير موجودة
            </h1>
            <p className={`${ui.description} ${styles.lead}`}>
              الرابط اللي فتحته مش موجود، أو الصفحة اتنقلت لمكان تاني. ارجع للموقع وكمّل من الرئيسية.
            </p>
          </div>

          <div className={styles.actions}>
            <a className={styles.home} href="/">
              <ArrowRight size={18} aria-hidden />
              {copy.backHome || 'العودة للموقع'}
            </a>
            {content.showShop && (
              <a className={styles.shop} href="/#shop">
                <ShoppingBag size={18} aria-hidden />
                {content.heroButton || 'تصفّح المتجر'}
              </a>
            )}
            {content.showDoctor && (
              <a className={styles.doctor} href="/plant-doctor">
                <ScanLine size={18} aria-hidden />
                {copy.navDoctor || 'تشخيص النبات'}
              </a>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
