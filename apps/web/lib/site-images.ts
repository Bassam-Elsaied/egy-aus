import type { SiteContent } from './types';
import { mediaSrc } from './utils';

// Only overrides are stored in the existing, versioned content document.
export const pageImages = {
  logo: ['شعار الموقع', '/logo.webp', 'مربّع'],
  heroImage: ['الغلاف الرئيسي', '/alpine-fields.webp', 'أفقي · 16:10'],
  shopTile: ['بطاقة المتجر', '/hero-harvest.webp', 'أفقي · 5:3'],
  doctorTile: ['بطاقة التشخيص', '/hero-crops.webp', 'أفقي · 5:3'],
  aboutTile: ['بطاقة الشركة', '/hero-seedlings.webp', 'أفقي · 5:3'],
  doctor: ['قسم تشخيص النبات', '/leaf-detail.webp', 'مربّع'],
  about: ['قسم عن الشركة', '/fields.webp', 'رأسي · 3:4'],
  doctorPage: ['صفحة فحص النبات', '/leaf-detail.webp', 'مربّع'],
  services: ['قسم الخدمات', '/hero-wheat.webp', 'مربّع'],
  servicesPage: ['صفحة الخدمات', '/hero-harvest.webp', 'أفقي · 16:10'],
  footer: ['بانوراما التذييل', '/farm-banner.webp', 'عريض · 4:1'],
} as const;

export const entranceImages = {
  grove: ['خلفية الدخلة', '/entrance/grove.webp', 'أفقي · 3:2'],
  canopy: ['طبقة الأشجار', '/entrance/canopy.webp', '3:2'],
  sprig: ['الفروع الجانبية', '/entrance/sprig.webp', '3:4'],
  fern: ['الأوراق العلوية والسفلية', '/entrance/fern.webp', '16:9'],
  splitLeaf: ['الورقة اليسرى', '/entrance/split-leaf.webp', '4:5'],
  monstera: ['الورقة اليمنى', '/entrance/monstera.webp', '5:4'],
} as const;

const imageSlots = { ...pageImages, ...entranceImages };
type ImageSlot = keyof typeof imageSlots;

export function siteImage(content: SiteContent, slot: ImageSlot) {
  if (slot === 'logo') return mediaSrc(content.logo);
  if (slot === 'heroImage') {
    const hero = mediaSrc(content.heroImage);
    // Original imports used fields.webp as the marker for the default cover.
    return hero === '/fields.webp' ? pageImages.heroImage[1] : hero;
  }
  return mediaSrc(content.copy[`image:${slot}`] || imageSlots[slot][1]);
}

export function changeImage(content: SiteContent, slot: ImageSlot, value: string): SiteContent {
  if (slot === 'logo') return { ...content, logo: value || pageImages.logo[1] };
  if (slot === 'heroImage') return { ...content, heroImage: value || '/fields.webp' };
  const copy = { ...content.copy };
  if (value) copy[`image:${slot}`] = value;
  else delete copy[`image:${slot}`];
  return { ...content, copy };
}

export function videoPoster(content: SiteContent) {
  const poster = mediaSrc(content.heroPoster);
  return !poster || poster === '/fields.webp' ? siteImage(content, 'heroImage') : poster;
}
