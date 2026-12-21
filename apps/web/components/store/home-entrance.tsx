import { useEffect, useState } from 'react';
import { siteImage, type entranceImages } from '@/lib/site-images';
import type { SiteContent } from '@/lib/types';
import styles from './home-entrance.module.css';

export function HomeEntrance({ content }: { content: SiteContent }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!visible) return;
    const dismiss = () => setVisible(false);
    if (location.hash || window.scrollY || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dismiss();
      return;
    }

    // The CSS animation may already have ended before React hydrated.
    const fallback = window.setTimeout(dismiss, 2000);
    const events = ['scroll', 'keydown', 'pointerdown'];
    events.forEach((event) => window.addEventListener(event, dismiss, { passive: true }));
    return () => {
      window.clearTimeout(fallback);
      events.forEach((event) => window.removeEventListener(event, dismiss));
    };
  }, [visible]);

  if (!visible) return null;
  const layer = (slot: keyof typeof entranceImages) => ({
    backgroundImage: `url(${JSON.stringify(siteImage(content, slot))})`,
  });
  return (
    <div
      className={styles.entrance}
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setVisible(false);
      }}
    >
      <div className={styles.grove} style={layer('grove')} />
      <div className={styles.canopy} style={layer('canopy')} />
      <div className={styles.leftBranch} style={layer('sprig')} />
      <div className={styles.rightBranch} style={layer('sprig')} />
      <div className={styles.fern} style={layer('fern')} />
      <div className={styles.lowerFern} style={layer('fern')} />
      <div className={styles.leftLeaf} style={layer('splitLeaf')} />
      <div className={styles.rightLeaf} style={layer('monstera')} />
    </div>
  );
}
