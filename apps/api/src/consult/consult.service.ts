import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConsultStatus, Prisma, Role } from '@prisma/client';
import { canEditContent, canManageOrders } from '../auth/roles';
import { isImageRef, publicMediaUrl } from '../content/media-ref';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertCategoryDto, UpsertExpertDto, UpsertPackageDto } from './consult.dto';

const PHOTO_LIMIT = 8 * 1024 * 1024;

function detectImage(buffer: Buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', ext: 'jpg' };
  }
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mimeType: 'image/png', ext: 'png' };
  }
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') {
    return { mimeType: 'image/webp', ext: 'webp' };
  }
  return null;
}

@Injectable()
export class ConsultService {
  constructor(private readonly prisma: PrismaService) {}

  private photosDir() {
    const dir = path.join(process.env.MEDIA_ROOT || path.join(process.cwd(), 'media'), 'consult');
    mkdirSync(dir, { recursive: true });
    return dir;
  }

  async catalog() {
    const site = await this.requireVisible();
    const [categories, packages, experts] = await Promise.all([
      this.prisma.consultCategory.findMany({ where: { hidden: false }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] }),
      this.prisma.consultPackage.findMany({ where: { hidden: false }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] }),
      this.prisma.consultExpert.findMany({ where: { hidden: false }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] }),
    ]);
    return {
      title: site.consultTitle,
      intro: site.consultIntro,
      button: site.consultButton,
      categories: categories.map((item) => this.presentCategory(item)),
      packages: packages.map((item) => this.presentPackage(item)),
      experts: experts.map((item) => this.presentExpert(item)),
    };
  }

  async createRequest(
    dto: {
      customerName: string;
      phone: string;
      location: string;
      crop?: string;
      notes?: string;
      categoryId: string;
      packageId: string;
      expertId?: string;
      idempotencyKey: string;
    },
    file?: { originalname: string; buffer: Buffer; size: number },
  ) {
    const existing = await this.prisma.consultRequest.findUnique({ where: { idempotencyKey: dto.idempotencyKey } });
    if (existing) return this.presentRequest(existing);

    await this.requireVisible();

    const customerName = dto.customerName.trim();
    const phone = dto.phone.trim();
    const location = dto.location.trim();
    const crop = (dto.crop ?? '').trim();
    const notes = (dto.notes ?? '').trim();
    const idempotencyKey = dto.idempotencyKey.trim();

    if (customerName.length < 2 || customerName.length > 120) throw new BadRequestException('الاسم غير صالح.');
    if (!/^\+?[0-9 ()-]{6,28}$/.test(phone)) throw new BadRequestException('رقم الهاتف غير صالح.');
    if (location.length < 2 || location.length > 200) throw new BadRequestException('المكان غير صالح.');
    if (crop.length > 80) throw new BadRequestException('اسم المحصول طويل جدًا.');
    if (notes.length > 1500) throw new BadRequestException('وصف المشكلة طويل جدًا.');
    if (idempotencyKey.length < 8 || idempotencyKey.length > 80) throw new BadRequestException('تعذر حفظ الطلب.');

    const [category, pack, expert] = await Promise.all([
      this.prisma.consultCategory.findUnique({ where: { id: dto.categoryId } }),
      this.prisma.consultPackage.findUnique({ where: { id: dto.packageId } }),
      dto.expertId ? this.prisma.consultExpert.findUnique({ where: { id: dto.expertId } }) : Promise.resolve(null),
    ]);
    if (!category || category.hidden) throw new BadRequestException('اختار مجال المشكلة.');
    if (!pack || pack.hidden) throw new BadRequestException('اختار نوع الاستشارة.');
    if (dto.expertId && (!expert || expert.hidden)) throw new BadRequestException('الخبير المختار غير متاح.');

    let photoFilename = '';
    let photoOriginalName = '';
    let photoMimeType = '';
    let photoSize = 0;
    if (file?.buffer?.length) {
      if (file.buffer.length > PHOTO_LIMIT) throw new BadRequestException('حجم الصورة أكبر من 8 ميجا.');
      const detected = detectImage(file.buffer);
      if (!detected) throw new BadRequestException('الصورة لازم تكون JPG أو PNG أو WebP.');
      photoFilename = `${randomBytes(16).toString('hex')}.${detected.ext}`;
      photoOriginalName = this.safePhotoName(file.originalname, detected.ext);
      photoMimeType = detected.mimeType;
      photoSize = file.buffer.length;
      writeFileSync(path.join(this.photosDir(), photoFilename), file.buffer);
    } else if (pack.requiresPhoto) {
      throw new BadRequestException('ارفع صورة للمشكلة مع نوع الاستشارة ده.');
    }

    const number = `CS-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(Math.random() * 9000 + 1000)}`;
    try {
      const request = await this.prisma.consultRequest.create({
        data: {
          number,
          customerName,
          phone,
          location,
          crop,
          notes,
          categoryId: category.id,
          categoryTitle: category.title,
          packageId: pack.id,
          packageTitle: pack.title,
          packagePrice: pack.price,
          expertId: expert?.id ?? '',
          expertName: expert?.name ?? '',
          photoFilename,
          photoOriginalName,
          photoMimeType,
          photoSize,
          idempotencyKey,
        },
      });
      return this.presentRequest(request);
    } catch (error) {
      if (photoFilename) await rm(path.join(this.photosDir(), photoFilename), { force: true });
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const again = await this.prisma.consultRequest.findUnique({ where: { idempotencyKey } });
        if (again) return this.presentRequest(again);
      }
      throw error;
    }
  }

  async listAdmin(role: Role) {
    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    const [categories, packages, experts, requests] = await Promise.all([
      canEditContent(role)
        ? this.prisma.consultCategory.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] })
        : Promise.resolve([]),
      canEditContent(role)
        ? this.prisma.consultPackage.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] })
        : Promise.resolve([]),
      canEditContent(role)
        ? this.prisma.consultExpert.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] })
        : Promise.resolve([]),
      canManageOrders(role)
        ? this.prisma.consultRequest.findMany({ orderBy: { createdAt: 'desc' } })
        : Promise.resolve([]),
    ]);
    return {
      showConsult: Boolean(site?.showConsult),
      categories: categories.map((item) => this.presentCategory(item, true)),
      packages: packages.map((item) => this.presentPackage(item, true)),
      experts: experts.map((item) => this.presentExpert(item, true)),
      requests: requests.map((item) => this.presentRequest(item, true)),
    };
  }

  async setPageVisibility(showConsult: boolean) {
    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    if (!site) throw new NotFoundException('المحتوى غير متاح.');
    await this.prisma.siteContent.update({
      where: { id: 1 },
      data: { showConsult, revision: { increment: 1 } },
    });
    return { showConsult };
  }

  async createCategory(dto: UpsertCategoryDto) {
    const max = await this.prisma.consultCategory.aggregate({ _max: { sortOrder: true } });
    const item = await this.prisma.consultCategory.create({
      data: { ...this.categoryData(dto), sortOrder: (max._max.sortOrder ?? -1) + 1 },
    });
    return this.presentCategory(item, true);
  }

  async updateCategory(id: string, dto: UpsertCategoryDto) {
    await this.requireCategory(id);
    const item = await this.prisma.consultCategory.update({ where: { id }, data: this.categoryData(dto) });
    return this.presentCategory(item, true);
  }

  async setCategoryHidden(id: string, hidden: boolean) {
    await this.requireCategory(id);
    const item = await this.prisma.consultCategory.update({ where: { id }, data: { hidden } });
    return this.presentCategory(item, true);
  }

  async removeCategory(id: string) {
    await this.requireCategory(id);
    await this.prisma.consultCategory.delete({ where: { id } });
    return { id };
  }

  async createPackage(dto: UpsertPackageDto) {
    const max = await this.prisma.consultPackage.aggregate({ _max: { sortOrder: true } });
    const item = await this.prisma.consultPackage.create({
      data: { ...this.packageData(dto), sortOrder: (max._max.sortOrder ?? -1) + 1 },
    });
    return this.presentPackage(item, true);
  }

  async updatePackage(id: string, dto: UpsertPackageDto) {
    await this.requirePackage(id);
    const item = await this.prisma.consultPackage.update({ where: { id }, data: this.packageData(dto) });
    return this.presentPackage(item, true);
  }

  async setPackageHidden(id: string, hidden: boolean) {
    await this.requirePackage(id);
    const item = await this.prisma.consultPackage.update({ where: { id }, data: { hidden } });
    return this.presentPackage(item, true);
  }

  async removePackage(id: string) {
    await this.requirePackage(id);
    await this.prisma.consultPackage.delete({ where: { id } });
    return { id };
  }

  async createExpert(dto: UpsertExpertDto) {
    const max = await this.prisma.consultExpert.aggregate({ _max: { sortOrder: true } });
    const item = await this.prisma.consultExpert.create({
      data: { ...this.expertData(dto), sortOrder: (max._max.sortOrder ?? -1) + 1 },
    });
    return this.presentExpert(item, true);
  }

  async updateExpert(id: string, dto: UpsertExpertDto) {
    await this.requireExpert(id);
    const item = await this.prisma.consultExpert.update({ where: { id }, data: this.expertData(dto) });
    return this.presentExpert(item, true);
  }

  async setExpertHidden(id: string, hidden: boolean) {
    await this.requireExpert(id);
    const item = await this.prisma.consultExpert.update({ where: { id }, data: { hidden } });
    return this.presentExpert(item, true);
  }

  async removeExpert(id: string) {
    await this.requireExpert(id);
    await this.prisma.consultExpert.delete({ where: { id } });
    return { id };
  }

  async listRequests(status?: ConsultStatus) {
    const requests = await this.prisma.consultRequest.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
    });
    return requests.map((item) => this.presentRequest(item, true));
  }

  async updateRequestStatus(id: string, status: ConsultStatus) {
    const existing = await this.prisma.consultRequest.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('طلب الاستشارة غير موجود.');
    const updated = await this.prisma.consultRequest.update({ where: { id }, data: { status } });
    return this.presentRequest(updated, true);
  }

  async removeRequest(id: string) {
    const existing = await this.prisma.consultRequest.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('طلب الاستشارة غير موجود.');
    await this.prisma.consultRequest.delete({ where: { id } });
    if (existing.photoFilename) await rm(path.join(this.photosDir(), existing.photoFilename), { force: true });
    return { id };
  }

  async openPhoto(id: string) {
    const request = await this.prisma.consultRequest.findUnique({ where: { id } });
    if (!request?.photoFilename) throw new NotFoundException('الصورة غير موجودة.');
    const file = path.join(this.photosDir(), request.photoFilename);
    if (!existsSync(file)) throw new NotFoundException('الصورة غير موجودة.');
    return {
      stream: createReadStream(file),
      mimeType: request.photoMimeType || 'image/jpeg',
      size: request.photoSize,
      originalName: request.photoOriginalName || 'consult.jpg',
    };
  }

  async mediaIds() {
    const [categories, experts] = await Promise.all([
      this.prisma.consultCategory.findMany({ select: { image: true } }),
      this.prisma.consultExpert.findMany({ select: { image: true } }),
    ]);
    const ids = new Set<string>();
    for (const ref of [...categories, ...experts].map((item) => item.image)) {
      if (ref.startsWith('/api/v1/media/')) ids.add(ref.slice('/api/v1/media/'.length));
    }
    return [...ids];
  }

  private async requireVisible() {
    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    if (!site?.showConsult) throw new NotFoundException('صفحة الاستشارة غير متاحة.');
    return site;
  }

  private async requireCategory(id: string) {
    const item = await this.prisma.consultCategory.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('المجال غير موجود.');
    return item;
  }

  private async requirePackage(id: string) {
    const item = await this.prisma.consultPackage.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('الباقة غير موجودة.');
    return item;
  }

  private async requireExpert(id: string) {
    const item = await this.prisma.consultExpert.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('الخبير غير موجود.');
    return item;
  }

  private categoryData(dto: UpsertCategoryDto) {
    const image = (dto.image ?? '').trim();
    if (image && !isImageRef(image)) throw new BadRequestException('صورة المجال غير صالحة.');
    return {
      title: dto.title.trim(),
      body: dto.body.trim(),
      image,
      hidden: dto.hidden ?? false,
    };
  }

  private packageData(dto: UpsertPackageDto) {
    return {
      title: dto.title.trim(),
      body: dto.body.trim(),
      duration: (dto.duration ?? '').trim(),
      price: new Prisma.Decimal(Number(dto.price).toFixed(2)),
      requiresPhoto: dto.requiresPhoto ?? false,
      hidden: dto.hidden ?? false,
    };
  }

  private expertData(dto: UpsertExpertDto) {
    const image = (dto.image ?? '').trim();
    if (image && !isImageRef(image)) throw new BadRequestException('صورة الخبير غير صالحة.');
    return {
      name: dto.name.trim(),
      title: dto.title.trim(),
      specialty: dto.specialty.trim(),
      years: dto.years,
      image,
      available: dto.available ?? true,
      hidden: dto.hidden ?? false,
    };
  }

  private safePhotoName(name: string, ext: string) {
    const base = path.basename(name || `photo.${ext}`).replace(/[^\w.\u0600-\u06FF-]+/g, '_').slice(0, 120);
    return base.toLowerCase().endsWith(`.${ext}`) ? base : `${base || 'photo'}.${ext}`;
  }

  private presentCategory(
    item: { id: string; title: string; body: string; image: string; hidden: boolean; sortOrder: number },
    admin = false,
  ) {
    return {
      id: item.id,
      title: item.title,
      body: item.body,
      image: publicMediaUrl(item.image),
      hidden: admin ? item.hidden : undefined,
      sortOrder: admin ? item.sortOrder : undefined,
    };
  }

  private presentPackage(
    item: {
      id: string;
      title: string;
      body: string;
      duration: string;
      price: Prisma.Decimal;
      requiresPhoto: boolean;
      hidden: boolean;
      sortOrder: number;
    },
    admin = false,
  ) {
    return {
      id: item.id,
      title: item.title,
      body: item.body,
      duration: item.duration,
      price: Number(item.price),
      requiresPhoto: item.requiresPhoto,
      hidden: admin ? item.hidden : undefined,
      sortOrder: admin ? item.sortOrder : undefined,
    };
  }

  private presentExpert(
    item: {
      id: string;
      name: string;
      title: string;
      specialty: string;
      years: number;
      image: string;
      available: boolean;
      hidden: boolean;
      sortOrder: number;
    },
    admin = false,
  ) {
    return {
      id: item.id,
      name: item.name,
      title: item.title,
      specialty: item.specialty,
      years: item.years,
      image: publicMediaUrl(item.image),
      available: item.available,
      hidden: admin ? item.hidden : undefined,
      sortOrder: admin ? item.sortOrder : undefined,
    };
  }

  private presentRequest(
    item: {
      id: string;
      number: string;
      status: ConsultStatus;
      customerName: string;
      phone: string;
      location: string;
      crop: string;
      notes: string;
      categoryId: string;
      categoryTitle: string;
      packageId: string;
      packageTitle: string;
      packagePrice: Prisma.Decimal;
      expertId: string;
      expertName: string;
      photoOriginalName: string;
      photoSize: number;
      createdAt: Date;
    },
    admin = false,
  ) {
    return {
      id: item.id,
      number: item.number,
      status: item.status,
      customerName: item.customerName,
      phone: item.phone,
      location: item.location,
      crop: item.crop,
      notes: item.notes,
      categoryId: item.categoryId,
      categoryTitle: item.categoryTitle,
      packageId: item.packageId,
      packageTitle: item.packageTitle,
      packagePrice: Number(item.packagePrice),
      expertId: item.expertId,
      expertName: item.expertName,
      hasPhoto: Boolean(item.photoSize),
      photoOriginalName: admin ? item.photoOriginalName : undefined,
      photoSize: admin ? item.photoSize : undefined,
      createdAt: item.createdAt,
    };
  }
}
