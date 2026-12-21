import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { publicMediaUrl } from '../content/media-ref';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublic() {
    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    if (!site?.showShop) return [];
    const products = await this.prisma.product.findMany({ where: { hidden: false }, orderBy: { sortOrder: 'asc' } });
    return products.map((product) => this.present(product));
  }

  async getPublic(id: string) {
    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    if (!site?.showShop) throw new NotFoundException('المنتج غير متاح.');
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product || product.hidden) throw new NotFoundException('المنتج غير متاح.');
    return this.present(product);
  }

  private present(product: {
    id: string;
    name: string;
    en: string;
    category: string;
    img: string;
    video: string;
    imageAlt: string;
    price: { toString(): string };
    description: string;
    seoTitle: string;
    seoDescription: string;
  }) {
    return {
      id: product.id,
      name: product.name,
      en: product.en,
      category: product.category,
      img: publicMediaUrl(product.img),
      video: publicMediaUrl(product.video),
      imageAlt: product.imageAlt || product.name,
      price: Number(product.price),
      description: product.description,
      seoTitle: product.seoTitle,
      seoDescription: product.seoDescription,
    };
  }
}
