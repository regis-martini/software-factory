import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentProviderController } from './payment-provider.controller';
import { PaymentProviderService } from './payment-provider.service';

@Module({
  imports: [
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
  controllers: [PaymentProviderController],
  providers: [PaymentProviderService],
})
export class PaymentProviderModule {}