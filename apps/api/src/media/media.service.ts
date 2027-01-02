import { createHash, randomBytes } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { MediaKind } from '@prisma/client';
import { contentMediaIds } from '../content/media-ref';
import { PrismaService } from '../prisma/prisma.service';

const IMAGE_LIMIT = 8 * 1024 * 1024;
const VIDEO_LIMIT = 40 * 1024 * 1024;

function detect(buffer: Buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', kind: MediaKind.IMAGE, ext: 'jpg' };
  }
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mimeType: 'image/png', kind: MediaKind.IMAGE, ext: 'png' };
  }
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') {
    return { mimeType: 'image/webp', kind: MediaKind.IMAGE, ext: 'webp' };
  }
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString() === 'ftyp') {
    return { mimeType: 'video/mp4', kind: MediaKind.VIDEO, ext: 'mp4' };
  }
  if (buffer.length >= 4 && buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) {
    return { mimeType: 'video/webm', kind: MediaKind.VIDEO, ext: 'webm' };
  }
  return null;
}

@Injectable()
export class MediaService {
  constructor(private readonly prisma: PrismaService) {}

  root() {
    const dir = process.env.MEDIA_ROOT || path.join(process.cwd(), 'media');
    mkdirSync(dir, { recursive: true });
    return dir;
  }

  async list() {
    const items = await this.prisma.mediaAsset.findMany({ orderBy: { createdAt: 'desc' } });
    return items.map((item) => ({ ...item, url: `/api/v1/media/${item.id}` }));
  }

  async setGalleryVisibility(id: string, inGallery: boolean) {
    const result = await this.prisma.mediaAsset.updateMany({ where: { id }, data: { inGallery } });
    if (!result.count) throw new NotFoundException('الملف غير موجود.');
    return { id, inGallery };
  }

  async remove(id: string) {
    return this.prisma.$transaction(async (tx) => {
      // Serialize with content publishing before checking product and site references.
      await tx.$queryRaw`SELECT id FROM "SiteContent" WHERE id = 1 FOR UPDATE`;
      const asset = await tx.mediaAsset.findUnique({ where: { id } });
      if (!asset) throw new NotFoundException('الملف غير موجود.');
      const site = await tx.siteContent.findUnique({ where: { id: 1 } });
      const products = await tx.product.findMany({ select: { img: true, video: true } });
      const blocks = await tx.contentBlock.findMany({ select: { image: true, video: true } });
      const [categories, experts] = await Promise.all([
        tx.consultCategory.findMany({ select: { image: true } }),
        tx.consultExpert.findMany({ select: { image: true } }),
      ]);
      const consultUsed = [...categories, ...experts].some((item) => item.image === `/api/v1/media/${id}`);
      if (contentMediaIds(site ?? {}, products, blocks).includes(id) || consultUsed) {
        throw new ConflictException('الملف مستخدم في الموقع أو في منتج. غيّره واحفظ التعديلات قبل الحذف.');
      }
      await tx.mediaAsset.delete({ where: { id } });
      await rm(path.join(this.root(), asset.filename), { force: true });
      return { id };
    });
  }

  async save(file: { originalname: string; buffer: Buffer }, inGallery = false) {
    if (!file?.buffer?.length) throw new BadRequestException('لم يتم استلام ملف.');
    const detected = detect(file.buffer);
    if (!detected) throw new BadRequestException('نوع الملف غير مدعوم.');
    const limit = detected.kind === MediaKind.IMAGE ? IMAGE_LIMIT : VIDEO_LIMIT;
    if (file.buffer.length > limit) throw new BadRequestException('حجم الملف أكبر من المسموح.');
    const filename = `${randomBytes(16).toString('hex')}.${detected.ext}`;
    writeFileSync(path.join(this.root(), filename), file.buffer);
    const asset = await this.prisma.mediaAsset.create({
      data: {
        filename,
        originalName: file.originalname.slice(0, 180),
        mimeType: detected.mimeType,
        size: file.buffer.length,
        kind: detected.kind,
        inGallery,
      },
    });
    return { ...asset, url: `/api/v1/media/${asset.id}`, sha256: createHash('sha256').update(file.buffer).digest('hex') };
  }

  async open(id: string) {
    const asset = await this.prisma.mediaAsset.findUnique({ where: { id } });
    if (!asset) throw new NotFoundException('الملف غير موجود.');
    const file = path.join(this.root(), asset.filename);
    if (!existsSync(file)) throw new NotFoundException('الملف غير موجود.');
    return { asset, file, stream: createReadStream(file) };
  }
}
