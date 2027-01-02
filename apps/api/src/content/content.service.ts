import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { defaultCopy, SiteCopy } from '../copy';
import { contentMediaIds, isHttpsOrEmpty, isImageRef, isVideoRef, publicMediaUrl, validPageImages, validServiceMedia } from './media-ref';
import { resolveServices, validServices } from './services';

const text = (value: unknown, max: number, required = true) =>
  typeof value === 'string' && value.length <= max && (!required || value.trim().length > 0);

@Injectable()
export class ContentService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublished() {
    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    if (!site) throw new NotFoundException('المحتوى غير متاح.');
    const [products, blocks, gallery] = await Promise.all([
      this.prisma.product.findMany({
        where: site.showShop ? { hidden: false } : { id: '__none__' },
        orderBy: { sortOrder: 'asc' },
      }),
      this.prisma.contentBlock.findMany({ orderBy: { sortOrder: 'asc' } }),
      this.prisma.mediaAsset.findMany({
        where: { inGallery: true },
        select: { id: true, kind: true, alt: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    ]);
    const published = this.serialize(site, products, blocks, false);
    return {
      revision: published.revision,
      content: {
        ...published.content,
        gallery: gallery.map(({ id, kind, alt }) => ({ url: `/api/v1/media/${id}`, kind, alt })),
      },
    };
  }

  async getAdmin() {
    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    if (!site) throw new NotFoundException('المحتوى غير متاح.');
    const products = await this.prisma.product.findMany({ orderBy: { sortOrder: 'asc' } });
    const blocks = await this.prisma.contentBlock.findMany({ orderBy: { sortOrder: 'asc' } });
    return this.serialize(site, products, blocks, true);
  }

  async publish(revision: number, payload: Record<string, unknown>) {
    payload.consultTitle = payload.consultTitle ?? 'خبير التغذية على بُعد خطوتين';
    payload.consultIntro = payload.consultIntro ?? 'اختار المشكلة، وبعدين طريقة الرد. السعر ووقت التواصل ظاهرين قبل ما تبعت الطلب.';
    payload.consultButton = payload.consultButton ?? 'احجز استشارة';
    this.assertPayload(payload);
    const current = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    if (!current) throw new NotFoundException('المحتوى غير متاح.');
    if (current.revision !== revision) throw new ConflictException('تم حفظ تعديل أحدث. حدّث الصفحة قبل إعادة المحاولة.');

    const products = payload.products as Array<Record<string, unknown>>;
    const blocks = (payload.blocks as Array<Record<string, unknown>>) ?? [];
    const copy = { ...defaultCopy, ...((payload.copy as Record<string, string>) ?? {}) };

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.siteContent.updateMany({
        where: { id: 1, revision },
        data: {
          revision: revision + 1,
          brand: String(payload.brand).trim(),
          tagline: String(payload.tagline).trim(),
          logo: String(payload.logo).trim(),
          headline: String(payload.headline).trim(),
          accent: String(payload.accent).trim(),
          intro: String(payload.intro).trim(),
          heroImage: String(payload.heroImage).trim(),
          heroVideo: String(payload.heroVideo ?? '').trim(),
          heroPoster: String(payload.heroPoster ?? '').trim(),
          heroButton: String(payload.heroButton).trim(),
          shopTitle: String(payload.shopTitle).trim(),
          aboutTitle: String(payload.aboutTitle).trim(),
          about: String(payload.about).trim(),
          phone: String(payload.phone).trim(),
          email: String(payload.email).trim(),
          address: String(payload.address ?? '').trim(),
          whatsapp: String(payload.whatsapp).trim(),
          doctorTitle: String(payload.doctorTitle).trim(),
          doctorIntro: String(payload.doctorIntro).trim(),
          doctorButton: String(payload.doctorButton).trim(),
          careersTitle: String(payload.careersTitle).trim(),
          careersIntro: String(payload.careersIntro).trim(),
          careersButton: String(payload.careersButton).trim(),
          servicesTitle: String(payload.servicesTitle).trim(),
          servicesIntro: String(payload.servicesIntro).trim(),
          servicesButton: String(payload.servicesButton).trim(),
          consultTitle: String(payload.consultTitle ?? current.consultTitle).trim(),
          consultIntro: String(payload.consultIntro ?? current.consultIntro).trim(),
          consultButton: String(payload.consultButton ?? current.consultButton).trim(),
          footer: String(payload.footer).trim(),
          showShop: Boolean(payload.showShop),
          showAbout: Boolean(payload.showAbout),
          showDoctor: Boolean(payload.showDoctor),
          showCareers: Boolean(payload.showCareers),
          showServices: Boolean(payload.showServices),
          showConsult: payload.showConsult === undefined ? current.showConsult : Boolean(payload.showConsult),
          services:
            payload.services === undefined
              ? current.services ?? undefined
              : (resolveServices(payload.services, copy) as Prisma.InputJsonValue),
          tool: String(payload.tool ?? '').trim(),
          seoTitle: String(payload.seoTitle ?? '').trim(),
          seoDescription: String(payload.seoDescription ?? '').trim(),
          copy,
        },
      });
      if (updated.count !== 1) throw new ConflictException('تم حفظ تعديل أحدث. حدّث الصفحة قبل إعادة المحاولة.');

      // A different editor may have removed a draft's upload since it was selected.
      const ids = contentMediaIds(payload, products, blocks);
      if (ids.length && await tx.mediaAsset.count({ where: { id: { in: ids } } }) !== ids.length) {
        throw new ConflictException('فيه ملف اتحذف من مكتبة الوسائط. اختار بديل قبل النشر.');
      }

      const keep = products.map((product) => String(product.id));
      await tx.product.deleteMany({ where: { id: { notIn: keep } } });
      for (const [index, product] of products.entries()) {
        const data = {
          sortOrder: index,
          name: String(product.name).trim(),
          en: String(product.en ?? '').trim(),
          category: String(product.category).trim(),
          img: String(product.img).trim(),
          video: String(product.video ?? '').trim(),
          imageAlt: String(product.imageAlt ?? '').trim(),
          price: new Prisma.Decimal(Number(product.price).toFixed(2)),
          description: String(product.description ?? ''),
          hidden: Boolean(product.hidden),
          seoTitle: String(product.seoTitle ?? '').trim(),
          seoDescription: String(product.seoDescription ?? '').trim(),
        };
        await tx.product.upsert({
          where: { id: String(product.id) },
          create: { id: String(product.id), ...data },
          update: data,
        });
      }

      await tx.contentBlock.deleteMany();
      if (blocks.length) {
        await tx.contentBlock.createMany({
          data: blocks.map((block, index) => ({
            sortOrder: index,
            title: String(block.title).trim(),
            body: String(block.body).trim(),
            url: String(block.url ?? '').trim(),
            link: String(block.link ?? '').trim(),
            image: String(block.image ?? '').trim(),
            video: String(block.video ?? '').trim(),
            imageAlt: String(block.imageAlt ?? '').trim(),
          })),
        });
      }
    });

    return { revision: revision + 1 };
  }

