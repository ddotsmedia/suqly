import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SiteSetting } from './site-setting.entity';
import { AuditLog } from '../subscriptions/subscription.entity';
import { SettingsService } from './settings.service';
import { SettingsController } from './settings.controller';

// Global so listings can check whether new ads need approval.
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([SiteSetting, AuditLog])],
  controllers: [SettingsController],
  providers: [SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
