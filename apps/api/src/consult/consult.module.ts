import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ConsultController } from './consult.controller';
import { ConsultService } from './consult.service';

@Module({
  imports: [AuthModule],
  controllers: [ConsultController],
  providers: [ConsultService],
  exports: [ConsultService],
})
export class ConsultModule {}