  private serialize(
    site: Prisma.SiteContentGetPayload<object>,
    products: Prisma.ProductGetPayload<object>[],
    blocks: Prisma.ContentBlockGetPayload<object>[],
    admin: boolean,
  ) {
    const copy = { ...defaultCopy, ...((site.copy as Partial<SiteCopy>) ?? {}) };
    return {
      revision: site.revision,
      content: {
        brand: site.brand,
        tagline: site.tagline,
        logo: publicMediaUrl(site.logo),
        headline: site.headline,
        accent: site.accent,
        intro: site.intro,
        heroImage: publicMediaUrl(site.heroImage),
        heroVideo: publicMediaUrl(site.heroVideo),
        heroPoster: publicMediaUrl(site.heroPoster || (admin ? '' : site.heroImage)),
        heroButton: site.heroButton,
        shopTitle: site.shopTitle,
        aboutTitle: site.aboutTitle,
        about: site.about,
        phone: site.phone,
        email: site.email,
        address: site.address,
        whatsapp: site.whatsapp,
        doctorTitle: site.doctorTitle,
        doctorIntro: site.doctorIntro,
        doctorButton: site.doctorButton,
        careersTitle: site.careersTitle,
        careersIntro: site.careersIntro,
        careersButton: site.careersButton,
        servicesTitle: site.servicesTitle,
        servicesIntro: site.servicesIntro,
        servicesButton: site.servicesButton,
        consultTitle: site.consultTitle,
        consultIntro: site.consultIntro,
        consultButton: site.consultButton,
        footer: site.footer,
        showShop: site.showShop,
        showAbout: site.showAbout,
        showDoctor: site.showDoctor,
        showCareers: site.showCareers,
        showServices: site.showServices,
        showConsult: site.showConsult,
        services: resolveServices(site.services, copy)
          .filter((service) => admin || !service.hidden)
          .map((service) => ({
            ...service,
            image: publicMediaUrl(service.image),
            video: publicMediaUrl(service.video),
            hidden: admin ? service.hidden : undefined,
          })),
        tool: site.tool,
        seoTitle: site.seoTitle,
        seoDescription: site.seoDescription,
        copy,
        blocks: blocks.map((block) => ({
          id: block.id,
          title: block.title,
          body: block.body,
          url: block.url,
          link: block.link,
          image: publicMediaUrl(block.image),
          video: publicMediaUrl(block.video),
          imageAlt: block.imageAlt,
        })),
        products: products.map((product) => ({
          id: product.id,
          name: product.name,
          en: product.en,
          category: product.category,
          img: publicMediaUrl(product.img),
          video: publicMediaUrl(product.video),
          imageAlt: product.imageAlt || product.name,
          price: Number(product.price),
          description: product.description,
          hidden: admin ? product.hidden : undefined,
          seoTitle: product.seoTitle,
          seoDescription: product.seoDescription,
        })),
      },
    };
  }

