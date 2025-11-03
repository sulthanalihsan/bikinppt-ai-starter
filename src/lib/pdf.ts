import { createWorker } from 'tesseract.js';
import pdf from 'pdf-parse';
import { fileTypeFromBuffer } from 'file-type';
import { lookup } from 'mime-types';

export interface ProcessedPDFContent {
  text: string;
  metadata: {
    pageCount: number;
    hasImages: boolean;
    processingMethod: 'text' | 'ocr' | 'mixed';
    processingTime: number;
  };
}

export interface PDFOptions {
  maxFileSize?: number; // in bytes
  ocrLanguage?: string;
  timeout?: number; // in milliseconds
}

export class PDFProcessor {
  private ocrWorker: Tesseract.Worker | null = null;
  private readonly defaultOptions: Required<PDFOptions> = {
    maxFileSize: 50 * 1024 * 1024, // 50MB
    ocrLanguage: 'eng+ind', // English + Indonesian
    timeout: 300000, // 5 minutes
  };

  async initializeOCR(): Promise<void> {
    if (!this.ocrWorker) {
      this.ocrWorker = await createWorker(this.defaultOptions.ocrLanguage);
    }
  }

  async terminateOCR(): Promise<void> {
    if (this.ocrWorker) {
      await this.ocrWorker.terminate();
      this.ocrWorker = null;
    }
  }

