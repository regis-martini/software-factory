import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RefundsController } from './refunds.controller';
import { RefundsService } from './refunds.service';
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
  controllers: [RefundsController],
  providers: [RefundsService],
})
export class RefundsModule {}