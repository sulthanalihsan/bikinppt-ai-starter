import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@clerk/nextjs/server';
import { supabaseService } from '@/lib/supabase-client';

// GET - Get specific presentation
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Presentation ID is required' },
        { status: 400 }
      );
    }

    const presentation = await supabaseService.getPresentation(id, user.id);

    if (!presentation) {
      return NextResponse.json(
        { success: false, error: 'Presentation not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: presentation,
    });

  } catch (error) {
    console.error('Get presentation API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

// PUT - Update presentation
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = params;
    const body = await request.json();
    const { title, description, slides, theme } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Presentation ID is required' },
        { status: 400 }
      );
    }

    // Get existing presentation
    const existingPresentation = await supabaseService.getPresentation(id, user.id);
    if (!existingPresentation) {
      return NextResponse.json(
        { success: false, error: 'Presentation not found' },
        { status: 404 }
      );
    }

    // Update presentation with new data
    const updatedPresentation = {
      ...existingPresentation,
      title: title || existingPresentation.title,
      description: description !== undefined ? description : existingPresentation.description,
      slides: slides || existingPresentation.slides,
      theme: theme || existingPresentation.theme,
      metadata: {
        ...existingPresentation.metadata,
        updatedAt: new Date(),
        slideCount: slides ? slides.length : existingPresentation.slides.length,
      },
    };

    // Save updated presentation
    await supabaseService.savePresentation(updatedPresentation, user.id);

    return NextResponse.json({
      success: true,
      data: {
        id: updatedPresentation.id,
        title: updatedPresentation.title,
        description: updatedPresentation.description,
        slideCount: updatedPresentation.slides.length,
        theme: updatedPresentation.theme.name,
        updatedAt: updatedPresentation.metadata.updatedAt,
      },
    });

  } catch (error) {
    console.error('Update presentation API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

// DELETE - Delete presentation
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Presentation ID is required' },
        { status: 400 }
      );
    }

    // Verify presentation exists and belongs to user
    const presentation = await supabaseService.getPresentation(id, user.id);
    if (!presentation) {
      return NextResponse.json(
        { success: false, error: 'Presentation not found' },
        { status: 404 }
      );
    }

    // Delete presentation
    await supabaseService.deletePresentation(id, user.id);

    return NextResponse.json({
      success: true,
      data: {
        id,
        message: 'Presentation deleted successfully',
      },
    });

  } catch (error) {
    console.error('Delete presentation API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}