'use client';

import { motion, MotionConfig } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { MouseEvent, ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Boxes, Briefcase, Handshake, LayoutDashboard, LogOut, MessageCircle, Moon, Package, Settings, ShoppingBag, Sprout, Sun, ArrowUpLeft } from 'lucide-react';
import { adminFetch } from '@/lib/admin';
import { useToast } from '@/components/ui/toast';
import styles from '@/styles/admin.module.css';

const links = [
  { href: '/admin', label: 'نظرة عامة', icon: LayoutDashboard, roles: ['ADMIN', 'CONTENT_EDITOR', 'ORDER_MANAGER'] },
  { href: '/admin/products', label: 'المنتجات', icon: Package, roles: ['ADMIN', 'CONTENT_EDITOR'] },
  { href: '/admin/services', label: 'الخدمات', icon: Handshake, roles: ['ADMIN', 'CONTENT_EDITOR'] },
  { href: '/admin/consult', label: 'الاستشارة', icon: MessageCircle, roles: ['ADMIN', 'CONTENT_EDITOR', 'ORDER_MANAGER'] },
  { href: '/admin/jobs', label: 'التوظيف', icon: Briefcase, roles: ['ADMIN', 'CONTENT_EDITOR'] },
  { href: '/admin/content', label: 'المحتوى', icon: Boxes, roles: ['ADMIN', 'CONTENT_EDITOR'] },
  { href: '/admin/orders', label: 'الطلبات', icon: ShoppingBag, roles: ['ADMIN', 'ORDER_MANAGER'] },
  { href: '/admin/settings', label: 'الإعدادات', icon: Settings, roles: ['ADMIN', 'CONTENT_EDITOR'] },
];

export function AdminShell({ children, role, dirty = false }: { children: ReactNode; role: string; dirty?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [dark, setDark] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const visible = links.filter((link) => link.roles.includes(role));
  const canLeave = () => !dirty || window.confirm('فيه تعديلات لسه ما اتنشرتش. تخرج من غير حفظ؟');

  useLayoutEffect(() => {
    try {
      setDark(localStorage.getItem('admin-theme') === 'dark');
    } catch {
      /* Storage is optional. */
    }
    const current = nav.current?.querySelector<HTMLElement>('[aria-current]');
    if (current && nav.current && nav.current.scrollWidth > nav.current.clientWidth) {
      current.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
    }
  }, [router.pathname]);

  function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
    const apply = () => {
      flushSync(() => setDark(!dark));
      try {
        localStorage.setItem('admin-theme', dark ? 'light' : 'dark');
      } catch {
        /* Private browsing can disable storage. */
      }
    };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();
    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(apply);
    transition.ready
      .then(() => {
        document.documentElement.animate(
          { clipPath: [0, radius].map((r) => `circle(${r}px at ${x}px ${y}px)`) },
          { duration: 560, easing: 'cubic-bezier(.22,.7,.2,1)', pseudoElement: '::view-transition-new(root)' },
        );
      })
      .catch(() => {
        /* A second click can skip the first transition. */
      });
  }

  async function logout() {
    if (!canLeave()) return;
    try {
      await adminFetch('/api/v1/auth/logout', { method: 'POST' });
      await router.replace('/admin/login');
    } catch {
      toast.push('تعذر تسجيل الخروج. حاول مرة تانية.', 'error');
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={styles.shell} data-theme={dark ? 'dark' : 'light'} dir="rtl">
        <header className={styles.topbar}>
          <div className={styles.brand}>
            <span>
              <Sprout size={23} />
            </span>
            <div>
              <strong dir="ltr">EgyAus</strong>
              <small>
                {role === 'CONTENT_EDITOR' ? 'محرر المحتوى' : role === 'ORDER_MANAGER' ? 'مدير الطلبات' : 'لوحة الإدارة'}
              </small>
            </div>
          </div>
          <nav className={styles.nav} aria-label="لوحة الإدارة" ref={nav}>
            {visible.map(({ href, icon: Icon, label }) => {
              const active = router.pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  onNavigate={(event) => {
                    if (active || !canLeave()) event.preventDefault();
                  }}
                >
                  {active && (
                    <motion.span
                      className={styles.pill}
                      layoutId="admin-page"
                      transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                    />
                  )}
                  <Icon size={16} />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className={styles.actions}>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? 'الوضع الفاتح' : 'الوضع الليلي'}
              title={dark ? 'الوضع الفاتح' : 'الوضع الليلي'}
            >
              {dark ? <Sun size={19} /> : <Moon size={18} />}
            </button>
            <button type="button" onClick={logout} aria-label="تسجيل الخروج" title="تسجيل الخروج">
              <LogOut size={18} />
            </button>
            <a href="/" target="_blank" rel="noopener noreferrer" aria-label="عرض الموقع">
              <span>عرض الموقع</span>
              <ArrowUpLeft size={17} />
            </a>
          </div>
        </header>
        <main className={styles.main}>{children}</main>
      </div>
    </MotionConfig>
  );
}
