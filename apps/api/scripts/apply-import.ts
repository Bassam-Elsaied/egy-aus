import { Prisma, PrismaClient } from '@prisma/client';
import { defaultCopy } from '../src/copy';
import { ImportSnapshot } from './import-sqlite';

export async function applyImport(snapshot: ImportSnapshot, mode: 'import' | 'initialize' = 'import') {
  const prisma = new PrismaClient();
  try {
    const existing = await prisma.siteContent.findUnique({ where: { id: 1 } });
    if (existing) {
      if (mode === 'initialize') {
        return { status: 'already-initialized', revision: existing.revision };
      }
      const products = await prisma.product.findMany({ orderBy: { sortOrder: 'asc' } });
      const sameIds = products.map((product) => product.id).join(',') === snapshot.content.products.map((product) => product.id).join(',');
      if (sameIds && existing.revision >= snapshot.revision) {
        return { status: 'already-imported', revision: existing.revision, products: products.length };
      }
      throw new Error('Target database already contains different content. Import aborted.');
    }

    const content = snapshot.content;
    await prisma.$transaction(async (tx) => {
      await tx.siteContent.create({
        data: {
          id: 1,
          revision: snapshot.revision,
          brand: content.brand,
          tagline: content.tagline,
          logo: content.logo,
          headline: content.headline,
          accent: content.accent,
          intro: content.intro,
          heroImage: content.heroImage,
          heroButton: content.heroButton,
          shopTitle: content.shopTitle,
          aboutTitle: content.aboutTitle,
          about: content.about,
          phone: content.phone,
          email: content.email,
          address: content.address,
          whatsapp: content.phone,
          doctorTitle: content.doctorTitle,
          doctorIntro: content.doctorIntro,
          doctorButton: content.doctorButton,
          careersTitle: content.careersTitle ?? 'وظيفتك في الزراعة تبدأ هنا',
          careersIntro:
            content.careersIntro ?? 'من المبيعات إلى الإنتاج والجودة: ابحث عن الوظيفة المناسبة وقدّم بسيرتك.',
          careersButton: content.careersButton ?? 'تصفّح الوظائف',
          servicesTitle: content.servicesTitle ?? 'خدمات تغذية النبات من الخلط للتوريد',
          servicesIntro:
            content.servicesIntro ??
            'خلط وتعبئة الأسمدة ومخصبات التربة والمبيدات الزراعية، مع توريد المركبات وتشخيص النبات.',
          servicesButton: content.servicesButton ?? 'تعرّف على الخدمات',
          consultTitle: content.consultTitle ?? 'خبير التغذية على بُعد خطوتين',
          consultIntro: content.consultIntro ?? 'اختار المشكلة، وبعدين طريقة الرد. السعر ووقت التواصل ظاهرين قبل ما تبعت الطلب.',
          consultButton: content.consultButton ?? 'احجز استشارة',
          footer: content.footer,
          showShop: content.showShop,
          showAbout: content.showAbout,
          showDoctor: content.showDoctor,
          showCareers: content.showCareers ?? true,
          showServices: content.showServices ?? true,
          showConsult: content.showConsult ?? true,
          tool: content.tool ?? '',
          copy: defaultCopy,
        },
      });
      await tx.product.createMany({
        data: content.products.map((product, index) => ({
          id: product.id,
          sortOrder: index,
          name: product.name,
          en: product.en,
          category: product.category,
          img: product.img,
          price: new Prisma.Decimal(product.price.toFixed(2)),
          description: product.description,
          hidden: product.hidden,
        })),
      });
      if (content.blocks.length) {
        await tx.contentBlock.createMany({
          data: content.blocks.map((block, index) => ({
            sortOrder: index,
            title: block.title,
            body: block.body,
            url: block.url,
            link: block.link,
          })),
        });
      }
    });

    const imported = await prisma.product.findMany({ orderBy: { sortOrder: 'asc' } });
    for (const [index, product] of snapshot.content.products.entries()) {
      const row = imported[index];
      if (
        !row ||
        row.id !== product.id ||
        row.name !== product.name ||
        row.en !== product.en ||
        row.category !== product.category ||
        row.img !== product.img ||
        Number(row.price) !== product.price ||
        row.description !== product.description ||
        row.hidden !== product.hidden
      ) {
        throw new Error(`Reconciliation failed for product ${product.id}`);
      }
    }
    return { status: 'imported', revision: snapshot.revision, products: imported.length };
  } finally {
    await prisma.$disconnect();
  }
}
