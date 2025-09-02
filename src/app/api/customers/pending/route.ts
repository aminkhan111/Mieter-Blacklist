import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Customer from '@/models/Customer';
import { verifyToken, extractTokenFromHeader, hasPermission } from '@/lib/auth';
import { ApiResponse } from '@/types';

interface PopulatedCustomer {
  _id: unknown;
  fullName: string;
  mobileNumber: string;
  idNumber: string;
  photoUrl: string;
  photoUrls?: string[];
  credibility: string;
  notes: string;
  createdBy: {
    _id: unknown;
    username: string;
    email: string;
    role: string;
  };
  createdAt: Date;
  approvalStatus: string;
  approvedBy?: {
    _id: unknown;
    username: string;
    email: string;
    role: string;
  };
  approvedAt?: Date;
  rejectionReason?: string;
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    // Extract and verify token
    const authHeader = request.headers.get('authorization');
    const token = extractTokenFromHeader(authHeader || undefined);

    if (!token) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'No token provided' },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Invalid token' },
        { status: 401 }
      );
    }

    // Check permissions (only admin and superadmin can view pending customers)
    if (!hasPermission(decoded.role, ['superadmin', 'admin'])) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Insufficient permissions. Only admins can view pending customers.' },
        { status: 403 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const status = searchParams.get('status') || 'pending';

    // Validate status
    if (!['pending', 'approved', 'rejected', 'all'].includes(status)) {
      return NextResponse.json<ApiResponse>(
        { success: false, message: 'Invalid status. Must be pending, approved, rejected, or all' },
        { status: 400 }
      );
    }

    // Build filter
    const filter: Record<string, unknown> = {};
    if (status !== 'all') {
      filter.approvalStatus = status;
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Execute query with pagination
    const [customers, totalCount] = await Promise.all([
      Customer.find(filter)
        .populate('createdBy', 'username email role')
        .populate('approvedBy', 'username email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Customer.countDocuments(filter)
    ]);

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    // Format response
    const formattedCustomers = (customers as unknown as PopulatedCustomer[]).map((customer) => ({
      _id: (customer._id as { toString(): string }).toString(),
      fullName: customer.fullName,
      mobileNumber: customer.mobileNumber,
      idNumber: customer.idNumber,
      photoUrl: customer.photoUrl,
      photoUrls: customer.photoUrls || [],
      credibility: customer.credibility,
      notes: customer.notes,
      createdBy: {
        _id: (customer.createdBy._id as { toString(): string }).toString(),
        username: customer.createdBy.username,
        email: customer.createdBy.email,
        role: customer.createdBy.role
      },
      createdAt: customer.createdAt,
      approvalStatus: customer.approvalStatus,
      approvedBy: customer.approvedBy ? {
        _id: (customer.approvedBy._id as { toString(): string }).toString(),
        username: customer.approvedBy.username,
        email: customer.approvedBy.email,
        role: customer.approvedBy.role
      } : undefined,
      approvedAt: customer.approvedAt,
      rejectionReason: customer.rejectionReason
    }));

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Customers retrieved successfully',
      data: {
        customers: formattedCustomers,
        pagination: {
          page,
          limit,
          total: totalCount,
          pages: totalPages,
          hasNextPage,
          hasPrevPage
        },
        filter: {
          status
        }
      }
    });

  } catch (error) {
    console.error('Get pending customers error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
