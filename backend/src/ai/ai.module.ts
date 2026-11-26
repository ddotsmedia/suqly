import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiUsage } from './ai-usage.entity';
import { AiDraftService } from './ai-draft.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([AiUsage])],
  providers: [AiDraftService],
  exports: [AiDraftService],
})
export class AiModule {}
