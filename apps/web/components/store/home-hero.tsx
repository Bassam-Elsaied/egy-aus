import { Fragment, useEffect, useRef } from 'react';
import { SiteImage } from '@/components/ui/site-image';
import type { SiteContent } from '@/lib/types';
import { pageImages, siteImage, videoPoster } from '@/lib/site-images';
import { mediaSrc } from '@/lib/utils';
import styles from './home-hero.module.css';

export function HomeHero({ content }: { content: SiteContent }) {
  const stage = useRef<HTMLElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const cover = siteImage(content, 'heroImage');
  const defaultLandscape = cover === pageImages.heroImage[1];

  useEffect(() => {
    const root = stage.current!;
    const overlay = shade.current!;
    const update = () => {
      const distance = overlay.offsetHeight;
      if (!distance) return;
      const progress = -root.getBoundingClientRect().top / distance;
      // The reference holds the original exposure through the first 26% of the scroll.
      const opacity = String(Math.min(1, Math.max(0, (progress - 0.26) / 0.74)));
      if (overlay.style.opacity !== opacity) overlay.style.opacity = opacity;
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <section id="home" className={styles.stage} ref={stage} aria-labelledby="home-title">
      <div className={styles.hero}>
        {content.heroVideo ? (
          <video
            className={styles.media}
            controls
            playsInline
            poster={videoPoster(content)}
            preload="none"
          >
            <source src={mediaSrc(content.heroVideo)} />
          </video>
        ) : (
          <SiteImage
            src={cover}
            alt=""
            width={2100}
            height={1344}
            className={defaultLandscape ? `${styles.media} ${styles.landscape}` : styles.media}
            sizes="(orientation: portrait) 155svh, 100vw"
            preload
          />
        )}
        <div className={styles.gradient} />
        <div className={styles.caption}>
          <h1 id="home-title" className={styles.title}>
            {content.headline}{' '}
            <span>{content.accent}</span>
          </h1>
          {content.showShop && (
            <a className={styles.action} href="#shop">
              {content.heroButton}
            </a>
          )}
        </div>
        <div className={styles.shade} ref={shade} />
      </div>
    </section>
  );
}

export function HomeIntro({ content }: { content: SiteContent }) {
  const intro = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = intro.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    element.dataset.pending = '';
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        delete element.dataset.pending;
        // Group by rendered line, so changing the copy or viewport doesn't break the stagger.
        const words = element.querySelectorAll<HTMLSpanElement>('[data-lift]');
        const lines = new Set<number>();
        for (const word of words) {
          lines.add(word.offsetTop);
          word.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], {
            duration: 900,
            delay: (lines.size - 1) * 65,
            easing: 'cubic-bezier(.16, 1, .3, 1)',
            fill: 'backwards',
          });
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(element.querySelector('p')!);
    return () => {
      observer.disconnect();
      delete element.dataset.pending;
    };
  }, []);

  return (
    <div className={styles.intro} ref={intro}>
      <p>
        <span data-lift>
          {content.brand} {content.tagline}
        </span>
      </p>
      <p className={styles.statement}>
        {content.intro.split(/\s+/).map((word, index) => (
          <Fragment key={index}>
            <span>
              <span data-lift>{word}</span>
            </span>{' '}
          </Fragment>
        ))}
      </p>
    </div>
  );
}
