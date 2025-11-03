import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@clerk/nextjs/server';
import { supabaseService } from '@/lib/supabase-client';
import { exportService } from '@/lib/export-service';
import { ExportOptions } from '@/lib/types';

export async function GET(
  request: NextRequest,
  { params }: { params: { format: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { format } = params;
    const { searchParams } = new URL(request.url);
    const presentationId = searchParams.get('presentationId');

    if (!presentationId) {
      return NextResponse.json(
        { success: false, error: 'Presentation ID is required' },
        { status: 400 }
      );
    }

    if (!['pptx', 'pdf'].includes(format)) {
      return NextResponse.json(
        { success: false, error: 'Invalid format. Supported formats: pptx, pdf' },
        { status: 400 }
      );
    }

    // Get presentation from database
    const presentation = await supabaseService.getPresentation(presentationId, user.id);
    if (!presentation) {
      return NextResponse.json(
        { success: false, error: 'Presentation not found' },
        { status: 404 }
      );
    }

    // Check if presentation is completed
    if (presentation.status !== 'completed') {
      return NextResponse.json(
        { success: false, error: 'Presentation is not ready for export' },
        { status: 400 }
      );
    }

    // Export presentation
    const exportOptions: ExportOptions = {
      format: format as 'pptx' | 'pdf',
      quality: 'high',
    };

    const result = await exportService.exportPresentation(presentation, exportOptions);

    // Parse the data URL
    const matches = result.fileUrl.match(/^data:(.+);base64,(.+)$/);
    if (!matches) {
      throw new Error('Invalid export result format');
    }

    const mimeType = matches[1];
    const base64Data = matches[2];
    const buffer = Buffer.from(base64Data, 'base64');

    // Return file
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Disposition': `attachment; filename="${result.fileName}"`,
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });

  } catch (error) {
    console.error('Download API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { format: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { format } = params;
    const body = await request.json();
    const { presentationId, options = {} } = body;

    if (!presentationId) {
      return NextResponse.json(
        { success: false, error: 'Presentation ID is required' },
        { status: 400 }
      );
    }

    if (!['pptx', 'pdf'].includes(format)) {
      return NextResponse.json(
        { success: false, error: 'Invalid format. Supported formats: pptx, pdf' },
        { status: 400 }
      );
    }

    // Get presentation from database
    const presentation = await supabaseService.getPresentation(presentationId, user.id);
    if (!presentation) {
      return NextResponse.json(
        { success: false, error: 'Presentation not found' },
        { status: 404 }
      );
    }

    // Check if presentation is completed
    if (presentation.status !== 'completed') {
      return NextResponse.json(
        { success: false, error: 'Presentation is not ready for export' },
        { status: 400 }
      );
    }

    // Start export process asynchronously
    const exportOptions: ExportOptions = {
      format: format as 'pptx' | 'pdf',
      quality: options.quality || 'high',
      includeNotes: options.includeNotes || false,
      includeAnimations: options.includeAnimations || false,
    };

    // For now, return the download URL
    // In production, you might want to implement a job queue for large presentations
    const downloadUrl = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/download/${format}?presentationId=${presentationId}`;

    return NextResponse.json({
      success: true,
      data: {
        downloadUrl,
        format,
        estimatedSize: presentation.slides.length * (format === 'pdf' ? 50000 : 100000), // Rough estimate
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
      },
    });

  } catch (error) {
    console.error('Export request API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}