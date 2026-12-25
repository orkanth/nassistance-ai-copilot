import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DefaultAzureCredential } from '@azure/identity';
import { BlobServiceClient, ContainerClient } from '@azure/storage-blob';
import * as path from 'path';
import type { Readable } from 'stream';

export interface BlobStreamResult {
  stream: Readable;
  contentType: string;
  contentLength?: number;
  filename: string;
}

@Injectable()
export class BlobDocumentService {
  private readonly containerClient: ContainerClient;

  constructor() {
    const accountName = process.env['AZURE_STORAGE_ACCOUNT_NAME'] ?? 'nedassistdocs';
    const containerName = process.env['AZURE_STORAGE_CONTAINER_NAME'] ?? 'policies';

    const serviceClient = new BlobServiceClient(
      `https://${accountName}.blob.core.windows.net`,
      new DefaultAzureCredential(),
    );

    this.containerClient = serviceClient.getContainerClient(containerName);
  }

  async getDocumentStream(rawFilename: string): Promise<BlobStreamResult> {
    const safeName = this.sanitizeFilename(rawFilename);
    const blobClient = this.containerClient.getBlobClient(safeName);

    const exists = await blobClient.exists();
    if (!exists) {
      throw new NotFoundException(`Document not found: ${safeName}`);
    }

    const download = await blobClient.download(0);
    if (!download.readableStreamBody) {
      throw new NotFoundException(`Unable to read document stream: ${safeName}`);
    }

    return {
      stream: download.readableStreamBody as Readable,
      contentType: download.contentType ?? 'application/pdf',
      contentLength: download.contentLength,
      filename: safeName,
    };
  }

  private sanitizeFilename(raw: string): string {
    const decoded = decodeURIComponent(raw ?? '').trim();
    const base = path.basename(decoded);

    if (!base || base !== decoded || base.includes('..') || !base.toLowerCase().endsWith('.pdf')) {
      throw new BadRequestException('Invalid PDF filename.');
    }

    return base;
  }
}