import puppeteer from 'puppeteer';
import PptxGenJS from 'pptxgenjs';
import { Presentation, PresentationSlide } from './types';
import { ExportOptions, ExportResult } from './types';
import { v4 as uuidv4 } from 'uuid';

export class ExportService {
  private browser: puppeteer.Browser | null = null;

  /**
   * Initialize browser for PDF generation
   */
  private async initializeBrowser(): Promise<puppeteer.Browser> {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--single-process',
          '--disable-gpu',
        ],
      });
    }
    return this.browser;
  }

  /**
   * Close browser instance
   */
  async closeBrowser(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  /**
   * Convert HTML slide to image
   */
  private async slideToImage(
    slide: PresentationSlide,
    theme: any,
    options: ExportOptions
  ): Promise<Buffer> {
    const browser = await this.initializeBrowser();
    const page = await browser.newPage();

    try {
      // Set viewport size (16:9 aspect ratio)
      await page.setViewport({
        width: 1920,
        height: 1080,
        deviceScaleFactor: 2,
      });

      // Create complete HTML document
      const html = this.createCompleteSlideHTML(slide, theme);

      // Set content and wait for load
      await page.setContent(html, {
        waitUntil: ['networkidle0', 'domcontentloaded'],
      });

      // Wait for any fonts to load
      await page.evaluate(async () => {
        await document.fonts.ready;
      });

      // Take screenshot
      const screenshot = await page.screenshot({
        type: 'png',
        fullPage: false,
        omitBackground: false,
      });

      return screenshot as Buffer;
    } finally {
      await page.close();
    }
  }

  /**
   * Create complete HTML document for a slide
   */
  private createCompleteSlideHTML(slide: PresentationSlide, theme: any): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${slide.title}</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Roboto:wght@400;500;700&family=Open+Sans:wght@400;600;700&family=Poppins:wght@400;500;600;700&display=swap');

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            width: 1920px;
            height: 1080px;
            overflow: hidden;
            background-color: ${theme.backgroundColor};
            font-family: ${theme.fontFamily};
            color: ${theme.textColor};
        }

        .slide {
            width: 100%;
            height: 100%;
            padding: 60px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            position: relative;
        }

        ${slide.cssContent}

        /* Additional styles for better export */
        .slide h1 {
            font-size: 64px;
            font-weight: 700;
            margin-bottom: 30px;
            color: ${theme.primaryColor};
            line-height: 1.2;
        }

        .slide h2 {
            font-size: 48px;
            font-weight: 600;
            margin-bottom: 24px;
            color: ${theme.primaryColor};
            line-height: 1.3;
        }

        .slide h3 {
            font-size: 36px;
            font-weight: 600;
            margin-bottom: 20px;
            color: ${theme.secondaryColor};
            line-height: 1.4;
        }

        .slide p {
            font-size: 28px;
            line-height: 1.6;
            margin-bottom: 20px;
            max-width: 90%;
        }

        .slide ul, .slide ol {
            font-size: 28px;
            line-height: 1.6;
            margin-left: 40px;
            margin-bottom: 20px;
        }

        .slide li {
            margin-bottom: 16px;
        }

        .slide .highlight {
            color: ${theme.primaryColor};
            font-weight: 600;
        }

        .slide .accent {
            color: ${theme.secondaryColor};
            font-weight: 500;
        }

        /* Animations disabled for export */
        * {
            animation: none !important;
            transition: none !important;
        }
    </style>
</head>
<body>
    ${slide.htmlContent}
