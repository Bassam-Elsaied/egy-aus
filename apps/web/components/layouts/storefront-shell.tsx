'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUp, Menu, ShoppingBag, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ReactNode, useEffect, useState } from 'react';
import { CartProvider, useCart } from '@/components/store/cart-provider';
import { SiteImage } from '@/components/ui/site-image';
import { cairo } from '@/lib/fonts';
import { sectionCopy } from '@/lib/section-copy';
import { siteImage } from '@/lib/site-images';
import type { SiteContent } from '@/lib/types';
import styles from './storefront-shell.module.css';

const CartDrawer = dynamic(() => import('@/components/store/cart-drawer').then((mod) => mod.CartDrawer), { ssr: false });

type NavigationProps = {
  content: SiteContent;
  overHero?: boolean;
  currentSection?: string;
};

function sectionLinks(content: SiteContent) {
  return [
    { id: 'shop', href: '/#shop', label: content.copy.navShop, show: content.showShop },
    { id: 'services', href: '/services', label: content.copy.navServices || sectionCopy(content).navServices, show: content.showServices !== false },
    { id: 'consult', href: '/consult', label: content.copy.navConsult || 'الاستشارة', show: content.showConsult !== false },
    { id: 'careers', href: '/careers', label: content.copy.navCareers, show: content.showCareers },
    { id: 'plant-doctor', href: '/#plant-doctor', label: content.copy.navDoctor, show: content.showDoctor },
    { id: 'about', href: '/#about', label: content.copy.navAbout, show: content.showAbout },
    { id: 'gallery', href: '/#gallery', label: sectionCopy(content).galleryTitle, show: Boolean(content.gallery?.length) },
  ].filter((item) => item.show);
}

function Brand({ content }: { content: SiteContent }) {
  return (
    <Link href="/#home" className={styles.brand} aria-label={`${content.brand} ${content.tagline} – ${content.copy.navHome}`}>
      <SiteImage src={content.logo} alt="" width={36} height={36} className={styles.logo} />
      <span>
        <strong>{content.brand}</strong>
        {content.tagline && <small>{content.tagline}</small>}
      </span>
    </Link>
  );
}

function StoreNavigation({ content, overHero, currentSection }: NavigationProps) {
  const cart = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState(overHero ? 'home' : currentSection);
  const links = sectionLinks(content);

  useEffect(() => {
    if (!overHero) return;
    const sections = document.querySelectorAll<HTMLElement>('#main section[id]');
    const update = () => {
      setScrolled(window.scrollY > 20);
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const marker = Math.max(110, window.innerHeight * 0.25);
      let current = 'home';
      for (const section of sections) {
        const top = section.getBoundingClientRect().top;
        if (!atEnd && top > marker) break;
        current = section.id;
        // The final sections can share a scroll position on tall screens.
        if (atEnd && top >= 0 && location.hash === `#${current}`) break;
      }
      setActive(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('hashchange', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('hashchange', update);
    };
  }, [overHero, content]);

  const navigation = links.map(({ id, href, label }) => (
    <a key={id} href={href} aria-current={active === id ? 'location' : undefined} onClick={() => setMenuOpen(false)}>
      {label}
    </a>
  ));

  return (
    <header className={styles.header} data-over-hero={overHero} data-scrolled={scrolled}>
      <div className={styles.bar}>
        <Brand content={content} />
        <nav className={styles.links} aria-label="التنقل الرئيسي">
          {navigation}
        </nav>
        <div className={styles.actions}>
          {content.showShop && (
            <button type="button" className={styles.cart} onClick={() => cart.setOpen(true)} aria-haspopup="dialog">
              <ShoppingBag size={19} strokeWidth={1.8} aria-hidden />
              <span className="max-sm:sr-only">{content.copy.cartOpen}</span>
              <span className={styles.count} aria-live="polite">
                {cart.count > 0 ? cart.count.toLocaleString('ar-EG') : null}
              </span>
            </button>
          )}
          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger className={styles.toggle} aria-label={content.copy.navMenu}>
              <Menu size={23} aria-hidden />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className={styles.overlay} />
              <Dialog.Content aria-describedby={undefined} className={`${styles.menu} ${cairo.className}`}>
                <div className="flex items-center justify-between">
                  <Dialog.Title className="font-bold">{content.copy.navMenu}</Dialog.Title>
                  <Dialog.Close className={styles.toggle} aria-label="إغلاق القائمة">
                    <X size={21} aria-hidden />
                  </Dialog.Close>
                </div>
                <nav aria-label="التنقل الرئيسي">{navigation}</nav>
                {content.showShop && (
                  <a href="/#shop" className={styles.explore} onClick={() => setMenuOpen(false)}>
                    {content.heroButton}
                  </a>
                )}
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}

function StoreFooter({ content }: { content: SiteContent }) {
  const { developerCredit, backTop } = sectionCopy(content);
  return (
    <footer className={styles.footer}>
      <div className={styles.panorama}>
        <SiteImage src={siteImage(content, 'footer')} alt="" width={2000} height={494} sizes="95vw" />
      </div>
      <div className={styles.columns}>
        <Brand content={content} />
        <nav aria-label="روابط التذييل">
          {sectionLinks(content).map(({ id, href, label }) => (
            <a key={id} href={href}>
              {label}
            </a>
          ))}
        </nav>
        <address dir="ltr">
          {content.phone && <a href={`tel:${content.phone.replace(/[^+0-9]/g, '')}`}>{content.phone}</a>}
          {content.email && <a href={`mailto:${content.email}`}>{content.email}</a>}
        </address>
      </div>
      <div className={styles.credits}>
        <span>© {content.footer}</span>
        <a href="https://ens.eg/ar" target="_blank" rel="noopener noreferrer">
          {developerCredit}
        </a>
        <a href="/#home">
          {backTop} <ArrowUp size={16} aria-hidden />
        </a>
      </div>
    </footer>
  );
}

export function StorefrontShell({ children, ...navigation }: NavigationProps & { children: ReactNode }) {
  const { content } = navigation;
  return (
    <CartProvider products={content.products}>
      <div className={styles.storefront}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:right-3 focus:z-50 focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-ivory"
        >
          تخطي إلى المحتوى
        </a>
        <StoreNavigation {...navigation} />
        <div id="main">{children}</div>
        <StoreFooter content={content} />
      </div>
      {content.showShop && <CartDrawer content={content} products={content.products} />}
    </CartProvider>
  );
}
