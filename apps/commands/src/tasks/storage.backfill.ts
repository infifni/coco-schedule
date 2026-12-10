import { Command } from 'nestjs-command';
import { Injectable } from '@nestjs/common';
import { IntegrationService } from '@gitroom/nestjs-libraries/database/prisma/integrations/integration.service';
import { MediaService } from '@gitroom/nestjs-libraries/database/prisma/media/media.service';

@Injectable()
export class StorageBackfill {
  constructor(
    private _integrationService: IntegrationService,
    private _mediaService: MediaService
  ) {}

  @Command({
    command: 'storage:backfill',
    describe:
      'Links organizations sharing a channel and counts the storage of existing media',
  })
  async backfill() {
    // links first, so the totals land on the right owner
    await this._integrationService.shareStorageOfExistingAccounts();
    const { sized, updated } = await this._mediaService.backfillStorage();
    console.log(
      `Storage backfill complete: ${sized} media sized, ${updated} organizations updated.`
    );
    return true;
  }
}