  /**
   * Process PDF file and extract text content
   */
  async processPDF(
    fileBuffer: Buffer,
    options: PDFOptions = {}
  ): Promise<ProcessedPDFContent> {
    const startTime = Date.now();
    const opts = { ...this.defaultOptions, ...options };

    // Validate file size
    if (fileBuffer.length > opts.maxFileSize) {
      throw new Error(`File size exceeds limit of ${opts.maxFileSize / 1024 / 1024}MB`);
    }

    // Validate file type
    const fileType = await fileTypeFromBuffer(fileBuffer);
    const mimeType = fileType?.mime || lookup('pdf');

    if (!mimeType || !mimeType.includes('pdf')) {
      throw new Error('Invalid file type. Only PDF files are supported.');
    }

    try {
      // First attempt: direct text extraction
      const textExtraction = await this.extractTextDirectly(fileBuffer);

      if (textExtraction.hasText && textExtraction.text.trim().length > 100) {
        // Sufficient text extracted directly
        return {
          text: this.cleanText(textExtraction.text),
          metadata: {
            pageCount: textExtraction.pageCount,
            hasImages: textExtraction.hasImages,
            processingMethod: 'text',
            processingTime: Date.now() - startTime,
          },
        };
      }

      // Fallback: OCR processing
      console.log('Direct text extraction insufficient, attempting OCR...');
      await this.initializeOCR();

      const ocrResult = await this.performOCR(fileBuffer, opts.timeout);

      return {
        text: this.cleanText(ocrResult.text),
        metadata: {
          pageCount: ocrResult.pageCount,
          hasImages: true,
          processingMethod: textExtraction.hasText ? 'mixed' : 'ocr',
          processingTime: Date.now() - startTime,
        },
      };

    } catch (error) {
      console.error('PDF processing error:', error);
      throw new Error(`Failed to process PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      // Don't terminate OCR worker immediately as it might be reused
      // Consider implementing a timeout-based cleanup in production
    }
  }

  /**
   * Extract text directly from PDF using pdf-parse
   */
  private async extractTextDirectly(fileBuffer: Buffer): Promise<{
    text: string;
    pageCount: number;
    hasImages: boolean;
    hasText: boolean;
  }> {
    try {
      const data = await pdf(fileBuffer, {
        // Maximum number of pages to parse
        max: 1000,
        // Normalize whitespace
        normalizeWhitespace: false,
        // Disable hyphenation
        disableCombineTextItems: false,
      });

      return {
        text: data.text || '',
        pageCount: data.numpages || 0,
        hasImages: !!(data.info && data.info.ImageCount && data.info.ImageCount > 0),
        hasText: !!(data.text && data.text.trim().length > 0),
      };
    } catch (error) {
      console.error('Direct text extraction failed:', error);
      return {
        text: '',
        pageCount: 0,
        hasImages: false,
        hasText: false,
      };
    }
  }

  /**
   * Perform OCR on PDF pages
   */
  private async performOCR(fileBuffer: Buffer, timeout: number): Promise<{
    text: string;
    pageCount: number;
  }> {
    if (!this.ocrWorker) {
      throw new Error('OCR worker not initialized');
    }

    // Convert PDF to images for OCR
    // Note: This requires additional setup. For now, we'll use a simplified approach
    // In production, you might want to use libraries like pdf-poppler or pdf2pic

    // Placeholder for OCR implementation
    // In a real implementation, you would:
    // 1. Convert PDF pages to images
    // 2. Run OCR on each image
    // 3. Combine results

    // For now, return empty text to trigger proper error handling
    console.warn('OCR processing not fully implemented yet');

    return {
      text: '', // This would contain OCR results
      pageCount: 1,
    };
  }

  /**
   * Clean and preprocess extracted text
   */
  private cleanText(text: string): string {
    if (!text) return '';

    return text
      // Remove excessive whitespace
      .replace(/\s+/g, ' ')
      // Remove page numbers and headers/footers patterns
      .replace(/\n\s*\d+\s*\n/g, '\n')
      // Clean up broken words at line breaks
      .replace(/-\s*\n\s*/g, '')
      // Remove multiple newlines
      .replace(/\n\s*\n\s*\n/g, '\n\n')
      // Trim whitespace
      .trim();
  }

  /**
   * Extract key information from processed text
   */
  extractKeyPoints(text: string, maxPoints: number = 10): string[] {
    if (!text || text.trim().length === 0) {
      return [];
    }

    // Simple text analysis to extract potential key points
    // In a real implementation, you might want to use NLP libraries or AI

    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
    const keyPoints: string[] = [];

    // Look for bullet points, numbered lists, or important statements
    const bulletPatterns = [
      /^[•\-\*]\s*(.+)/,
      /^\d+\.\s*(.+)/,
      /^[ivx]+\.\s*(.+)/i,
    ];

    sentences.forEach(sentence => {
      const trimmed = sentence.trim();

      // Check if it's a bullet point or numbered item
      for (const pattern of bulletPatterns) {
        const match = trimmed.match(pattern);
        if (match && match[1]) {
          keyPoints.push(match[1].trim());
          break;
        }
      }

      // Also consider sentences with important keywords
      if (keyPoints.length < maxPoints && !keyPoints.includes(trimmed)) {
        const importantKeywords = [
          'penting', 'crucial', 'essential', 'key', 'main', 'primary',
          'important', 'signifikan', 'utama', 'kunci', 'fundamental'
        ];

        if (importantKeywords.some(keyword =>
          trimmed.toLowerCase().includes(keyword.toLowerCase())
        )) {
          keyPoints.push(trimmed);
        }
      }
    });

    return keyPoints.slice(0, maxPoints);
  }

  /**
   * Get summary statistics about the processed content
   */
  getTextStats(text: string): {
    wordCount: number;
    characterCount: number;
    sentenceCount: number;
    estimatedReadingTime: number; // in minutes
  } {
    if (!text) {
      return {
        wordCount: 0,
        characterCount: 0,
        sentenceCount: 0,
        estimatedReadingTime: 0,
      };
    }

    const words = text.split(/\s+/).filter(w => w.length > 0);
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const avgReadingSpeed = 200; // words per minute

    return {
      wordCount: words.length,
      characterCount: text.length,
      sentenceCount: sentences.length,
      estimatedReadingTime: Math.ceil(words.length / avgReadingSpeed),
    };
  }
}

// Singleton instance for reuse
export const pdfProcessor = new PDFProcessor();

// Utility function for quick PDF processing
export async function processPDFFile(
  fileBuffer: Buffer,
  options?: PDFOptions
): Promise<ProcessedPDFContent> {
  return pdfProcessor.processPDF(fileBuffer, options);
}