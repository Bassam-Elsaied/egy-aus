import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApplicationStatus, EmploymentType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertJobDto } from './jobs.dto';

const RESUME_LIMIT = 8 * 1024 * 1024;

function isPdf(buffer: Buffer) {
  return buffer.length >= 5 && buffer.subarray(0, 5).toString('latin1') === '%PDF-';
}

@Injectable()
export class JobsService {
  constructor(private readonly prisma: PrismaService) {}

  private resumesDir() {
    const dir = path.join(process.env.MEDIA_ROOT || path.join(process.cwd(), 'media'), 'resumes');
    mkdirSync(dir, { recursive: true });
    return dir;
  }

  async listPublic() {
    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    if (!site?.showCareers) throw new NotFoundException('صفحة التوظيف غير متاحة.');
    const jobs = await this.prisma.job.findMany({
      where: { published: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    return jobs.map((job) => this.presentPublic(job));
  }

  async getPublic(id: string) {
    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    if (!site?.showCareers) throw new NotFoundException('الوظيفة غير متاحة.');
    const job = await this.prisma.job.findUnique({ where: { id } });
    if (!job || !job.published) throw new NotFoundException('الوظيفة غير متاحة.');
    return this.presentPublic(job);
  }

  async apply(
    jobId: string,
    dto: { applicantName: string; email: string; phone: string; coverLetter?: string },
    file?: { originalname: string; buffer: Buffer; size: number },
  ) {
    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    if (!site?.showCareers) throw new BadRequestException('التقديم غير متاح حاليًا.');

    const job = await this.prisma.job.findUnique({ where: { id: jobId } });
    if (!job || !job.published) throw new NotFoundException('الوظيفة غير متاحة.');

    const applicantName = dto.applicantName.trim();
    const email = dto.email.trim().toLowerCase();
    const phone = dto.phone.trim();
    const coverLetter = (dto.coverLetter ?? '').trim();

    if (applicantName.length < 2 || applicantName.length > 120) throw new BadRequestException('الاسم غير صالح.');
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email) || email.length > 160) {
      throw new BadRequestException('البريد الإلكتروني غير صالح.');
    }
    if (!/^\+?[0-9 ()-]{6,28}$/.test(phone)) throw new BadRequestException('رقم الهاتف غير صالح.');
    if (coverLetter.length > 1500) throw new BadRequestException('نبذة التقديم طويلة جدًا.');
    if (!file?.buffer?.length) throw new BadRequestException('ارفع السيرة الذاتية بصيغة PDF.');
    if (file.buffer.length > RESUME_LIMIT) throw new BadRequestException('حجم الملف أكبر من 8 ميجا.');
    if (!isPdf(file.buffer)) throw new BadRequestException('السيرة الذاتية لازم تكون ملف PDF.');

    const existing = await this.prisma.jobApplication.findUnique({
      where: { jobId_email: { jobId, email } },
    });
    if (existing) throw new ConflictException('قدّمت على الوظيفة دي قبل كده بنفس البريد.');

    const resumeFilename = `${randomBytes(16).toString('hex')}.pdf`;
    writeFileSync(path.join(this.resumesDir(), resumeFilename), file.buffer);

    try {
      const application = await this.prisma.jobApplication.create({
        data: {
          jobId,
          applicantName,
          email,
          phone,
          coverLetter,
          resumeFilename,
          resumeOriginalName: this.safeResumeName(file.originalname),
          resumeMimeType: 'application/pdf',
          resumeSize: file.buffer.length,
        },
        include: { job: true },
      });
      return this.presentApplication(application);
    } catch (error) {
      await rm(path.join(this.resumesDir(), resumeFilename), { force: true });
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('قدّمت على الوظيفة دي قبل كده بنفس البريد.');
      }
      throw error;
    }
  }

