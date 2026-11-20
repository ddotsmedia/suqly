import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SiteSetting } from './site-setting.entity';
import { AuditLog } from '../subscriptions/subscription.entity';
import { SettingsService } from './settings.service';
import { SettingsController } from './settings.controller';

@Module({
  imports: [TypeOrmModule.forFeature([SiteSetting, AuditLog])],
  controllers: [SettingsController],
  providers: [SettingsService],
})
export class SettingsModule {}
