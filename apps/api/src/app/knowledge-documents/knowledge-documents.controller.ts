import {
  Controller,
  Get,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import type { Response } from 'express'; 
import { BlobDocumentService } from '../blob-document/blob-document.service';

@Controller('knowledge/documents')
export class KnowledgeDocumentsController {
  constructor(private readonly blobDocumentService: BlobDocumentService) {}

@Get('stream')
  async streamDocument(
    @Query('file') file: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const { stream, contentType, contentLength, filename } =
      await this.blobDocumentService.getDocumentStream(file);

    res.set({
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="${filename.replace(/"/g, '')}"`,
      'Cache-Control': 'private, max-age=300',
      ...(contentLength != null ? { 'Content-Length': String(contentLength) } : {}),
    });
    return new StreamableFile(stream);
  }
}