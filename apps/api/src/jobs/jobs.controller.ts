import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import { ApplicationStatus, Role } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import { AuthGuard, Roles } from '../auth/auth.guard';
import { PublishJobDto, UpdateApplicationStatusDto, UpdateCareersVisibilityDto, UpsertJobDto } from './jobs.dto';
import { JobsService } from './jobs.service';

@ApiTags('jobs')
@Controller()
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  @Get('jobs')
  listPublic() {
    return this.jobs.listPublic();
  }

  @Get('jobs/:id')
  getPublic(@Param('id') id: string) {
    return this.jobs.getPublic(id);
  }

  @Throttle({ default: { limit: 8, ttl: 60000 } })
  @Post('jobs/:id/apply')
  @UseInterceptors(FileInterceptor('resume', { limits: { fileSize: 8 * 1024 * 1024 } }))
  apply(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { applicantName?: string; email?: string; phone?: string; coverLetter?: string },
  ) {
    return this.jobs.apply(
      id,
      {
        applicantName: body.applicantName ?? '',
        email: body.email ?? '',
        phone: body.phone ?? '',
        coverLetter: body.coverLetter,
      },
      file,
    );
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Get('admin/jobs')
  listAdmin() {
    return this.jobs.listAdmin();
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Post('admin/jobs')
  create(@Body() body: UpsertJobDto) {
    return this.jobs.create(body);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Patch('admin/careers')
  setPageVisibility(@Body() body: UpdateCareersVisibilityDto) {
    return this.jobs.setPageVisibility(body.showCareers);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Patch('admin/jobs/:id')
  update(@Param('id') id: string, @Body() body: UpsertJobDto) {
    return this.jobs.update(id, body);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Patch('admin/jobs/:id/published')
  setPublished(@Param('id') id: string, @Body() body: PublishJobDto) {
    return this.jobs.setPublished(id, body.published);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Delete('admin/jobs/:id')
  remove(@Param('id') id: string) {
    return this.jobs.remove(id);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Get('admin/applications')
  listApplications(@Query('status') status?: ApplicationStatus) {
    return this.jobs.listApplications(status);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Patch('admin/applications/:id')
  updateApplication(@Param('id') id: string, @Body() body: UpdateApplicationStatusDto) {
    return this.jobs.updateApplicationStatus(id, body.status);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Delete('admin/applications/:id')
  removeApplication(@Param('id') id: string) {
    return this.jobs.removeApplication(id);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Get('admin/applications/:id/resume')
  async resume(@Param('id') id: string, @Res() res: Response) {
    const file = await this.jobs.openResume(id);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', file.size);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
    );
    file.stream.pipe(res);
  }
}
