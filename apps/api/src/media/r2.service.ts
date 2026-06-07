import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';

export interface UploadResult {
  url: string;
  key: string;
  sizeBytes: number;
  mimeType: string;
}

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

@Injectable()
export class R2Service {
  private s3: S3Client;
  private bucket: string;
  private publicUrl: string;
  private enabled: boolean;

  constructor(private readonly config: ConfigService) {
    const accountId = this.config.get('R2_ACCOUNT_ID');
    const accessKeyId = this.config.get('R2_ACCESS_KEY_ID');
    const secretAccessKey = this.config.get('R2_SECRET_ACCESS_KEY');
    this.bucket = this.config.get('R2_BUCKET_NAME') || 'bondhu-media';
    this.publicUrl = this.config.get('R2_PUBLIC_URL') || '';
    this.enabled = !!(accountId && accessKeyId && secretAccessKey);

    if (this.enabled) {
      this.s3 = new S3Client({
        region: 'auto',
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
    }
  }

  async uploadFile(file: Express.Multer.File | undefined, folder: string = 'media'): Promise<UploadResult> {
    this.validateFile(file);

    const safeFolder = this.sanitizeFolder(folder);
    const safeName = this.sanitizeFileName(file.originalname);
    const key = `${safeFolder}/${uuidv4()}-${safeName}`;

    if (!this.enabled) {
      return {
        url: `https://placehold.co/600x400/5B21B6/FFFFFF?text=${encodeURIComponent(safeFolder)}`,
        key,
        sizeBytes: file.size,
        mimeType: file.mimetype,
      };
    }

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        Metadata: {
          originalName: safeName,
          uploadedAt: new Date().toISOString(),
        },
      }),
    );

    const url = this.publicUrl
      ? `${this.publicUrl}/${key}`
      : `https://${this.bucket}.${this.config.get('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com/${key}`;

    return {
      url,
      key,
      sizeBytes: file.size,
      mimeType: file.mimetype,
    };
  }

  async deleteFile(key: string): Promise<void> {
    if (!this.enabled) return;

    await this.s3.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private validateFile(file?: Express.Multer.File): asserts file is Express.Multer.File {
    if (!file) {
      throw new BadRequestException('File is required.');
    }

    if (!file.buffer?.length) {
      throw new BadRequestException('Uploaded file is empty.');
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('File too large. Max 10MB.');
    }

    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(`Invalid file type: ${file.mimetype}.`);
    }
  }

  private sanitizeFolder(folder: string) {
    return folder
      .split('/')
      .map((part) => part.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64))
      .filter(Boolean)
      .join('/') || 'media';
  }

  private sanitizeFileName(fileName: string) {
    return fileName.replace(/[^a-zA-Z0-9.-]/g, '_').slice(0, 120) || 'upload';
  }
}
