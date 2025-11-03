import { fileTypeFromBuffer } from 'file-type';
import { lookup } from 'mime-types';

export interface FileValidationResult {
  isValid: boolean;
  error?: string;
  metadata: {
    size: number;
    type: string;
    name?: string;
  };
}

export interface ProcessedFile {
  buffer: Buffer;
  metadata: {
    name: string;
    size: number;
    type: string;
    lastModified?: Date;
  };
}

export class FileProcessor {
  private static readonly MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
  private static readonly ALLOWED_MIME_TYPES = [
    'application/pdf',
    // Add other allowed types if needed
  ];

  /**
   * Validate uploaded file
   */
  static async validateFile(
    file: File | Buffer,
    filename?: string
  ): Promise<FileValidationResult> {
    try {
      let buffer: Buffer;
      let name: string;
      let size: number;

      if (file instanceof File) {
        buffer = Buffer.from(await file.arrayBuffer());
        name = file.name;
        size = file.size;
      } else {
        buffer = file;
        name = filename || 'unknown';
        size = buffer.length;
      }

      // Check file size
      if (size > this.MAX_FILE_SIZE) {
        return {
          isValid: false,
          error: `File size exceeds ${this.MAX_FILE_SIZE / 1024 / 1024}MB limit`,
          metadata: { size, type: 'unknown', name },
        };
      }

      // Check file type
      const fileType = await fileTypeFromBuffer(buffer);
      const mimeType = fileType?.mime || lookup(name);

      if (!mimeType || !this.ALLOWED_MIME_TYPES.includes(mimeType)) {
        return {
          isValid: false,
          error: `File type not supported. Allowed types: ${this.ALLOWED_MIME_TYPES.join(', ')}`,
          metadata: { size, type: mimeType || 'unknown', name },
        };
      }

      return {
        isValid: true,
        metadata: {
          size,
          type: mimeType,
          name,
        },
      };
    } catch (error) {
      return {
        isValid: false,
        error: `File validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        metadata: { size: 0, type: 'unknown', name: filename },
      };
    }
  }

  /**
   * Process uploaded file and return standardized format
   */
  static async processFile(
    file: File,
    maxSize: number = this.MAX_FILE_SIZE
  ): Promise<ProcessedFile> {
    // Validate file first
    const validation = await this.validateFile(file);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    // Convert to buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    return {
      buffer,
      metadata: {
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: new Date(file.lastModified),
      },
    };
  }

  /**
   * Generate unique filename
   */
  static generateUniqueFilename(originalName: string): string {
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 8);
    const extension = originalName.split('.').pop() || '';
    const baseName = originalName.split('.').slice(0, -1).join('.');

    return `${baseName}_${timestamp}_${randomString}.${extension}`;
  }

  /**
   * Format file size for display
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Check if file is likely to contain images (based on PDF metadata)
   */
  static async checkPDFHasImages(buffer: Buffer): Promise<boolean> {
    try {
      // Simple heuristic: check for common image-related patterns in PDF
      const pdfString = buffer.toString('binary');

      // Look for image-related keywords in PDF
      const imagePatterns = [
        /\/Subtype\s*\/Image/,
        /\/Filter\s*\/DCTDecode/,
        /\/Filter\s*\/CCITTFaxDecode/,
        /\/Filter\s*\/JPXDecode/,
        /\/BitsPerComponent/,
      ];

      return imagePatterns.some(pattern => pattern.test(pdfString));
    } catch (error) {
      console.error('Error checking PDF for images:', error);
      return false; // Assume no images on error
    }
  }

  /**
   * Extract text metadata from PDF
   */
  static extractPDFMetadata(buffer: Buffer): {
    title?: string;
    author?: string;
    subject?: string;
    creator?: string;
    producer?: string;
    creationDate?: Date;
    modificationDate?: Date;
  } {
    try {
      const pdfString = buffer.toString('binary');
      const metadata: any = {};

      // Extract common PDF metadata fields
      const metadataPatterns = [
        { key: 'title', pattern: /\/Title\s*\(([^)]+)\)/ },
        { key: 'author', pattern: /\/Author\s*\(([^)]+)\)/ },
        { key: 'subject', pattern: /\/Subject\s*\(([^)]+)\)/ },
        { key: 'creator', pattern: /\/Creator\s*\(([^)]+)\)/ },
        { key: 'producer', pattern: /\/Producer\s*\(([^)]+)\)/ },
      ];

      metadataPatterns.forEach(({ key, pattern }) => {
        const match = pdfString.match(pattern);
        if (match && match[1]) {
          metadata[key] = match[1];
        }
      });

      // Extract dates (simplified)
      const datePattern = /\/(CreationDate|ModDate)\s*\(D:(\d+)\)/;
      const dateMatch = pdfString.match(datePattern);
      if (dateMatch && dateMatch[2]) {
        const dateStr = dateMatch[2];
        // Simple PDF date parsing (format: YYYYMMDDHHmmSS)
        if (dateStr.length >= 8) {
          const year = parseInt(dateStr.substring(0, 4));
          const month = parseInt(dateStr.substring(4, 6)) - 1; // JS months are 0-indexed
          const day = parseInt(dateStr.substring(6, 8));
          const date = new Date(year, month, day);

          if (dateMatch[1] === 'CreationDate') {
            metadata.creationDate = date;
          } else {
            metadata.modificationDate = date;
          }
        }
      }

      return metadata;
    } catch (error) {
      console.error('Error extracting PDF metadata:', error);
      return {};
    }
  }
}

/**
 * Utility function to handle file uploads with proper validation
 */
export async function handleFileUpload(
  file: File,
  maxSize: number = 50 * 1024 * 1024
): Promise<ProcessedFile> {
  try {
    return await FileProcessor.processFile(file, maxSize);
  } catch (error) {
    throw new Error(`File upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Create a safe filename for storage
 */
export function createSafeFilename(filename: string): string {
  // Remove special characters and replace with underscores
  return filename
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .replace(/_{2,}/g, '_')
    .toLowerCase();
}

/**
 * Generate file hash for deduplication (simplified)
 */
export async function generateFileHash(buffer: Buffer): Promise<string> {
  // Simple hash generation - in production, use crypto.createHash
  const encoder = new TextEncoder();
  const data = encoder.encode(buffer.toString('base64'));

  // Simple XOR-based hash (for demonstration)
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    hash = ((hash << 5) - hash) + data[i];
    hash = hash & hash; // Convert to 32-bit integer
  }

  return Math.abs(hash).toString(16);
}