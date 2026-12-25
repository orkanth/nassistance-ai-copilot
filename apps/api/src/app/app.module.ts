import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AiModule } from './ai/ai.module';
import { BlobDocumentService } from './blob-document/blob-document.service';
import { KnowledgeDocumentsController } from './knowledge-documents/knowledge-documents.controller';
import { BankingController } from './banking/banking.controller';
import { BankingService } from './banking/banking.service';
 
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: 'apps/.env',
    }),
    AiModule,
  ],

  controllers: [AppController, KnowledgeDocumentsController, BankingController],
  providers: [AppService, BlobDocumentService, BankingService],
})
export class AppModule {}
