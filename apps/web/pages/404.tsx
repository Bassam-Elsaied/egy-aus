import Head from 'next/head';
import { useEffect, useState } from 'react';
import { StorefrontShell } from '@/components/layouts/storefront-shell';
import { NotFoundScene } from '@/components/store/not-found-scene';
import { fetchPublished } from '@/lib/api';
import type { SiteContent } from '@/lib/types';

const fallbackContent: SiteContent = {
  brand: 'المصرية الأسترالية',
  tagline: 'للأسمدة والمخصبات',
  logo: '/logo.webp',
  headline: 'تغذية النبات',
  accent: 'تبدأ من الأرض',
  intro: '',
  heroImage: '/fields.webp',
  heroVideo: '',
  heroPoster: '',
  heroButton: 'تصفّح المتجر',
  shopTitle: 'المركبات الزراعية',
  aboutTitle: 'عن الشركة',
  about: '',
  phone: '+201114655541',
  email: 'm.elshazly@egy-aus.com',
  address: '',
  whatsapp: '',
  doctorTitle: 'شخّص نباتك من صورة',
  doctorIntro: '',
  doctorButton: 'ابدأ تشخيص النبات',
  careersTitle: '',
  careersIntro: '',
  careersButton: '',
  servicesTitle: '',
  servicesIntro: '',
  servicesButton: '',
  consultTitle: '',
  consultIntro: '',
  consultButton: '',
  footer: 'المصرية الأسترالية للأسمدة والمخصبات',
  showShop: true,
  showAbout: true,
  showDoctor: true,
  showCareers: true,
  showServices: true,
  showConsult: true,
  tool: '',
  seoTitle: '',
  seoDescription: '',
  copy: {
    navHome: 'الرئيسية',
    navShop: 'المتجر',
    navAbout: 'عن الشركة',
    navDoctor: 'تشخيص النبات',
    navCareers: 'الوظائف',
    navServices: 'الخدمات',
    navConsult: 'الاستشارة',
    navMenu: 'القائمة',
    cartOpen: 'طلباتي',
    backHome: 'العودة للموقع',
  },
  blocks: [],
  products: [],
};

export default function NotFoundPage() {
  const [content, setContent] = useState(fallbackContent);

  useEffect(() => {
    let active = true;
    fetchPublished()
      .then((data) => {
        if (active) setContent(data.content);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const title = `الصفحة غير موجودة | ${content.brand}`;

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content="الصفحة المطلوبة غير موجودة على موقع المصرية الأسترالية للأسمدة والمخصبات." />
        <meta name="robots" content="noindex" />
      </Head>
      <StorefrontShell content={content}>
        <NotFoundScene content={content} />
      </StorefrontShell>
    </>
  );
}
