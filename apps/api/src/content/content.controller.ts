import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { AuthGuard, Roles } from '../auth/auth.guard';
import { ContentService } from './content.service';

@ApiTags('content')
@Controller()
export class ContentController {
  constructor(private readonly content: ContentService) {}

  @Get('content')
  published() {
    return this.content.getPublished();
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Get('admin/content')
  admin() {
    return this.content.getAdmin();
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Put('admin/content')
  publish(@Body() body: { revision: number; content: Record<string, unknown> }) {
    return this.content.publish(body.revision, body.content ?? {});
  }
}
