import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@clerk/nextjs/server';
import { supabaseService } from '@/lib/supabase-client';

export async function GET(
  request: NextRequest,
  { params }: { params: { jobId: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { jobId } = params;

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

    // Calculate progress percentage based on status
    let progressPercentage = job.progress;
    if (job.status === 'pending') progressPercentage = 0;
    else if (job.status === 'completed') progressPercentage = 100;
    else if (job.status === 'failed') progressPercentage = 0;

    return NextResponse.json({
      success: true,
      data: {
        id: job.id,
        status: job.status,
        progress: progressPercentage,
        currentStep: job.currentStep,
        error: job.error,
        result: job.result ? {
          id: job.result.id,
          title: job.result.title,
          description: job.result.description,
          slideCount: job.result.slides.length,
          theme: job.result.theme.name,
          createdAt: job.result.metadata.createdAt,
          estimatedDuration: job.result.metadata.estimatedDuration,
        } : null,
        createdAt: job.createdAt,
        updatedAt: job.updatedAt,
        estimatedCompletion: job.estimatedCompletion,
        // Add helpful status information
        isComplete: job.status === 'completed',
        hasError: job.status === 'failed',
        canRetry: ['failed', 'cancelled'].includes(job.status),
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

export async function DELETE(
  request: NextRequest,
  { params }: { params: { jobId: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { jobId } = params;

    if (!jobId) {
      return NextResponse.json(
        { success: false, error: 'Job ID is required' },
        { status: 400 }
      );
    }

    // Check if job exists and belongs to user
    const job = await supabaseService.getJob(jobId, user.id);
    if (!job) {
      return NextResponse.json(
        { success: false, error: 'Job not found' },
        { status: 404 }
      );
    }

    // Only allow cancellation of pending or processing jobs
    if (!['pending', 'processing', 'analyzing', 'generating'].includes(job.status)) {
      return NextResponse.json(
        { success: false, error: 'Cannot cancel job in current status' },
        { status: 400 }
      );
    }

    // Update job status to cancelled
    await supabaseService.updateJobProgress(jobId, user.id, {
      status: 'cancelled',
      currentStep: 'Job cancelled by user',
    });

    return NextResponse.json({
      success: true,
      data: {
        id: jobId,
        status: 'cancelled',
        message: 'Job cancelled successfully',
      },
    });

  } catch (error) {
    console.error('Job cancellation API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}