</body>
</html>
    `.trim();
  }

  /**
   * Export presentation to PowerPoint
   */
  async exportToPowerPoint(
    presentation: Presentation,
    options: ExportOptions = { format: 'pptx', quality: 'high' }
  ): Promise<ExportResult> {
    try {
      const pptx = new PptxGenJS();
      const fileName = `${presentation.title.replace(/[^a-zA-Z0-9]/g, '_')}.pptx`;

      // Set presentation metadata
      pptx.author = 'BikinPPT.ai';
      pptx.company = 'BikinPPT.ai';
      pptx.title = presentation.title;
      pptx.subject = presentation.description || '';

      // Add slides
      for (let i = 0; i < presentation.slides.length; i++) {
        const slide = presentation.slides[i];

        // Create slide
        const pptxSlide = pptx.addSlide();

        // Convert slide to image
        const slideImage = await this.slideToImage(slide, presentation.theme, options);

        // Add image to slide
        pptxSlide.addImage({
          data: `data:image/png;base64,${slideImage.toString('base64')}`,
          x: 0,
          y: 0,
          w: 10,
          h: 5.625, // 16:9 ratio
        });

        // Add slide number
        pptxSlide.addText(`${i + 1}`, {
          x: 9.5,
          y: 5.4,
          fontSize: 12,
          color: '666666',
        });
      }

      // Generate file
      const buffer = await pptx.writeFile({ outputType: 'nodebuffer' });

      // Create result
      const result: ExportResult = {
        fileUrl: `data:application/vnd.openxmlformats-officedocument.presentationml.presentation;base64,${buffer.toString('base64')}`,
        fileName,
        fileSize: buffer.length,
        format: 'pptx',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      };

      return result;
    } catch (error) {
      console.error('PowerPoint export error:', error);
      throw new Error(`Failed to export PowerPoint: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Export presentation to PDF
   */
  async exportToPDF(
    presentation: Presentation,
    options: ExportOptions = { format: 'pdf', quality: 'high' }
  ): Promise<ExportResult> {
    const browser = await this.initializeBrowser();
    const page = await browser.newPage();

    try {
      // Set viewport
      await page.setViewport({
        width: 1920,
        height: 1080,
        deviceScaleFactor: 2,
      });

      // Create complete HTML document with all slides
      const html = this.createCompletePresentationHTML(presentation);

      // Set content
      await page.setContent(html, {
        waitUntil: ['networkidle0', 'domcontentloaded'],
      });

      // Wait for fonts
      await page.evaluate(async () => {
        await document.fonts.ready;
      });

      // Generate PDF
      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '0.5in',
          bottom: '0.5in',
          left: '0.5in',
          right: '0.5in',
        },
        preferCSSPageSize: true,
      });

      const fileName = `${presentation.title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;

      const result: ExportResult = {
        fileUrl: `data:application/pdf;base64,${pdfBuffer.toString('base64')}`,
        fileName,
        fileSize: pdfBuffer.length,
        format: 'pdf',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      };

      return result;
    } finally {
      await page.close();
    }
  }

  /**
   * Create complete HTML document for entire presentation
   */
  private createCompletePresentationHTML(presentation: Presentation): string {
    const slidesHTML = presentation.slides.map((slide, index) => `
      <div class="slide-page" data-slide="${index + 1}">
        ${this.createCompleteSlideHTML(slide, presentation.theme)}
      </div>
    `).join('');

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${presentation.title}</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Roboto:wght@400;500;700&family=Open+Sans:wght@400;600;700&family=Poppins:wght@400;500;600;700&display=swap');

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: ${presentation.theme.fontFamily};
            background: white;
        }

        .slide-page {
            width: 100vw;
            height: 100vh;
            page-break-after: always;
            page-break-inside: avoid;
        }

        @media print {
            .slide-page {
                width: 210mm;
                height: 148.5mm; /* A4 landscape ratio */
                page-break-after: always;
                page-break-inside: avoid;
            }
        }

        /* Print-specific styles */
        @media print {
            * {
                -webkit-print-color-adjust: exact !important;
                color-adjust: exact !important;
            }
        }
    </style>
</head>
<body>
    ${slidesHTML}
</body>
</html>
    `.trim();
  }

  /**
   * Export presentation with fallback handling
   */
  async exportPresentation(
    presentation: Presentation,
    options: ExportOptions
  ): Promise<ExportResult> {
    try {
      switch (options.format) {
        case 'pptx':
          return await this.exportToPowerPoint(presentation, options);
        case 'pdf':
          return await this.exportToPDF(presentation, options);
        default:
          throw new Error(`Unsupported export format: ${options.format}`);
      }
    } catch (error) {
      console.error('Export failed:', error);
      throw error;
    }
  }

  /**
   * Clean up temporary files
   */
  async cleanup(): Promise<void> {
    await this.closeBrowser();
  }
}

// Singleton instance
export const exportService = new ExportService();