  private assertPayload(payload: Record<string, unknown>) {
    const required = [
      'brand',
      'tagline',
      'logo',
      'headline',
      'accent',
      'intro',
      'heroImage',
      'heroButton',
      'shopTitle',
      'aboutTitle',
      'about',
      'phone',
      'email',
      'whatsapp',
      'doctorTitle',
      'doctorIntro',
      'doctorButton',
      'careersTitle',
      'careersIntro',
      'careersButton',
      'servicesTitle',
      'servicesIntro',
      'servicesButton',
      'consultTitle',
      'consultIntro',
      'consultButton',
      'footer',
    ];
    for (const key of required) {
      if (
        !text(
          payload[key],
          key === 'about'
            ? 2500
            : key === 'intro' || key === 'doctorIntro' || key === 'careersIntro' || key === 'servicesIntro' || key === 'consultIntro'
              ? 600
              : 1200,
        )
      ) {
        throw new BadRequestException('راجع بيانات المحتوى.');
      }
    }
    if (!validPageImages(payload.copy) || !validServiceMedia(payload.copy) || !isImageRef(String(payload.logo)) || !isImageRef(String(payload.heroImage))) {
      throw new BadRequestException('راجع روابط الصور.');
    }
    if (!validServices(payload.services)) throw new BadRequestException('راجع بيانات الخدمات.');
    if (Array.isArray(payload.services)) {
      for (const service of payload.services as Array<Record<string, unknown>>) {
        if (!isImageRef(String(service.image ?? '')) || !isVideoRef(String(service.video ?? ''))) {
          throw new BadRequestException('راجع وسائط الخدمة.');
        }
      }
    }
    if (payload.heroPoster && !isImageRef(String(payload.heroPoster))) throw new BadRequestException('راجع صورة غلاف الفيديو.');
    if (!isVideoRef(String(payload.heroVideo ?? ''))) throw new BadRequestException('راجع رابط الفيديو.');
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(String(payload.email))) {
      throw new BadRequestException('البريد الإلكتروني غير صالح.');
    }
    if (!/^\+?[0-9 ()-]{6,28}$/.test(String(payload.phone)) || !/^\+?[0-9 ()-]{6,28}$/.test(String(payload.whatsapp))) {
      throw new BadRequestException('رقم الهاتف غير صالح.');
    }
    if (payload.tool && !isHttpsOrEmpty(String(payload.tool))) throw new BadRequestException('رابط الأداة غير صالح.');
    if (!Array.isArray(payload.products) || payload.products.length > 120) throw new BadRequestException('راجع المنتجات.');
    const ids = new Set<string>();
    for (const product of payload.products as Array<Record<string, unknown>>) {
      if (!product || typeof product.id !== 'string' || !/^[a-z0-9-]{1,48}$/.test(product.id) || ids.has(product.id)) {
        throw new BadRequestException('معرّف المنتج غير صالح.');
      }
      ids.add(product.id);
      if (!text(product.name, 140) || typeof product.en !== 'string' || product.en.length > 140 || !text(product.category, 100)) {
        throw new BadRequestException('راجع بيانات المنتج.');
      }
      if (!isImageRef(String(product.img)) || !isVideoRef(String(product.video ?? ''))) {
        throw new BadRequestException('راجع وسائط المنتج.');
      }
      const price = Number(product.price);
      if (!Number.isFinite(price) || price < 0 || price > 10000000) throw new BadRequestException('السعر غير صالح.');
      if (product.description !== undefined && (typeof product.description !== 'string' || product.description.length > 500)) {
        throw new BadRequestException('وصف المنتج طويل جدًا.');
      }
    }
    if (payload.blocks !== undefined) {
      if (!Array.isArray(payload.blocks) || payload.blocks.length > 24) throw new BadRequestException('راجع الأقسام الإضافية.');
      for (const block of payload.blocks as Array<Record<string, unknown>>) {
        if (!text(block.title, 120) || !text(block.body, 2200) || typeof block.link !== 'string' || block.link.length > 80) {
          throw new BadRequestException('راجع الأقسام الإضافية.');
        }
        if (!isHttpsOrEmpty(String(block.url ?? ''))) throw new BadRequestException('رابط القسم غير صالح.');
        if (block.image && !isImageRef(String(block.image))) throw new BadRequestException('صورة القسم غير صالحة.');
        if (!isVideoRef(String(block.video ?? ''))) throw new BadRequestException('فيديو القسم غير صالح.');
      }
    }
  }
}
