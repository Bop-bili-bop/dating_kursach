import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpException,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Version,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiResponse,
} from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { randomUUID } from 'node:crypto';
import { readFile, unlink } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { CurrentUser } from '../../common/auth/authenticated-user';
import type { GatewayUser } from '../../common/auth/authenticated-user';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { ProfilesService } from './profiles.service';
import { UpsertProfileDto } from './dto/profile.dto';
import { getProfilePhotosDirectory } from './photo-storage';
@Controller('profiles')
@ApiTags('Profiles')
@ApiBearerAuth()
@ApiResponse({
  status: 401,
  description: 'Missing, invalid, or expired access token',
})
@UseGuards(JwtAuthGuard)
export class ProfilesController {
  constructor(private readonly profiles: ProfilesService) {}

  @Version('1')
  @Get('me')
  @ApiOperation({
    summary: 'Get your profile',
    description: 'Returns null if the profile has not been created yet.',
  })
  async get(@CurrentUser() user: GatewayUser) {
    try {
      return await this.profiles.get(user.id);
    } catch (error) {
      if (error instanceof HttpException && error.getStatus() === 404) {
        return null;
      }
      throw error;
    }
  }
  @ApiOperation({ summary: 'Create or update your profile' })
  @Version('1')
  @Put('me')
  upsert(@CurrentUser() user: GatewayUser, @Body() dto: UpsertProfileDto) {
    return this.profiles.upsert(user.id, dto);
  }

  @Version('1')
  @Post('me/photo')
  @ApiOperation({
    summary: 'Upload your profile photo',
    description:
      'Create a profile first. Accepts JPG, PNG, or WebP up to 5 MB.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['photo'],
      properties: { photo: { type: 'string', format: 'binary' } },
    },
  })
  @ApiResponse({ status: 400, description: 'Missing or invalid image' })
  @ApiResponse({ status: 413, description: 'Image exceeds 5 MB' })
  @UseInterceptors(
    FileInterceptor('photo', {
      storage: diskStorage({
        destination: (_request, _file, callback) =>
          callback(null, getProfilePhotosDirectory()),
        filename: (_request, file, callback) => {
          const extensions: Record<string, string> = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp',
          };
          callback(null, `${randomUUID()}.${extensions[file.mimetype]}`);
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
      fileFilter: (_request, file, callback) => {
        const allowed = ['image/jpeg', 'image/png', 'image/webp'].includes(
          file.mimetype,
        );
        callback(
          allowed
            ? null
            : new BadRequestException('Use a JPG, PNG, or WebP image'),
          allowed,
        );
      },
    }),
  )
  async uploadPhoto(
    @CurrentUser() user: GatewayUser,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('Choose an image to upload');

    const photoUrl = `/media/profiles/${file.filename}`;
    try {
      const bytes = await readFile(file.path);
      if (!hasImageSignature(bytes, file.mimetype)) {
        throw new BadRequestException('The uploaded file is not a valid image');
      }
      const current = await this.profiles.get(user.id);
      const saved = await this.profiles.updatePhoto(user.id, photoUrl);
      if (current.photoUrl?.startsWith('/media/profiles/')) {
        const previous = join(
          getProfilePhotosDirectory(),
          basename(current.photoUrl),
        );
        await unlink(previous).catch(() => undefined);
      }
      return saved;
    } catch (error) {
      await unlink(file.path).catch(() => undefined);
      throw error;
    }
  }
}

function hasImageSignature(bytes: Buffer, mimeType: string) {
  if (mimeType === 'image/jpeg') {
    return (
      bytes.length >= 3 &&
      bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
    );
  }
  if (mimeType === 'image/png') {
    return (
      bytes.length >= 8 &&
      bytes
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    );
  }
  return (
    mimeType === 'image/webp' &&
    bytes.length >= 12 &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP'
  );
}
