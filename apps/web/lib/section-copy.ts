import type { SiteContent } from './types';

// Older sites inherit section labels until an editor overrides them.
export function sectionCopy({ copy, shopTitle, aboutTitle }: SiteContent) {
  return {
    showEntrance: copy.showEntrance !== 'false',
    shopTileTitle: copy.shopTileTitle || shopTitle,
    doctorTileTitle: copy.doctorTileTitle || copy.navDoctor,
    aboutTileTitle: copy.aboutTileTitle || aboutTitle,
    galleryTitle: copy.galleryTitle || 'جالري',
    galleryMore: copy.galleryMore || 'عرض المزيد',
    developerCredit: copy.developerCredit || 'تم تطوير الموقع بواسطة ENS',
    backTop: copy.backTop || 'أعلى الصفحة',
    showAllProducts: copy.showAllProducts || 'عرض كل المركبات',
  };
}
