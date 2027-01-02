import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import { ConsultStatus, Role } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { AuthGuard, Roles } from '../auth/auth.guard';
import { AuthUser } from '../auth/roles';
import {
  HideDto,
  UpdateConsultStatusDto,
  UpdateConsultVisibilityDto,
  UpsertCategoryDto,
  UpsertExpertDto,
  UpsertPackageDto,
} from './consult.dto';
import { ConsultService } from './consult.service';

@ApiTags('consult')
@Controller()
export class ConsultController {
  constructor(private readonly consult: ConsultService) {}

  @Get('consult')
  catalog() {
    return this.consult.catalog();
  }

  @Throttle({ default: { limit: 8, ttl: 60000 } })
  @Post('consult/requests')
  @UseInterceptors(FileInterceptor('photo', { limits: { fileSize: 8 * 1024 * 1024 } }))
  create(
    @UploadedFile() file: Express.Multer.File,
    @Body()
    body: {
      customerName?: string;
      phone?: string;
      location?: string;
      crop?: string;
      notes?: string;
      categoryId?: string;
      packageId?: string;
      expertId?: string;
      idempotencyKey?: string;
    },
  ) {
    return this.consult.createRequest(
      {
        customerName: body.customerName ?? '',
        phone: body.phone ?? '',
        location: body.location ?? '',
        crop: body.crop,
        notes: body.notes,
        categoryId: body.categoryId ?? '',
        packageId: body.packageId ?? '',
        expertId: body.expertId,
        idempotencyKey: body.idempotencyKey ?? '',
      },
      file,
    );
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR, Role.ORDER_MANAGER)
  @Get('admin/consult')
  listAdmin(@Req() req: Request & { user: AuthUser }) {
    return this.consult.listAdmin(req.user.role);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Patch('admin/consult')
  setPageVisibility(@Body() body: UpdateConsultVisibilityDto) {
    return this.consult.setPageVisibility(body.showConsult);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Post('admin/consult/categories')
  createCategory(@Body() body: UpsertCategoryDto) {
    return this.consult.createCategory(body);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Patch('admin/consult/categories/:id')
  updateCategory(@Param('id') id: string, @Body() body: UpsertCategoryDto) {
    return this.consult.updateCategory(id, body);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Patch('admin/consult/categories/:id/hidden')
  hideCategory(@Param('id') id: string, @Body() body: HideDto) {
    return this.consult.setCategoryHidden(id, body.hidden);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Delete('admin/consult/categories/:id')
  removeCategory(@Param('id') id: string) {
    return this.consult.removeCategory(id);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Post('admin/consult/packages')
  createPackage(@Body() body: UpsertPackageDto) {
    return this.consult.createPackage(body);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Patch('admin/consult/packages/:id')
  updatePackage(@Param('id') id: string, @Body() body: UpsertPackageDto) {
    return this.consult.updatePackage(id, body);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Patch('admin/consult/packages/:id/hidden')
  hidePackage(@Param('id') id: string, @Body() body: HideDto) {
    return this.consult.setPackageHidden(id, body.hidden);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Delete('admin/consult/packages/:id')
  removePackage(@Param('id') id: string) {
    return this.consult.removePackage(id);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Post('admin/consult/experts')
  createExpert(@Body() body: UpsertExpertDto) {
    return this.consult.createExpert(body);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Patch('admin/consult/experts/:id')
  updateExpert(@Param('id') id: string, @Body() body: UpsertExpertDto) {
    return this.consult.updateExpert(id, body);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Patch('admin/consult/experts/:id/hidden')
  hideExpert(@Param('id') id: string, @Body() body: HideDto) {
    return this.consult.setExpertHidden(id, body.hidden);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Delete('admin/consult/experts/:id')
  removeExpert(@Param('id') id: string) {
    return this.consult.removeExpert(id);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.ORDER_MANAGER)
  @Get('admin/consult/requests')
  listRequests(@Query('status') status?: ConsultStatus) {
    return this.consult.listRequests(status);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.ORDER_MANAGER)
  @Patch('admin/consult/requests/:id')
  updateRequest(@Param('id') id: string, @Body() body: UpdateConsultStatusDto) {
    return this.consult.updateRequestStatus(id, body.status);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.ORDER_MANAGER)
  @Delete('admin/consult/requests/:id')
  removeRequest(@Param('id') id: string) {
    return this.consult.removeRequest(id);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.ORDER_MANAGER)
  @Get('admin/consult/requests/:id/photo')
  async photo(@Param('id') id: string, @Res() res: Response) {
    const file = await this.consult.openPhoto(id);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', file.size);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(file.originalName)}`);
    file.stream.pipe(res);
  }
}
