import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import ShareableLink from '@/models/ShareableLink';
import { verifyToken, extractTokenFromHeader, hasPermission } from '@/lib/auth';
import { ApiResponse } from '@/types';
import { nanoid } from 'nanoid';

// GET - List all shareable links for the authenticated user
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    // Extract and verify JWT token
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader || undefined);

    if (!token) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Authorization token required' },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Check permissions (admin and superadmin can manage links)
    if (!hasPermission(decoded.role, ['superadmin', 'admin'])) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Insufficient permissions. Only admins can manage shareable links.' },
        { status: 403 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;

    // Find links created by this user (or all if superadmin)
    const query = decoded.role === 'superadmin' ? {} : { createdBy: decoded.userId };
    
    const links = await ShareableLink.find(query)
      .populate('createdBy', 'username email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await ShareableLink.countDocuments(query);

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Shareable links retrieved successfully',
      data: {
        links: links.map(link => ({
          _id: link._id.toString(),
          linkId: link.linkId,
          name: link.name,
          description: link.description,
          permissions: link.permissions,
          expiresAt: link.expiresAt,
          isActive: link.isActive,
          accessCount: link.accessCount,
          lastAccessedAt: link.lastAccessedAt,
          createdAt: link.createdAt,
          createdBy: link.createdBy
        })),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get shareable links error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new shareable link
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    // Extract and verify JWT token
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader || undefined);

    if (!token) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Authorization token required' },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Check permissions (admin and superadmin can create links)
    if (!hasPermission(decoded.role, ['superadmin', 'admin'])) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Insufficient permissions. Only admins can create shareable links.' },
        { status: 403 }
      );
    }

    const { name, description, expiresAt, permissions } = await request.json();

    // Validate required fields
    if (!name || !name.trim()) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Link name is required' },
        { status: 400 }
      );
    }

    // Generate unique link ID
    const linkId = nanoid(16); // 16 character unique ID

    // Create the shareable link
    const newLink = new ShareableLink({
      linkId,
      name: name.trim(),
      description: description?.trim(),
      createdBy: decoded.userId,
      permissions: {
        canSearch: permissions?.canSearch !== false, // Default true
        canAdd: permissions?.canAdd !== false, // Default true
        canDelete: false // Always false for security
      },
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isActive: true
    });

    await newLink.save();

    // Populate the createdBy field for response
    await newLink.populate('createdBy', 'username email');

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Shareable link created successfully',
      data: {
        _id: newLink._id.toString(),
        linkId: newLink.linkId,
        name: newLink.name,
        description: newLink.description,
        permissions: newLink.permissions,
        expiresAt: newLink.expiresAt,
        isActive: newLink.isActive,
        accessCount: newLink.accessCount,
        lastAccessedAt: newLink.lastAccessedAt,
        createdAt: newLink.createdAt,
        createdBy: newLink.createdBy,
        shareUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/public/${newLink.linkId}`
      }
    });

  } catch (error) {
    console.error('Create shareable link error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
