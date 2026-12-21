import type { SiteContent } from './types';

export const titleTarget = 60;
export const descriptionTarget = 160;

export function homeSeo(content: SiteContent) {
  return {
    title: content.seoTitle.trim() || `${content.brand} ${content.tagline}`,
    description: content.seoDescription.trim() || content.intro,
  };
}

export function shorten(text: string, limit: number) {
  if (text.length <= limit) return text;
  const part = text.slice(0, limit - 1);
  return `${part.replace(/\s+\S*$/, '').trimEnd()}…`;
}

export function suggestHomeSeo(content: SiteContent) {
  const name = `${content.brand} ${content.tagline}`.trim();
  const headline = content.headline.trim();
  const title = `${name} | ${headline}`;
  const categories = content.showShop
    ? [...new Set(content.products.filter((product) => !product.hidden).map((product) => product.category.trim()).filter(Boolean))]
    : [];
  const intro = content.intro.trim().replace(/\s+/g, ' ');
  let description = /[.!؟…]$/.test(intro) ? intro : `${intro}.`;
  for (let count = Math.min(categories.length, 3); count > 0; count--) {
    const extended = `${description} من فئات منتجات ${content.brand}: ${categories.slice(0, count).join('، ')}.`;
    if (extended.length <= descriptionTarget) {
      description = extended;
      break;
    }
  }
  return {
    seoTitle: headline && !name.includes(headline) && title.length <= titleTarget ? title : shorten(name, titleTarget),
    seoDescription: shorten(description, descriptionTarget),
  };
}
