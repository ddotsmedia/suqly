import { Global, Module } from '@nestjs/common';
import { TrafficService } from './traffic.service';
import { TrafficBuffer, trafficBuffer } from './traffic-buffer';

@Global()
@Module({
  providers: [{ provide: TrafficBuffer, useValue: trafficBuffer }, TrafficService],
  exports: [TrafficService],
})
export class TrafficModule {}
