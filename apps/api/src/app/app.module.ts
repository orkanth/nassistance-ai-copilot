import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AiModule } from './ai/ai.module';
import { BlobDocumentService } from './blob-document/blob-document.service';
import { KnowledgeDocumentsController } from './knowledge-documents/knowledge-documents.controller';
 
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: 'apps/.env',
    }),
    AiModule,
  ],

  controllers: [AppController, KnowledgeDocumentsController],
  providers: [AppService, BlobDocumentService],
})
export class AppModule {}
