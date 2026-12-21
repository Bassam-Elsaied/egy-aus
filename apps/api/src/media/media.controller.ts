import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseBoolPipe,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Response } from 'express';
import { createReadStream, statSync } from 'node:fs';
import { AuthGuard, Roles } from '../auth/auth.guard';
import { MediaService } from './media.service';

@ApiTags('media')
@Controller()
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Get('admin/media')
  list() {
    return this.media.list();
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Post('admin/media')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 40 * 1024 * 1024 } }))
  upload(@UploadedFile() file: Express.Multer.File, @Body('inGallery') inGallery?: string) {
    return this.media.save(file, inGallery === 'true');
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Patch('admin/media/:id/gallery')
  setGalleryVisibility(@Param('id') id: string, @Body('inGallery', ParseBoolPipe) inGallery: boolean) {
    return this.media.setGalleryVisibility(id, inGallery);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.ADMIN, Role.CONTENT_EDITOR)
  @Delete('admin/media/:id')
  remove(@Param('id') id: string) {
    return this.media.remove(id);
  }

  @Get('media/:id')
  async serve(@Param('id') id: string, @Headers('range') range: string | undefined, @Res() res: Response) {
    const { asset, file } = await this.media.open(id);
    const size = statSync(file).size;
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    if (range) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      const start = match?.[1] ? Number(match[1]) : 0;
      const end = match?.[2] ? Number(match[2]) : size - 1;
      if (start >= size || end >= size || start > end) {
        res.status(416).setHeader('Content-Range', `bytes */${size}`).end();
        return;
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
      res.setHeader('Content-Length', end - start + 1);
      createReadStream(file, { start, end }).pipe(res);
      return;
    }
    res.setHeader('Content-Length', size);
    createReadStream(file).pipe(res);
  }
}
