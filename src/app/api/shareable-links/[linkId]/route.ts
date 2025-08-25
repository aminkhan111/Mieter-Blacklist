import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import ShareableLink from '@/models/ShareableLink';
import { ApiResponse } from '@/types';

// GET - Validate and get shareable link information (public endpoint)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ linkId: string }> }
) {
  try {
    await connectDB();

    const { linkId } = await params;

    if (!linkId) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Link ID is required' },
        { status: 400 }
      );
    }

    // Find the shareable link
    const link = await ShareableLink.findOne({ linkId }).populate('createdBy', 'username email');

    if (!link) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Shareable link not found' },
        { status: 404 }
      );
    }

    // Check if link is valid
    if (!link.isValid()) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'This shareable link has expired or is no longer active' },
        { status: 410 } // Gone
      );
    }

    // Record access (don't await to avoid slowing down the response)
    link.recordAccess().catch(console.error);

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Shareable link validated successfully',
      data: {
        linkId: link.linkId,
        name: link.name,
        description: link.description,
        permissions: link.permissions,
        expiresAt: link.expiresAt,
        createdBy: {
          username: link.createdBy.username,
          email: link.createdBy.email
        },
        createdAt: link.createdAt
      }
    });

  } catch (error) {
    console.error('Get shareable link error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT - Update shareable link (authenticated endpoint)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ linkId: string }> }
) {
  try {
    await connectDB();

    // This would require authentication - implement if needed
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Not implemented yet' },
      { status: 501 }
    );

  } catch (error) {
    console.error('Update shareable link error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Delete/deactivate shareable link (authenticated endpoint)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ linkId: string }> }
) {
  try {
    await connectDB();

    // This would require authentication - implement if needed
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Not implemented yet' },
      { status: 501 }
    );

  } catch (error) {
    console.error('Delete shareable link error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