  async listAdmin() {
    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    const jobs = await this.prisma.job.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      include: { _count: { select: { applications: true } } },
    });
    return {
      showCareers: Boolean(site?.showCareers),
      jobs: jobs.map((job) => this.presentAdmin(job)),
    };
  }

  async create(dto: UpsertJobDto) {
    const max = await this.prisma.job.aggregate({ _max: { sortOrder: true } });
    const job = await this.prisma.job.create({
      data: {
        ...this.jobData(dto),
        sortOrder: (max._max.sortOrder ?? -1) + 1,
      },
      include: { _count: { select: { applications: true } } },
    });
    return this.presentAdmin(job);
  }

  async update(id: string, dto: UpsertJobDto) {
    const existing = await this.prisma.job.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('الوظيفة غير موجودة.');
    const job = await this.prisma.job.update({
      where: { id },
      data: this.jobData(dto),
      include: { _count: { select: { applications: true } } },
    });
    return this.presentAdmin(job);
  }

  async setPublished(id: string, published: boolean) {
    const existing = await this.prisma.job.findUnique({
      where: { id },
      include: { _count: { select: { applications: true } } },
    });
    if (!existing) throw new NotFoundException('الوظيفة غير موجودة.');
    const job = await this.prisma.job.update({
      where: { id },
      data: { published },
      include: { _count: { select: { applications: true } } },
    });
    return this.presentAdmin(job);
  }

  async remove(id: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: { applications: { select: { resumeFilename: true } } },
    });
    if (!job) throw new NotFoundException('الوظيفة غير موجودة.');
    await this.prisma.job.delete({ where: { id } });
    await Promise.all(job.applications.map((item) => rm(path.join(this.resumesDir(), item.resumeFilename), { force: true })));
    return { id };
  }

  async setPageVisibility(showCareers: boolean) {
    const site = await this.prisma.siteContent.findUnique({ where: { id: 1 } });
    if (!site) throw new NotFoundException('المحتوى غير متاح.');
    await this.prisma.siteContent.update({
      where: { id: 1 },
      data: { showCareers, revision: { increment: 1 } },
    });
    return { showCareers };
  }

  async listApplications(status?: ApplicationStatus) {
    const applications = await this.prisma.jobApplication.findMany({
      where: status ? { status } : undefined,
      include: { job: true },
      orderBy: { createdAt: 'desc' },
    });
    return applications.map((item) => this.presentApplication(item));
  }

  async updateApplicationStatus(id: string, status: ApplicationStatus) {
    const existing = await this.prisma.jobApplication.findUnique({ where: { id }, include: { job: true } });
    if (!existing) throw new NotFoundException('التقديم غير موجود.');
    const updated = await this.prisma.jobApplication.update({
      where: { id },
      data: { status },
      include: { job: true },
    });
    return this.presentApplication(updated);
  }

  async removeApplication(id: string) {
    const existing = await this.prisma.jobApplication.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('التقديم غير موجود.');
    await this.prisma.jobApplication.delete({ where: { id } });
    await rm(path.join(this.resumesDir(), existing.resumeFilename), { force: true });
    return { id };
  }

  async openResume(id: string) {
    const application = await this.prisma.jobApplication.findUnique({ where: { id } });
    if (!application) throw new NotFoundException('التقديم غير موجود.');
    const file = path.join(this.resumesDir(), application.resumeFilename);
    if (!existsSync(file)) throw new NotFoundException('ملف السيرة غير موجود.');
    return {
      stream: createReadStream(file),
      mimeType: application.resumeMimeType,
      size: application.resumeSize,
      originalName: application.resumeOriginalName,
    };
  }

  private jobData(dto: UpsertJobDto) {
    return {
      title: dto.title.trim(),
      department: dto.department.trim(),
      location: dto.location.trim(),
      employmentType: dto.employmentType as EmploymentType,
      description: dto.description.trim(),
      requirements: (dto.requirements ?? '').trim(),
      published: dto.published ?? true,
    };
  }

  private safeResumeName(name: string) {
    const base = path.basename(name || 'cv.pdf').replace(/[^\w.\u0600-\u06FF-]+/g, '_').slice(0, 120);
    return base.toLowerCase().endsWith('.pdf') ? base : `${base || 'cv'}.pdf`;
  }

  private presentPublic(job: {
    id: string;
    title: string;
    department: string;
    location: string;
    employmentType: EmploymentType;
    description: string;
    requirements: string;
    createdAt: Date;
  }) {
    return {
      id: job.id,
      title: job.title,
      department: job.department,
      location: job.location,
      employmentType: job.employmentType,
      description: job.description,
      requirements: job.requirements,
      createdAt: job.createdAt,
    };
  }

  private presentAdmin(
    job: {
      id: string;
      title: string;
      department: string;
      location: string;
      employmentType: EmploymentType;
      description: string;
      requirements: string;
      published: boolean;
      sortOrder: number;
      createdAt: Date;
      updatedAt: Date;
      _count: { applications: number };
    },
  ) {
    return {
      ...this.presentPublic(job),
      published: job.published,
      sortOrder: job.sortOrder,
      updatedAt: job.updatedAt,
      applicationsCount: job._count.applications,
    };
  }

  private presentApplication(
    application: {
      id: string;
      jobId: string;
      applicantName: string;
      email: string;
      phone: string;
      coverLetter: string;
      resumeOriginalName: string;
      resumeSize: number;
      status: ApplicationStatus;
      createdAt: Date;
      job: { title: string; department: string };
    },
  ) {
    return {
      id: application.id,
      jobId: application.jobId,
      jobTitle: application.job.title,
      department: application.job.department,
      applicantName: application.applicantName,
      email: application.email,
      phone: application.phone,
      coverLetter: application.coverLetter,
      resumeOriginalName: application.resumeOriginalName,
      resumeSize: application.resumeSize,
      status: application.status,
      createdAt: application.createdAt,
    };
  }
}
