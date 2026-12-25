import { Global, Module } from '@nestjs/common';
import { EquipmentsPrismaService } from './equipments-prisma.service.js';

@Global()
@Module({
  providers: [EquipmentsPrismaService],
  exports: [EquipmentsPrismaService],
})
export class EquipmentsPrismaModule {}
