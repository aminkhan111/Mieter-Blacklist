import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { verifyToken, extractTokenFromHeader, hasPermission } from '@/lib/auth';
import { ApiResponse } from '@/types';

interface UserDocument {
  _id: unknown;
  username: string;
  email: string;
  role: string;
  createdAt: Date;
}

// GET all users (Super Admin and Admin only)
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

    // Check permissions (only superadmin and admin can view users)
    if (!hasPermission(decoded.role, ['superadmin', 'admin'])) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    // Get pagination parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const role = searchParams.get('role');

    // Build filter
    const filter: Record<string, unknown> = {};
    if (role && ['superadmin', 'admin', 'company'].includes(role)) {
      filter.role = role;
    }

    // If admin, only show company users
    if (decoded.role === 'admin') {
      filter.role = 'company';
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get users
    const [users, totalCount] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter)
    ]);

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Users retrieved successfully',
      data: {
        users: (users as unknown as UserDocument[]).map((user) => ({
          _id: (user._id as { toString(): string }).toString(),
          username: user.username,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt
        })),
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          hasNextPage,
          hasPrevPage,
          limit
        }
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE user (Super Admin only)
export async function DELETE(request: NextRequest) {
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

    // Check permissions (only superadmin can delete users)
    if (!hasPermission(decoded.role, ['superadmin'])) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'User ID is required' },
        { status: 400 }
      );
    }

    // Prevent self-deletion
    if (userId === decoded.userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Cannot delete your own account' },
        { status: 400 }
      );
    }

    // Find and delete user
    const deletedUser = await User.findByIdAndDelete(userId);

    if (!deletedUser) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'User deleted successfully'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
