import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PoliciesModule } from './policies.module';

@Module({
  imports: [
    // Database: real MongoDB via MONGODB_URI when set; otherwise an in-memory
    // MongoDB for local development (devDependency mongodb-memory-server,
    // binary downloaded on first boot). Data is ephemeral in fallback mode.
    MongooseModule.forRootAsync({
      useFactory: async () => {
        const uri = process.env.MONGODB_URI;
        if (uri) {
          return { uri };
        }
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        const mongod = await MongoMemoryServer.create();
        return { uri: mongod.getUri() };
      },
    }),
    PoliciesModule,
  ],
})
export class AppModule {}
