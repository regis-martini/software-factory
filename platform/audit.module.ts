import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditController } from './audit.controller';
import { AuditService } from './audit.service';
import { PoliciesModule } from './policies.module';

@Module({
  imports: [
    PoliciesModule,
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: 'localhost',
      port: 3306,
      username: 'root',
      password: 'password',
      database: 'insurance_db',
      entities: [__dirname + '/../../dist/**/*.entity{.ts,.js}'],
      synchronize: true,
    }),
  ],
  controllers: [AuditController],
  providers: [AuditService],
})
export class AuditModule {}