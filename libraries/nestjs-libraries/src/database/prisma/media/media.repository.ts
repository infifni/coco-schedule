import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { SaveMediaInformationDto } from '@gitroom/nestjs-libraries/dtos/media/save.media.information.dto';

@Injectable()
export class MediaRepository {
  constructor(
    private _media: PrismaRepository<'media'>,
    private _posts: PrismaRepository<'post'>,
    private _sets: PrismaRepository<'sets'>,
    private _signatures: PrismaRepository<'signatures'>
  ) {}

  saveFile(
    org: string,
    fileName: string,
    filePath: string,
    originalName?: string,
    fileSize?: number
  ) {
    return this._media.model.media.create({
      data: {
        fileSize: fileSize || 0,
        organization: {
          connect: {
            id: org,
          },
        },
        name: fileName,
        path: filePath,
        originalName: originalName || null,
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        path: true,
        thumbnail: true,
        alt: true,
        status: true,
      },
    });
  }

  startProcessing(org: string, id: string) {
    return this._media.model.media.update({
      where: { id, organizationId: org },
      data: { status: 'processing', processingError: null },
      select: { id: true, status: true },
    });
  }

  finishProcessing(
    org: string,
    id: string,
    data: { name?: string; path?: string; fileSize?: number; error?: string }
  ) {
    return this._media.model.media.update({
      where: { id, organizationId: org },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.path ? { path: data.path } : {}),
        ...(data.fileSize ? { fileSize: data.fileSize } : {}),
        status: data.error ? 'failed' : 'ready',
        processingError: data.error || null,
      },
      select: { id: true, status: true },
    });
  }

  getMediaStatus(org: string, id: string) {
    return this._media.model.media.findFirst({
      where: {
        id,
        organizationId: org,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        path: true,
        thumbnail: true,
        alt: true,
        status: true,
        processingError: true,
      },
    });
  }

  getMediaById(id: string) {
    return this._media.model.media.findUnique({
      where: {
        id,
      },
    });
  }

  // Backfill: media saved before their size was recorded, a page at a time
  mediaWithoutSize(cursor: string | undefined, take: number) {
    return this._media.model.media.findMany({
      where: {
        fileSize: 0,
        deletedAt: null,
        ...(cursor ? { id: { gt: cursor } } : {}),
      },
      orderBy: {
        id: 'asc',
      },
      take,
      select: {
        id: true,
        path: true,
      },
    });
  }

  setFileSize(id: string, fileSize: number) {
    return this._media.model.media.update({
      where: {
        id,
      },
      data: {
        fileSize,
      },
      select: {
        id: true,
      },
    });
  }

  // Bytes of the media each organization keeps in its library
  storageUsedByOrganization() {
    return this._media.model.media.groupBy({
      by: ['organizationId'],
      where: {
        deletedAt: null,
      },
      _sum: {
        fileSize: true,
      },
    });
  }

  // Returns what the delete has to free, or null when the media does not
  // exist or was already deleted. Only the request whose update marks it
  // deleted gets it back, so two deletes at once never subtract it twice
  async deleteMedia(org: string, id: string) {
    const media = await this._media.model.media.findFirst({
      where: {
        id,
        organizationId: org,
        deletedAt: null,
      },
      select: {
        id: true,
        path: true,
        thumbnail: true,
        fileSize: true,
        status: true,
      },
    });
    if (!media) {
      return null;
    }

    const { count } = await this._media.model.media.updateMany({
      where: {
        id,
        organizationId: org,
        deletedAt: null,
      },
      data: {
        deletedAt: new Date(),
      },
    });
    if (!count) {
      return null;
    }
    return media;
  }

  // A file is still needed while a post (its media, text or provider settings
  // such as a YouTube thumbnail or a cover image), a set, a signature, a
  // library media or a profile, agency or OAuth app picture uses it
  async isFileUsed(org: string, path: string, mediaId?: string) {
    const post = await this._posts.model.post.findFirst({
      where: {
        organizationId: org,
        deletedAt: null,
        OR: [
          { image: { contains: path } },
          { content: { contains: path } },
          { settings: { contains: path } },
        ],
      },
      select: { id: true },
    });
    if (post) {
      return true;
    }

    const set = await this._sets.model.sets.findFirst({
      where: { organizationId: org, content: { contains: path } },
      select: { id: true },
    });
    if (set) {
      return true;
    }

    const signature = await this._signatures.model.signatures.findFirst({
      where: {
        organizationId: org,
        deletedAt: null,
        content: { contains: path },
      },
      select: { id: true },
    });
    if (signature) {
      return true;
    }

    const media = await this._media.model.media.findFirst({
      where: {
        OR: [
          {
            organizationId: org,
            deletedAt: null,
            OR: [{ path }, { thumbnail: path }],
          },
          ...(mediaId
            ? [
                {
                  id: mediaId,
                  OR: [
                    { userPicture: { some: {} } },
                    { agencies: { some: {} } },
                    { oauthApps: { some: {} } },
                  ],
                },
              ]
            : []),
        ],
      },
      select: { id: true },
    });
    return !!media;
  }

  saveMediaInformation(org: string, data: SaveMediaInformationDto) {
    return this._media.model.media.update({
      where: {
        id: data.id,
        organizationId: org,
      },
      data: {
        alt: data.alt,
        thumbnail: data.thumbnail,
        thumbnailTimestamp: data.thumbnailTimestamp,
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        alt: true,
        thumbnail: true,
        path: true,
        thumbnailTimestamp: true,
      },
    });
  }

  async getMedia(org: string, page: number, search?: string) {
    const pageNum = (page || 1) - 1;
    const trimmedSearch = search?.trim();
    const searchFilter = trimmedSearch
      ? {
          originalName: {
            contains: trimmedSearch,
            mode: 'insensitive' as const,
          },
        }
      : {};
    const query = {
      where: {
        organization: {
          id: org,
        },
        deletedAt: null,
        status: { not: 'processing' },
        ...searchFilter,
      },
    };
    const pages = Math.ceil((await this._media.model.media.count(query)) / 18);
    const results = await this._media.model.media.findMany({
      where: {
        organizationId: org,
        deletedAt: null,
        // still being normalized: it shows up once the workflow releases it
        status: { not: 'processing' },
        ...searchFilter,
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        path: true,
        thumbnail: true,
        alt: true,
        thumbnailTimestamp: true,
        createdAt: true,
      },
      skip: pageNum * 18,
      take: 18,
    });

    return {
      pages,
      results,
    };
  }
}
