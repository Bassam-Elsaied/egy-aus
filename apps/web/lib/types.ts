export type Product = {
  id: string;
  name: string;
  en: string;
  category: string;
  img: string;
  video: string;
  imageAlt: string;
  price: number;
  description: string;
  hidden?: boolean;
  seoTitle: string;
  seoDescription: string;
};

type Block = {
  id?: string;
  title: string;
  body: string;
  url: string;
  link: string;
  image: string;
  video: string;
  imageAlt: string;
};

export type SiteCopy = Record<string, string>;

export type GalleryItem = { url: string; kind: 'IMAGE' | 'VIDEO'; alt: string };

export type SiteContent = {
  brand: string;
  tagline: string;
  logo: string;
  headline: string;
  accent: string;
  intro: string;
  heroImage: string;
  heroVideo: string;
  heroPoster: string;
  heroButton: string;
  shopTitle: string;
  aboutTitle: string;
  about: string;
  phone: string;
  email: string;
  address: string;
  whatsapp: string;
  doctorTitle: string;
  doctorIntro: string;
  doctorButton: string;
  footer: string;
  showShop: boolean;
  showAbout: boolean;
  showDoctor: boolean;
  tool: string;
  seoTitle: string;
  seoDescription: string;
  copy: SiteCopy;
  gallery?: GalleryItem[];
  blocks: Block[];
  products: Product[];
};

export type Published = { revision: number; content: SiteContent };

export type Order = {
  id: string;
  number: string;
  status: 'NEW' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
  customerName: string;
  phone: string;
  address: string;
  notes: string;
  total: number;
  createdAt: string;
  whatsapp?: string;
  items: Array<{ productId: string; name: string; en: string; quantity: number; unitPrice: number; lineTotal: number }>;
};
