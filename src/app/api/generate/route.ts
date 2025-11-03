import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@clerk/nextjs/server';
import { processPDFFile } from '@/lib/pdf';
import { aiService } from '@/lib/ai-service';
import { supabaseService } from '@/lib/supabase-client';
import { handleFileUpload } from '@/lib/file-utils';
import {
  GenerationRequest,
  GenerationJob,
  Presentation,
  PresentationStatus,
  PRESENTATION_THEMES
} from '@/lib/types';
import { v4 as uuidv4 } from 'uuid';

// Rate limiting map (in production, use Redis or similar)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 5; // requests per hour
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour in milliseconds

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const userLimit = rateLimitMap.get(userId);

  if (!userLimit || now > userLimit.resetTime) {
    rateLimitMap.set(userId, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }

  if (userLimit.count >= RATE_LIMIT) {
    return false;
  }

  userLimit.count++;
  return true;
}

export async function POST(request: NextRequest) {
  try {
    // Get current user
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check rate limit
    if (!checkRateLimit(user.id)) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }

    // Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const instructions = formData.get('instructions') as string;
    const themeName = formData.get('theme') as string;
    const slideCount = formData.get('slideCount') ? parseInt(formData.get('slideCount') as string) : undefined;
    const language = formData.get('language') as 'en' | 'id' | 'both';
    const exportFormat = formData.get('exportFormat') as 'pptx' | 'pdf';

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'File is required' },
        { status: 400 }
      );
    }

    // Validate theme
    const theme = PRESENTATION_THEMES[themeName.toUpperCase() as keyof typeof PRESENTATION_THEMES] || PRESENTATION_THEMES.MODERN;

    // Create generation job
    const jobId = uuidv4();
    const job: GenerationJob = {
      id: jobId,
      userId: user.id,
      status: 'pending',
      progress: 0,
      currentStep: 'Initializing...',
      createdAt: new Date(),
      updatedAt: new Date(),
      estimatedCompletion: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes estimate
    };

    // Save job to database
    await supabaseService.saveJob(job);

    // Start processing in background
    processPresentationAsync({
      file,
      instructions,
      theme,
      slideCount,
      language,
      exportFormat,
      userId: user.id,
      jobId,
    }).catch(error => {
      console.error('Background processing error:', error);
    });

    return NextResponse.json({
      success: true,
      data: {
        jobId,
        status: 'pending',
        message: 'Presentation generation started. Check job status for updates.',
      },
    });

  } catch (error) {
    console.error('Generate API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

async function processPresentationAsync(params: {
  file: File;
  instructions?: string;
  theme: any;
  slideCount?: number;
  language?: 'en' | 'id' | 'both';
  exportFormat?: 'pptx' | 'pdf';
  userId: string;
  jobId: string;
}) {
  const { file, instructions, theme, slideCount, language, exportFormat, userId, jobId } = params;

  const updateJobProgress = async (status: PresentationStatus, progress: number, step: string, error?: string) => {
    await supabaseService.updateJobProgress(jobId, userId, {
      status,
      progress,
      currentStep: step,
      error,
    });
  };

  try {
    // Step 1: File processing
    await updateJobProgress('processing', 10, 'Processing uploaded file...');

    const processedFile = await handleFileUpload(file);
    const pdfContent = await processPDFFile(processedFile.buffer);

    if (!pdfContent.text || pdfContent.text.trim().length < 50) {
      throw new Error('The uploaded file does not contain enough readable text content');
    }

    // Step 2: Document analysis
    await updateJobProgress('analyzing', 25, 'Analyzing document content...');

    const analysis = await aiService.analyzeDocument(pdfContent.text, { language });

    if (!analysis.keyPoints || analysis.keyPoints.length === 0) {
      throw new Error('Unable to extract meaningful content from the document');
    }

    // Step 3: Slide generation
    await updateJobProgress('generating', 40, 'Generating presentation slides...');

    const slides = await aiService.generateSlides(analysis, {
      theme,
      slideCount,
      language,
      customInstructions: instructions,
      temperature: 0.3,
    });

    if (!slides || slides.length === 0) {
      throw new Error('Failed to generate presentation slides');
    }

    // Step 4: Create presentation object
    await updateJobProgress('generating', 80, 'Finalizing presentation...');

    const presentation: Presentation = {
      id: uuidv4(),
      title: analysis.summary.split('.')[0] || 'Generated Presentation',
      description: analysis.summary,
      slides,
      theme,
      metadata: {
        createdAt: new Date(),
        updatedAt: new Date(),
        userId,
        sourceFile: processedFile.metadata.name,
        processingTime: 0, // Will be calculated
        slideCount: slides.length,
        estimatedDuration: slides.reduce((total, slide) =>
          total + (slide.metadata?.estimatedDuration || 60), 0) / 60,
      },
      status: 'completed',
    };

    // Calculate processing time
    presentation.metadata.processingTime = Date.now() - new Date(jobId).getTime();

    // Step 5: Save presentation
    await updateJobProgress('generating', 90, 'Saving presentation...');

    await supabaseService.savePresentation(presentation, userId);

    // Step 6: Complete job
    await updateJobProgress('completed', 100, 'Presentation generated successfully!');

    console.log(`Presentation generation completed for job ${jobId}`);

  } catch (error) {
    console.error(`Presentation generation failed for job ${jobId}:`, error);
    await updateJobProgress(
      'failed',
      0,
      'Generation failed',
      error instanceof Error ? error.message : 'Unknown error'
    );
  }
}

// GET endpoint for job status
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');

    if (!jobId) {
      return NextResponse.json(
        { success: false, error: 'Job ID is required' },
        { status: 400 }
      );
    }

    const job = await supabaseService.getJob(jobId, user.id);

    if (!job) {
      return NextResponse.json(
        { success: false, error: 'Job not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: job.id,
        status: job.status,
        progress: job.progress,
        currentStep: job.currentStep,
        error: job.error,
        result: job.result,
        createdAt: job.createdAt,
        updatedAt: job.updatedAt,
        estimatedCompletion: job.estimatedCompletion,
      },
    });

  } catch (error) {
    console.error('Job status API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}