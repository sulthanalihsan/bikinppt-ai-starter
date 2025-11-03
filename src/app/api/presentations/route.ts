import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@clerk/nextjs/server';
import { supabaseService } from '@/lib/supabase-client';
import { Presentation, PresentationStatus } from '@/lib/types';

// GET - List presentations for current user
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
    const status = searchParams.get('status') as PresentationStatus | null;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const offset = searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : undefined;

    const presentations = await supabaseService.getUserPresentations(user.id, {
      status: status || undefined,
      limit,
      offset,
    });

    // Return simplified presentation data for list view
    const simplifiedPresentations = presentations.map(p => ({
      id: p.id,
      title: p.title,
      description: p.description,
      slideCount: p.slides.length,
      theme: p.theme.name,
      status: p.status,
      createdAt: p.metadata.createdAt,
      updatedAt: p.metadata.updatedAt,
      estimatedDuration: p.metadata.estimatedDuration,
      sourceFile: p.metadata.sourceFile,
    }));

    return NextResponse.json({
      success: true,
      data: simplifiedPresentations,
      count: simplifiedPresentations.length,
    });

  } catch (error) {
    console.error('Presentations list API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

// POST - Create new presentation (alternative to generate endpoint)
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { title, description, slides, theme } = body;

    // Validate required fields
    if (!title || !slides || !Array.isArray(slides) || !theme) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: title, slides, theme' },
        { status: 400 }
      );
    }

    if (slides.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Presentation must have at least one slide' },
        { status: 400 }
      );
    }

    // Create presentation object
    const presentation: Presentation = {
      id: `pres_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title,
      description,
      slides,
      theme,
      metadata: {
        createdAt: new Date(),
        updatedAt: new Date(),
        userId: user.id,
        processingTime: 0,
        slideCount: slides.length,
        estimatedDuration: slides.reduce((total: number, slide: any) =>
          total + (slide.metadata?.estimatedDuration || 60), 0) / 60,
      },
      status: 'completed',
    };

    // Save to database
    const presentationId = await supabaseService.savePresentation(presentation, user.id);

    return NextResponse.json({
      success: true,
      data: {
        id: presentationId,
        title: presentation.title,
        description: presentation.description,
        slideCount: presentation.slides.length,
        theme: presentation.theme.name,
        status: presentation.status,
        createdAt: presentation.metadata.createdAt,
      },
    });

  } catch (error) {
    console.error('Create presentation API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}